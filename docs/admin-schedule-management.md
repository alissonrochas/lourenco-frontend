# Horários e bloqueios da agenda — Etapa 8

> **Acesso de produção:** depois de entrar em `/admin`, abrir **Config. → Horário de funcionamento**. O editor existente é reutilizado, sem mudanças na configuração inicial ou no backend. T1–T6 usam essa navegação real, sem depender da fixture de desenvolvimento.

## Diagnóstico e contratos

O backend existente já possui agenda única, funcionamento semanal, múltiplos intervalos, bloqueios semanais de uma hora e exceções por data. O motor de disponibilidade lê esses dados em snapshot consistente e exclui ocupação por reservas confirmadas. O frontend público continua usando exclusivamente a resposta da API, sem reproduzir suas regras.

| Operação | Endpoint existente | Contrato |
| --- | --- | --- |
| Ler semana | GET `/api/admin/booking-settings` | `{data:{timezone,slotDurationMinutes,days}}`, sete dias ISO, de segunda=1 a domingo=7 |
| Alterar semana | PATCH `/api/admin/booking-settings` | `{days:[{weekday,isActive,opensAtMinute,closesAtMinute,breaks,slotBlocks}]}`; somente o dia editado |
| Consultar exceções | GET `/api/admin/calendar-exceptions?from=YYYY-MM-DD&to=YYYY-MM-DD` | `{data:{dateBlocks,slotBlocks}}`; API aceita até 93 dias inclusivos |
| Bloquear/liberar | POST `/api/admin/calendar-exceptions` | `{localDate,dayBlock?:{isBlocked,reason?},slotBlocks?:[{startsAtMinute,isBlocked,reason?}]}` |

Todos retornam HTTP 200 na operação válida e usam sessão/adminAuth. PATCH/POST mantêm CSRF. Não foram criados endpoints novos. A interface consulta exceções de **uma data por vez**, embora a API também aceite intervalos.

Persistência existente: `booking_settings`, `weekly_opening_hours`, `weekly_breaks`, `weekly_slot_blocks`, `date_blocks` e `date_slot_blocks`. Exceções não dependem de FK para a configuração semanal; sobrevivem à mudança da semana e podem existir em datas fechadas. Liberações usam `isBlocked:false` no mesmo registro. Intervalos removidos da lista ativa são desativados pelo contrato semanal; não há DELETE na interface.

## Dependência backend

A main backend validada (`8ec82e3f98d27f2253beb8bca0d2aabf2a791285`) já fornece ETag/If-Match, proteção de reservas e os contratos utilizados. Esta etapa não altera o backend, models, schema ou duração. Um backend anterior, proxy que remova ETag ou CORS desatualizado deixa a seção bloqueada com erro de revisão; não há fallback de escrita sem precondição.

A leitura fornece uma revisão forte entre aspas. Toda escrita do painel envia `If-Match`; o backend compara depois de adquirir a trava SQLite e antes de modificar dados. Uma revisão semanal cobre todos os dias; uma revisão de exceções cobre a data exata consultada. Mudança concorrente resulta em 409 e exige recarregar.

O contrato legado aceita escritores sem precondição para manter compatibilidade; estes não recebem a garantia contra edição desatualizada. A proteção de reservas é obrigatória para todos os escritores, independentemente de If-Match. Detalhes backend em `docs/calendar-concurrency.md` de sua PR.

## Funcionamento semanal

Em `/admin`, escolher **Config. → Horário de funcionamento**, selecionar o dia da semana e editar os valores carregados. Nenhum horário de exemplo é aplicado como padrão da barbearia. Dias ausentes vêm do backend como fechados e não configurados.

- Atendimento ativo/inativo; abertura e encerramento de 10 em 10 minutos.
- Abertura entre 00:00 e 23:00, encerramento até 24:00 (incluindo 23:59); pelo menos 60 minutos entre os dois. Os horários são oferecidos de 30 em 30 minutos, contados a partir da abertura. Não há expediente atravessando a meia-noite.
- Um ou vários intervalos ativos, dentro do expediente, sem sobreposição. Intervalos adjacentes são permitidos. Os intervalos históricos inativos ficam preservados pelo backend e não são reenviados fora do expediente atual.
- Bloqueios semanais de uma hora podem ser selecionados dentro do expediente. Ao reduzir o expediente, remover/desmarcar intervalos e bloqueios ativos que ficarem fora dele; a UI não os apaga silenciosamente.
- Fechar um dia preserva seus horários configurados. Um dia não configurado pode continuar fechado com limites nulos e sem intervalos/bloqueios ativos.

Salvar envia a configuração efetiva do dia, com arrays de intervalos e bloqueios ativos; o contrato substitui a seleção ativa desses arrays e mantém registros históricos. A revisão evita sobrescrever filhos alterados por outro editor com precondição.

## Exceções e liberação

Consultar uma data carrega registros existentes, incluindo liberados, em ordem da API. A interface mostra motivo administrativo e estado, separados por dia inteiro ou faixa de uma hora. Os motivos não são enviados para endpoints públicos, URLs, storage ou logs.

Escolher Bloquear/Liberar e Dia inteiro/Horários, marcar uma ou várias horas e informar motivo opcional (até 500 caracteres após trim). Motivo em branco é **omitido** para preservar o anterior; num registro novo permanece nulo. A UI não oferece limpeza de motivo nesta etapa.

Exemplo de bloqueio parcial:

```json
{
  "localDate": "2028-02-29",
  "slotBlocks": [
    {"startsAtMinute":660,"isBlocked":true,"reason":"Compromisso"},
    {"startsAtMinute":960,"isBlocked":true,"reason":"Compromisso"}
  ]
}
```

Liberar usa a mesma chave de negócio e `isBlocked:false`, sem excluir o registro. A interface permite alterar datas de hoje ou futuras; datas passadas são somente consulta. Datas são strings locais canônicas, validadas pelo calendário gregoriano, inclusive anos bissextos. Não são convertidas para instantes UTC.

## Precedência, duração e reservas

Cada reserva ocupa a soma dos serviços, arredondada para cima em **blocos de 30 minutos**. `slotDurationMinutes: 60` descreve apenas os bloqueios manuais. Intervalos usam passos de 10 minutos e bloqueios usam somente horas cheias. Bloqueios como 10:30–11:30 são rejeitados, não arredondados. O motor existente usa interseção de intervalos e não oferece bloco que atravesse almoço ou encerramento.

Fechamento semanal ou excepcional prevalece. Liberar uma exceção não abre dia fechado, não ignora intervalos, bloqueios semanais, outras exceções ou reservas confirmadas. Alterações aparecem após nova consulta da API pública; não foi implementado polling nem regra paralela no frontend público.

Nenhuma configuração cancela, exclui, desloca ou altera reservas automaticamente. O backend já verifica reservas confirmed ainda não encerradas, incluindo as em curso, sob a mesma trava de escrita usada na criação de reservas. Conflito recebe 409 e rollback integral. Snapshots, status e auditoria permanecem iguais.

ETag resolve edições desatualizadas entre escritores participantes; a trava e a proteção de reservas resolvem a disputa entre configuração e criação de reserva. São garantias diferentes, ambas verificadas no servidor. Não houve mudança arquitetural ou migration.

## Interface, acessibilidade e segurança

Início, Agenda, Serviços, Clientes e Config. compartilham sessão e navegação. A seção só monta depois da confirmação administrativa. Logout ou 401/403 de autorização desmonta os dados privados. 403 CSRF é distinguido pelo código `E_BAD_CSRF_TOKEN`, sem afirmar logout.

Toda escrita exige revisão e confirmação explícita. O diálogo nativo contém o foco, inicia na opção de voltar, fecha por Escape antes do envio e devolve foco ao controle de origem; quando ele não existe mais, usa o título da seção. Labels estão explicitamente associados aos controles. A lista de horas, formulários e navegação se adaptam ao mobile.

Há lock síncrono contra cliques repetidos e bloqueio de navegação entre seções durante a escrita. Respostas antigas são descartadas por abort e geração. Trocar o dia, recarregar, sair da seção ou efetuar logout exige confirmação nativa antes de descartar um rascunho. Consultar outra data pede confirmação somente se houver rascunho de exceções; o rascunho semanal é preservado e não é recarregado. Cancelar mantém os valores locais. Salvar um formulário com alterações pendentes no outro também solicita confirmação antes de descartá-las. Sair pela marca ou pelo histórico do navegador recebe a mesma proteção; recarregar/fechar a página usa o aviso nativo `beforeunload`, sujeito às regras de ativação do navegador. Durante uma escrita, navegação e logout ficam bloqueados. A volta para Configurações devolve o foco ao acesso do editor.

401/403 de autorização retiram dados; 422 mantém revisão para correção; 429 respeita Retry-After ou o fallback já existente; 404/409 exigem recarregar. Rede, timeout, 5xx ou sucesso com contrato/revisão inválidos bloqueiam outra escrita até **reconciliação bem-sucedida**. Nenhuma operação incerta é reenviada automaticamente. Uma reconciliação que falha não desbloqueia a escrita. Já uma consulta de data que falha preserva os registros anteriores, identificados pela data confirmada, e permite tentar Consultar data novamente; o formulário de exceções fica bloqueado até uma consulta válida.

Reutiliza `apiFetch`, cookies `credentials:include`, bootstrap compartilhado de CSRF e `X-XSRF-TOKEN`. Não usa localStorage/sessionStorage, não acrescenta autenticação, dependências, migrations ou configurações locais. CORS, credenciais e exposição de headers permanecem conforme o backend atual; esta correção não altera sua configuração.

## Consultar uma data e recarregar o calendário

**Consultar data** lê apenas as exceções da data selecionada. A semana e a última consulta continuam montadas durante a leitura, evitando a contração da página que deslocava a rolagem. O carregamento aparece ao lado do formulário, informa a data e não representa uma gravação. O resultado recebe foco após sucesso; em erro, o foco vai para a mensagem contextual. A data exibida nos registros só muda quando a resposta e seu ETag são válidos.

**Recarregar calendário** atualiza a semana inteira e a data já consultada, não a data ainda não consultada do campo. A ação pede consentimento para descartar rascunhos. Após uma escrita de resultado incerto ou conflito, o painel de datas oferece **Atualizar dados e conferir** para fazer essa reconciliação completa sem procurar o botão no topo. Nenhum desses controles repete a escrita.

Leituras têm timeout de 20 segundos, abort, geração e cancelamento da leitura irmã se uma consulta conjunta falhar. Uma resposta antiga não substitui a mais recente. Registros/rascunhos anteriores podem permanecer visíveis e desabilitados durante erro ou reconciliação; a interface não os apresenta como estado atual confirmado. 401/403 de autorização continuam removendo dados privados.

Detalhes da reprodução, correções de reflow/foco e triagem de dependências: [estabilização de UX](schedule-date-ux-and-reflow.md).

## Testes e execução

```bash
npm test
npm run lint
npm run typecheck
npm run build
# Backend compatível com dependências instaladas em ../backend:
E2E_BROWSER_CHANNEL=chrome npm run test:e2e
# Somente os novos fluxos:
E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --grep 'T[1-6] —'
```

A infraestrutura da PR #6 é mantida: cópias descartáveis, migrations reais, SQLite novo e backend reiniciado por cenário, cookies isolados e cleanup. Não apontar o teste ao banco de desenvolvimento. `E2E_BACKEND_PATH` permite selecionar outro checkout compatível sem mudar .env.

| Cenário real | Evidência |
| --- | --- |
| T1 | Abertura/encerramento, pausas adjacentes, rejeição de sobreposição, persistência, fechar/reabrir dia e consulta pública real |
| T2 | Bloqueios parcial/integral, várias horas, liberação, precedência de outros fechamentos e preservação de IDs/criação |
| T3 | 409 de alteração semanal/data/horário ocupado; rollback e comparação de **todos os campos** da reserva, incluindo snapshots/status/auditoria |
| T4 | Dois navegadores editando a mesma revisão: segunda escrita recusada e primeiro estado preservado |
| T5 | GET anônimo 401, PATCH/POST sem CSRF 403 e limpeza da UI após revogação real |
| T6 | POST real executado e gravado; apenas a resposta é descartada; reconciliação falha e depois passa, sem duplicar/repetir a escrita |

As verificações públicas usam HTTP real contra o motor; configuração e confirmações são feitas no navegador. T6 injeta falha de transporte com `route.fetch/abort`, sem JSON simulado. Os testes anteriores continuam cobrindo usuário comum, sessão invalidada, prevenção de reserva duplicada, concorrência de reservas e os fluxos de serviços. Testes frontend de componentes usam mocks e são classificados separadamente; testes backend de conexões independentes não são apresentados como testes de navegador.

## Validação desta integração

Validação local de 14/12/2026: 395 testes frontend, 151 unitários e 244 funcionais backend aprovados; 94 E2E aprovados (47 desktop + 47 mobile), sem falhas ou cenários pulados. Typecheck, lint e build dos dois projetos aprovados, com apenas os dois avisos Fast Refresh preexistentes no frontend. Os resultados completos, logs e capturas ficam no relatório local da implementação, separados do código. A suíte real T1–T6 agora usa Config. → Horário de funcionamento em produção. R2 cobre o editor em 320, 360, 390, 768 e 1440 px, com fonte raiz a 100% e 200%, incluindo overflow e foco por teclado. R3 verifica rascunhos e navegação. A matriz R1 continua cobrindo as cinco seções administrativas (50 combinações por projeto de navegador).

O runner cria cópias próprias, SQLite descartável, credenciais sintéticas e portas dinâmicas. Nenhuma migration é executada em banco existente. `test-results/preservation.json` registra a preservação dos ambientes e lockfiles de origem. A fixture antiga `e2e/fixtures/calendar-integration.html` permanece apenas para diagnóstico de desenvolvimento; não é mais o acesso dos testes T1–T6.

Limites: consulta visual por uma data, sem agenda mensal; bloqueios em horas cheias, intervalos de 10 em 10 minutos e horários oferecidos de 30 em 30 minutos. Revisões globais da semana podem gerar conflitos conservadores; escritores legados sem If-Match não têm proteção otimista. O proxy deve preservar ETag/If-Match. A confirmação de descarte usa o diálogo nativo do navegador; `beforeunload` depende de interação prévia e das políticas do navegador. A proteção de histórico acompanha os índices `idx` do BrowserRouter instalado e deve ser revalidada ao atualizar React Router. Não adiciona entradas ao histórico nem altera o roteador global.

Testes mobile representam Chrome com viewport reduzido, não aparelhos físicos. Permanecem HTTPS/Secure, TRUST_PROXY, navegadores adicionais e rate limiting distribuído como validações/evoluções separadas. Não foram implementados reagendamento, profissionais ou notificações.
