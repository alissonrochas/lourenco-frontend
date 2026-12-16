# Auditoria conjunta antes do merge — Lourenço Barbearia

Data: 07/12/2026. Parecer: **NÃO pronto para merge coordenado neste estado**, por um bloqueador de acessibilidade/reflow no frontend. Não foi identificado bloqueador de segurança ou integridade transacional no backend nos fluxos examinados. A aprovação das suítes existentes não cobre a falha visual adicional reproduzida nesta auditoria.

Nenhum arquivo versionado ou configuração local dos projetos foi alterado; saídas ignoradas de testes/build foram geradas. Não houve commit, push, atualização de PR, merge, deploy ou operação no banco habitual/demonstração. Apenas relatórios e sondas em cópias descartáveis foram produzidos fora dos worktrees.

## Escopo e revisões

| Projeto | PR / HEAD auditado | Base remota da main |
| --- | --- | --- |
| Backend | [#22](https://github.com/alissonrochas/lourenco-backend/pull/22), `70bdfe5cd23a3fe816bdb0516f4017787bd85ea2` | `de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9` |
| Frontend | [#14](https://github.com/alissonrochas/lourenco-frontend/pull/14), `aceb54c8d37c4b14f5ef7587a460db1264aa8cdc` | `e007882ab9c50d70de385dc7f0f5bd809f6ec708` |

Foram considerados os diffs completos: 87 arquivos no backend e 97 no frontend, abrangendo a implementação original e a estabilização, não somente os commits finais de 19 arquivos por repositório. Revisão dos fluxos passa por rotas, middlewares, controllers, validators, serviços, models, transformers, cinco migrations, utilitário de rebuild, hooks, páginas/componentes, estilos, contratos e testes. Artefatos gerados foram conferidos como parte do diff; não são uma implementação alternativa da API.

Consulta final autenticada ao GitHub confirmou ambos os HEADs esperados, PRs abertas/não integradas, bases sem avanço e mergeabilidade técnica clean. Não há check runs nem commit statuses nos dois SHAs. Isso não equivale a CI aprovada. Não se alteraram referências main locais para executar esta auditoria.

## Bloqueador B1 — painel administrativo não reflui com fonte ampliada

**Gravidade: P2, bloqueador de aceite visual/acessibilidade. Produção, não flakiness de teste.**

Uma sonda adicional, somente em cópia temporária, autenticou via API real, consultou SQLite sintético e abriu Início, Agenda, Serviços, Clientes e Config. em 320, 360, 390, 768 e 1440 px, a 100% e 200% de fonte raiz. Fontes foram aguardadas antes da medição. Foram 50 combinações; 12 apresentam largura do documento maior que a viewport. O problema se repetiu em duas execuções e foi observado nas capturas reais.

| Viewport | Início | Agenda | Serviços | Clientes | Config. |
| --- | --- | --- | --- | --- | --- |
| 320 px, fonte 200% | 367 px | 383 px | 331 px | 357 px | 387 px |
| 360 px, fonte 200% | 395 px | 383 px | 360 px | 385 px | 387 px |
| 390 px, fonte 200% | 416 px | 390 px | 461 px | 406 px | 390 px |
| 768 px, fonte 200% | 768 px | 768 px | 768 px | 768 px | 768 px |
| 1440 px, fonte 200% | 1440 px | 1440 px | 1440 px | 1440 px | 1440 px |

A 100%, as 25 combinações não produziram overflow de documento. A 200%, os rótulos da navegação inferior se sobrepõem, o seletor de mês pode exceder a viewport e os nomes dos serviços ficam comprimidos em uma coluna de poucas letras. O cabeçalho também perde composição/legibilidade nas capturas. Não é apenas um carrossel rolável intencional: a largura do documento inteiro aumenta, e há sobreposição visual mesmo onde ela não aumenta.

Referências principais: `frontend/src/index.css:322` (navegação em cinco colunas), `:336` (data sem quebra), `:343` (resumo em três colunas), `:462` (ícone/nome/preço/ações competindo na mesma linha), `:516` (texto de configurações). Rever também o cabeçalho a fonte ampliada. Não corrigir com overflow-x:hidden global, corte de conteúdo, redução da fonte escolhida pelo usuário ou remoção de ações.

Correção recomendada para uma próxima execução autorizada: ajustar somente distribuição, quebra e tamanhos mínimos dos controles a larguras estreitas/fonte ampliada; preservar cores, componentes, fluxo e direção visual. Acrescentar regressão administrativa das cinco seções, inclusive nome/telefone longo e teclado, sem enfraquecer os testes públicos. Reexecutar a matriz e os E2E antes de nova revisão.

Evidências: [medições](admin-reflow.json), [captura Serviços](evidence/Serviços-320-200.png), [captura Agenda](evidence/Agenda-320-200.png), [log de confirmação](admin-visual-confirmation.log). A medição usa fonte raiz a 200%, a mesma abordagem das regressões de texto ampliado existentes; não é uma certificação WCAG nem teste de zoom completo do navegador.

## Achados não bloqueadores e limites

### N1 — preço agregado sem validação explícita do limite seguro

`backend/app/services/booking_creation_service.ts:137` soma preços com Number; o validator de serviço permite cada item até MAX_SAFE_INTEGER. Dois itens válidos com 9007199254740991 e 2 centavos produzem uma soma não segura. A sonda isolada enviou a oferta correspondente e recebeu **500 INTERNAL_SERVER_ERROR**, em vez de uma rejeição de domínio/validação. Não houve reserva persistida: o CHECK de preço do SQLite rejeitou e a transação reverteu. Não foi constatada cobrança silenciosa ou gravação corrompida.

Classificação: P3, validação defensiva de limite, não bloqueador para o catálogo realista deste MVP, pois depende de valores astronômicos previamente cadastrados por administrador. Não é entrada arbitrária de preço autorizada pelo cliente. Ainda assim, é uma lacuna de contrato: validar a soma por adição segura antes de gravar, em ambos os caminhos público e administrativo, e responder erro JSON controlado. Não ampliar o limite do banco para aceitar arredondamento.

[Log da sonda](price-probe.log). O teste diagnóstico esperava criação para itens individualmente válidos e falhou com 500; isso está separado das 390 verificações oficiais aprovadas. Tentativas iniciais de inicialização da cópia precisaram de variáveis sintéticas obrigatórias; não foram falhas da aplicação auditada.

### N2 — documentação e descrições divergentes

As duas descrições remotas ainda anunciam nome pelo telefone, resultados antigos e, no frontend, testes de calendário desativados. Isso está incorreto. Há também trechos históricos dos documentos que ainda descrevem blocos fixos de 60 minutos, ausência da política pública ou rate limiter sem limpeza, em contraste com os contratos novos/adendos. Consolidar para evitar operação com premissas antigas.

O diff completo do frontend tem um espaço final em `docs/admin-service-management.md:44`; backend sem erro de whitespace. Worktrees continuam limpos: trata-se de conteúdo já publicado, não alteração local nova. Dois avisos Fast Refresh permanecem em `button.tsx` e `DesignFoundationPreview.tsx`.

Descrições substitutas propostas, não publicadas: [backend](PROPOSTA_PR_BACKEND_22.md) e [frontend](PROPOSTA_PR_FRONTEND_14.md). Incluem a pendência visual e não apresentam o conjunto como pronto para deploy.

### N3 — limites funcionais/operacionais aceitos

- Configurações/notificações continuam placeholders. O editor de calendário retido não é alcançável pela navegação de produção; T1–T6 exercitam fixture de teste autenticada, não comprovam que Config. já oferece edição. Após o primeiro acesso, alterar o calendário ainda exige o mecanismo/API existente. Não é funcionalidade removida nesta auditoria.
- WhatsApp/Maps não configurados; botões avisam indisponibilidade. Resolver antes de uso real, especialmente porque resultado incerto orienta contato humano.
- “Receita do dia” soma snapshots dos atendimentos marcados como concluídos, pela data da reserva. Não mede pagamentos, recebimentos ou caixa; conclusão antecipada é permitida. Recomenda-se explicitar essa semântica/rotular como valor dos atendimentos, sem inventar dados financeiros.
- Paginação agregada no frontend lê páginas sucessivas e deduplica por ID; não é um snapshot entre todas as páginas sob escrita concorrente. Para volume maior, considerar cursor/revisão consistente e paginação de clientes. Não foi constatada exposição indevida por isso.
- Rate limiting é por processo, reseta com reinício, tem capacidade de 10.000 entradas e não se compartilha entre instâncias. IPs distribuídos e identidade telefônica não comprovada continuam limites do MVP; TRUST_PROXY deve listar apenas proxies confiáveis.
- Sem chave de idempotência/recuperação pública de confirmação. A UI bloqueia reenvio no estado incerto, mas recarregar a aplicação perde esse estado em memória. Mesmo horário permanece protegido por disponibilidade/constraints; não prometer exactly-once entre novas tentativas manuais em outros horários.

## Resultado da revisão de segurança e integração

| Área | Parecer fundamentado |
| --- | --- |
| Nome pelo telefone | POST público de compatibilidade valida e responde sempre `data.name:null`, sem consultar Customer. Frontend não chama autofill. Cadastro público usa mensagem genérica e não sobrescreve cliente conhecido. Sem descoberta pública do nome/existência por essa API. |
| Autenticação/autorização | Grupo administrativo e listagem de clientes exigem adminAuth, com leitura do papel atual. Login recusa usuário comum; revogação/logout/expiração retiram dados da interface. Mutações de reservas revalidam autoridade dentro do lock. Não há novo cadastro público de administradores. |
| CSRF/cookies/cache | Cliente HTTP único mantém credentials include e envia X-XSRF-TOKEN em escrita. GET não depende do cookie XSRF. Shield/sessão mantidos nas demais rotas; exceção stateless estritamente limitada ao GET real de availability. Respostas administrativas/no-store e erros JSON protegidos. CORS expõe ETag, não Retry-After; fallback de 60s do frontend permanece necessário entre origens. |
| Dados pessoais | Resposta pública de reserva usa transformer explícito, sem nome/telefone do cliente, IDs administrativos ou motivo de bloqueio. Erro de oferta é estático, não expõe termos privados de serviço inativo. Admin recebe contato por autorização; frontend não grava PII/tokens em Web Storage ou URLs. Logs de falha evitam driver/SQL/bindings. |
| Serviços/disponibilidade | Frontend envia IDs múltiplos, backend calcula soma da duração e arredonda a 30 minutos. Inícios seguem abertura + passos de 30, em expediente configurável de 10 minutos; bloqueios manuais seguem 60. Datas locais e America/Sao_Paulo preservadas. Não há disponibilidade atravessando pausa/bloqueio/ocupação. |
| reviewedServices | Campo obrigatório, itens estritos id/name/priceCents/durationMinutes e mesma composição/ordem de serviceIds. Oferta do navegador é só comparação. Primeiro comando transacional adquire o writer lock; só então lê os serviços ativos e compara, antes de criar cliente/reserva. Models lidos do banco determinam snapshots/preço. |
| Alteração concorrente | Edição que ganha o lock primeiro invalida a revisão antiga; criação que ganha primeiro grava os termos antigos legitimamente revisados, e edição posterior não muda snapshots. Serviço removido/inativo usa mesmo 409 específico; duração é comparada mesmo se o arredondamento não mudar. |
| Recuperação da oferta | Preflight melhora feedback, mas não é a garantia de atomicidade. O 409 transacional força atualização, invalida slot/revisão e exige novo percurso explícito, mantendo contato. Falha de atualização bloqueia até nova leitura. Ocupação usa outro tratamento; não confirma automaticamente valores novos. |
| Concorrência/duplicidade | SQLite writer serialization, snapshot coerente do calendário e ocupação, índice parcial de início e triggers de interseção protegem reservas confirmadas. Duas conexões/contextos competindo produzem uma reserva. Quota por telefone inclui registros legados sem reescrevê-los. Contenção retorna 503 controlado. |
| Resposta perdida | E2E suprime a resposta depois do commit real e verifica uma gravação e UI bloqueada. Não há auto retry do POST. 201 inesperado/inconsistente é tratado como resultado incerto. Cancelamento repetido conserva primeira auditoria; ações administrativas reconciliam após resultado incerto. |
| Administração | Cadastro de clientes, reserva para cliente existente, serviços/ícones/exclusão condicionada, agenda, conclusão/reabertura e onboarding compatíveis entre os HEADs. Completar reserva não libera horário: completedAtUtc é separado e status permanece confirmed. Snapshots e histórico mantidos. Reflow a 200% é o bloqueador B1. |

A concordância é por valores, não assinatura/versionamento persistido. Se os mesmos termos voltarem ao valor original, a revisão continua válida. Descrição/ícone não integram a oferta. O sistema não comprova leitura humana ou posse do telefone; tampouco aceita preço do navegador como fonte de cobrança.

## Migrations e integridade

São cinco migrations além das nove anteriores: setup_completed_at, grade de 10 minutos, completed_at_utc, ícone e booking_services/duração múltipla. A suíte executa MigrationRunner real a partir do esquema anterior populado, aplica todas, compara registros/colunas existentes, backfill, FKs, índices/triggers, sequência; reverte cada migration e reaplica. Também testa rejeição de rollback incompatível e falhas de rebuild sem perda parcial.

`rebuild_tables.ts` reconstrói tabelas dentro de transação própria; preserva objetos SQL e sequência, checa foreign_key_check e restaura foreign_keys no finally. As migrations de rebuild desabilitam a transação externa porque SQLite ignora a alteração de PRAGMA dentro dela. Isso não torna as cinco migrations uma única transação nem substitui backup/recuperação operacional. Executar com aplicação sem escritores concorrentes.

Reservas anteriores ganham um item em booking_services com seus próprios snapshots, sem recálculo por preço atual. Relações impedem excluir serviços usados; triggers e índice de ocupação continuam ativos. Exclusão administrativa adquire o mesmo writer lock antes de decidir se o serviço nunca foi usado.

Rollback NÃO é universal após novas gravações: mais de um serviço, duração diferente de 60 minutos ou horários incompatíveis com grade antiga impedem down, preservando dados. Colunas removidas por down perdem seus valores novos. Não resolver isso apagando reservas, forçando constraints ou restaurando automaticamente backup anterior às novas reservas.

## Testes executados nesta auditoria

| Verificação | Resultado |
| --- | --- |
| Backend `node ace test unit` | 149/149 aprovados |
| Backend `node ace test functional` | 241/241 aprovados |
| Backend `npm run typecheck` | Aprovado, incluindo Inertia |
| Backend `npm run lint` / `npm run build` | Ambos aprovados |
| Frontend `npm test -- --maxWorkers=2` | 375/375, 21 arquivos |
| Frontend `npm run typecheck` / `npm run build` | Ambos aprovados |
| Frontend `npm run lint` | Aprovado, dois avisos preexistentes |
| Playwright desktop, zero retries | 37/37 aprovados |
| Playwright viewport mobile, zero retries | 37/37 aprovados |
| Sonda adicional de reflow administrativo | 1 cenário falhou, 12/50 medições fora da largura; reproduzido duas vezes |
| Sonda adicional de soma monetária | Falhou ao esperar sucesso para itens válidos: retornou 500; CHECK impediu gravação |

Total das suítes existentes: 839 execuções aprovadas. As duas sondas extras não fazem parte desse total e seus achados não foram ocultados alterando testes. Não se fez modificação nos testes ou asserções dos projetos.

Unitários/funcionais usam SQLite em memória com guarda no bootstrap; testes de migrations/concorrência usam arquivos temporários privados. E2E roda cópias com portas, APP_KEY, credenciais e SQLite novos por cenário, sessão em banco e CSRF reais; o runner confirmou preservação e removeu cópias/processos próprios. Cenários de falha e fundação visual possuem interceptações/fixtures declaradas, não equivalem todos a um fluxo de usuário sem simulação.

Comandos E2E usados, um projeto por vez:

```bash
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-stabilization/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-stabilization/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=mobile
```

Chrome/Linux real em modo headless, locale pt-BR/timezone America/Sao_Paulo. “Mobile” representa viewport, não aparelho físico; Safari/Firefox/leitor de tela não foram validados. Não foi feita medição de performance de campo/Lighthouse. O build frontend gera JS 443,69 kB (142,29 kB gzip); isso não comprova velocidade em rede/aparelho fraco.

A primeira execução da sonda visual já mediu a falha, mas o fechamento do runner não conseguiu ler HEAD porque a cópia de auditoria não tinha apontador Git. Repetição com apontador apenas para leitura do SHA terminou com erro exclusivamente do teste de reflow e preservação true. Não houve criação de repositório/commit ou alteração no Git original.

## Preservação e artefatos

`preservation-before.json` e `preservation-after.json` conferem integralmente: HEAD, status e main dos seis caminhos (estabilização, demonstração e pastas habituais), hashes dos ambientes, lockfiles e bancos encontrados. Demonstração e banco habitual permaneceram idênticos; nenhum processo da demonstração foi iniciado/parado. Ambos os worktrees auditados continuam limpos nos SHAs publicados. [Resultado](preservation-result.json).

Logs/sondas/propostas/capturas estão somente nesta pasta de auditoria. Fontes das sondas estão em cópias `/tmp/lourenco-final-audit-probe` e `/tmp/lourenco-final-visual-audit`; são diagnósticos locais, não alterações propostas nas PRs. Logs das suítes ficam nos arquivos backend-*.log, frontend-*.log e e2e-*.log. As descrições remotas originais foram guardadas para comparação.

## Plano seguro de integração — somente após nova autorização

1. Manter ambas as PRs abertas. Corrigir B1 de forma localizada, acrescentar a regressão administrativa e revisar novamente. N1 e pendências documentais devem ser acompanhados explicitamente; atualizar descrições somente após autorização. Preservar commits do colaborador e de estabilização, sem rebase/reset/force push.
2. Revalidar os dois HEADs e bases remotas, testes e ausência de avanço concorrente. Se main ou branches mudarem, reauditar a integração em ambiente isolado; não presumir que este parecer cobre novos commits.
3. Com revisão aprovada, integrar a PR backend #22 e depois frontend #14 em sequência coordenada, preservando a história conforme a política escolhida pelo proprietário. Merge de código é distinto de execução de migrations/deploy e continua sem autorização nesta execução.
4. Em uma futura entrega expressamente autorizada, pausar confirmações públicas e escritas administrativas; obter backup SQLite consistente, incluindo a estratégia correta para WAL e teste de restauração. Validar a cópia do banco que efetivamente será migrado. Não copiar arquivo aberto indiscriminadamente nem usar o banco da demonstração.
5. Aplicar migrations em manutenção, iniciar backend estrito e depois servir o frontend compatível. Não publicar frontend novo contra backend antigo. Backend novo rejeita clientes antigos sem reviewedServices com 422, sem fallback inseguro; orientar recarregamento/invalidação de bundle antigo antes de liberar confirmações.
6. Smoke test com dados de teste autorizados: sessão/CSRF, setup existente e novo, catálogo, reserva múltipla, erro de oferta alterada, disponibilidade/concorrência e histórico. Confirmar snapshots antigos e integridade FK. Só liberar tráfego quando contratos e UI estiverem verificados.
7. Se houver falha depois de novas reservas, preferir correção adiante ou plano de recuperação conciliado. Down automático pode recusar o novo esquema; restauração anterior pode perder novas reservas. Não apagar dados para “destravar” rollback.

**Conclusão:** compatibilidade funcional entre os dois HEADs confirmada pelas suítes existentes; segurança da oferta e privacidade do telefone preservadas nos fluxos auditados. **O conjunto não está pronto para merge coordenado devido a B1.** Nenhuma correção foi aplicada nesta auditoria. Aguardando revisão e autorização do proprietário.
