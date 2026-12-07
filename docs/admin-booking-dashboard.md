# Painel administrativo de reservas

A rota `/admin` mantém a verificação de sessão por GET /api/admin/me, login e logout existentes. O painel só monta após uma sessão administrativa confirmada. A rota `/`, seu agendamento público e a página 404 permanecem independentes.

## Início e navegação

O painel abre em **Início** e tem cinco seções: Início, Agenda, Serviços, Clientes e Config. No celular e no tablet, a barra fica no rodapé; a partir de 64rem, vai para o cabeçalho. "Sair da gestão" fica no menu do perfil.

Início mostra um dia por vez, escolhido no campo de data: totais, até quatro reservas com filtros e a receita. Uma única leitura busca o dia escolhido e o anterior, percorrendo todas as páginas (100 reservas cada). "Ver agenda" abre a Agenda no mesmo dia.

- **Agendamentos:** pendentes e concluídos. Canceladas aparecem somente em Todos e Cancelados.
- **Receita do dia:** soma do preço registrado nas reservas concluídas com data naquele dia. A variação compara com o total do dia anterior; sem receita anterior, nenhum percentual é mostrado.

Clientes usa `GET /api/customers`, mantém somente id, nome e telefone em memória e busca localmente, ignorando acentos. Cada card mostra iniciais, nome e telefone.

- **Resumo:** "Atendimentos no mês" conta as reservas concluídas do mês atual. "Avaliação média" mostra "–" porque ainda não há avaliações.
- **Novo cliente:** usa `POST /api/admin/customers`. Um telefone repetido é recusado com o nome de quem já o usa.
- **Novo agendamento:** o ícone de calendário abre a tela com o cliente já escolhido. A tela lista os serviços ativos, lê os horários em `GET /api/availability` e usa `POST /api/admin/bookings`. Se o horário for ocupado antes do envio, os horários são lidos de novo. O período de datas é o mesmo do site; o limite de reservas por telefone não se aplica.
- **Resultado incerto:** nada é reenviado. O formulário fica bloqueado e orienta a conferir a lista de clientes ou a Agenda.
- **Config.:** mostra Horário de funcionamento, Segurança e Sobre. Cada item abre a janela "Em desenvolvimento" com o que está planejado. O editor de horários existente fica sem acesso pelo painel.
- **Notificações:** o sino ao lado do perfil abre a mesma janela, com o plano de PWA e avisos. Nada disso está implementado.
- **WhatsApp:** o ícone aparece desativado. A integração e o perfil do cliente estão em [TODO.md](../TODO.md).

## Concluir, cancelar e desfazer

Nas listas do Início e da Agenda, arrastar uma reserva pendente para a direita conclui e para a esquerda abre o cancelamento. O menu ••• mostra os detalhes e oferece as mesmas ações por teclado ou clique. O gesto só age a partir de 96 px na horizontal; a rolagem vertical é preservada.

- **Pendente:** confirmed com `completedAtUtc` nulo. **Concluída:** confirmed com `completedAtUtc`.
- Qualquer pendente pode ser concluída, mesmo antes do início (`POST /complete`), e passa a contar na receita do dia da reserva. O aviso de sucesso oferece Desfazer, também disponível no menu (`POST /reopen`).
- Qualquer pendente pode ser cancelada, inclusive depois do início, para registrar uma falta. Uma concluída precisa ser desfeita antes.
- A resposta confirmada substitui somente aquela reserva na lista, sem nova consulta.

## Consulta e rotina diária

A Agenda mostra um dia por vez e compartilha o dia escolhido com o Início, que começa na data atual em America/Sao_Paulo. A consulta apresenta todas as reservas retornadas pela API, confirmed e cancelled, na ordem original. Cada linha mostra horário, cliente, serviço e estado; ••• mostra também data, ID, telefone, preço histórico e auditoria de conclusão ou cancelamento. O contato é o relacionamento Customer atual; nome/preço do serviço vêm dos snapshots da reserva.

O total da Agenda soma pendentes e concluídas, como no Início; as canceladas são contadas à parte. Não há exportação ou reagendamento.

O seletor de mês abre o calendário do navegador e aceita qualquer data real a partir do ano 2000. A faixa mostra o mês escolhido e dez dias antes e depois, com o dia escolhido no centro. Ela rola na horizontal; com Tab se chega ao dia escolhido e, com as setas, aos demais. Enter ou Espaço escolhe. Escolher de novo o mesmo dia atualiza a lista. A aritmética gregoriana não converte essas datas em instantes UTC, e o backend revalida tudo.

Não há páginas na tela: a leitura percorre todas as páginas do dia (100 reservas cada), usando `lastPage` do servidor, e mantém a ordem da API. Resultados vazios, carregamento e falha são explícitos; "Atualizar lista" aparece quando uma nova leitura é necessária. Reservas alteradas durante a leitura podem exigir nova atualização.

Cada consulta possui AbortController. Trocar o dia, desmontar ou sair aborta a leitura anterior e ignora respostas tardias, inclusive quando um mock ignora o sinal. Não há polling da API.

## Endpoints e tipos

`src/lib/adminBooking.ts` define AdminBooking, BookingFilters e AdminBookingList conforme `docs/admin-booking-management-api.md` do backend. `src/lib/api.ts` reutiliza o transporte e tratamento de erros originais; valida a estrutura essencial de registros, auditoria e metadados antes de exibi-los.

```http
GET /api/admin/bookings?from=2026-12-01&to=2026-12-01&page=1&perPage=100
```

Resposta: `{ data: AdminBooking[], meta: { page, perPage, total, lastPage } }`.

Cada registro contém id, customer `{name, phone}`, serviceName, priceCents, localDate, startsAtMinute, startsAtLocal, endsAtLocal, timezone, durationMinutes, status, completedAtUtc (Unix milliseconds ou null) e cancellation. Cancellation é null para confirmed; para cancelled contém cancelledAtUtc (Unix milliseconds), cancelledByUserId e reason. O painel não carrega catálogo atual para reconstruir reservas antigas.

Horários de início/fim incluem offset e são interpretados como instantes quando necessário. O horário apresentado e a data local permanecem os informados pela API; auditoria é formatada em America/Sao_Paulo. `durationMinutes` é o tempo ocupado, em blocos de 30 minutos. Com vários serviços, `serviceName` traz os nomes unidos por ` + ` e `priceCents` é o total. **Novo agendamento** usa um serviço e mostra só os horários em que ele cabe.

## Cancelamento e confirmação

Somente reservas pendentes podem ser concluídas ou canceladas, sem depender do horário. O backend é a autoridade e pode responder 409 se o estado tiver mudado.

O diálogo nativo identifica ID, cliente, serviço, data/horário e pede motivo obrigatório de 1–500 caracteres após trim. Requer clique em Confirmar cancelamento; abrir ou dispensar o diálogo não realiza escrita. Escape e Manter reserva fecham antes do envio. Durante a escrita, controles ficam desabilitados e um ref impede submissão duplicada antes da próxima renderização. O foco vai ao motivo e retorna ao acionador; se ele deixou de estar disponível, retorna ao título do dia.

```http
POST /api/admin/bookings/123/cancel
Content-Type: application/json
```

```json
{ "reason": "Cancelamento solicitado pelo cliente" }
```

Somente reason é enviado. Não há ator, timestamps, status, preço ou objeto de reserva copiado no corpo. Resposta válida deve ser HTTP 200, com o mesmo ID e status cancelled no envelope data. A mensagem de sucesso aparece depois dessa confirmação e a reserva retornada substitui a da lista. A reserva cancelada continua no histórico e no total; não há DELETE nem remoção otimista definitiva.

O backend torna repetição válida idempotente: se outro administrador já cancelou, o primeiro ator, instante e motivo retornados são mantidos. O frontend não substitui a auditoria pelo motivo digitado nem gera timestamps locais de cancelamento. A resposta do servidor é a fonte do histórico apresentado.

## Erros e reconciliação

- 401 ou 403 de autorização: remover o painel, seus registros e diálogo/motivo em memória e voltar ao login. A sessão é invalidada visualmente pelo hook existente.
- 403 com E_BAD_CSRF_TOKEN ou 419: manter a sessão e o motivo, mostrar erro de CSRF e orientar atualização. Não confundir com revogação do papel.
- 404/409 em qualquer ação: fechar diálogo, informar mudança/conflito e bloquear novas ações até nova consulta bem-sucedida.
- 422: conservar diálogo/motivo para correção; filtros inválidos também recebem feedback sem consulta adicional.
- 429: aguardar Retry-After, desabilitando a ação correspondente e verificando o prazo na função. A contagem não dispara uma chamada ao terminar. O tratamento compartilhado admite segundos ou HTTP-date e espera 60 segundos se o header não estiver disponível.
- 503/500 durante escrita: informar indisponibilidade/resultado não confirmado e exigir consulta nova. Mesmo quando o backend normalmente reverte 503, adotamos reconciliação conservadora.
- Falha de rede, abort/timeout após despacho ou resposta de sucesso inesperada: não afirmar cancelamento nem reenviar automaticamente. Fechar diálogo e exigir atualização da lista. Falha comprovadamente anterior ao envio não é apresentada como cancelamento concluído.

Uma consulta de reconciliação que falha não libera as ações. Uma consulta bem-sucedida permite agir somente sobre os registros recém-lidos; se cancelled, não existe ação de cancelamento. O sinal de timeout do POST é 20 segundos; a preparação CSRF compartilhada mantém o ciclo original. Abort no navegador não garante rollback do servidor. Não há retry automático de leitura/escrita por erro.

## Privacidade e sessão

Dados administrativos ficam apenas no estado de um componente autenticado. Logout começa removendo o painel; se falhar sem negar sessão, um novo painel faz nova consulta, sem reaproveitar registros antigos. Negação de sessão remove também diálogo e motivo. Respostas tardias após navegação não repovoam a tela.

Não há storage, URLs com nome/telefone/motivo, logs de contato/reservas ou exportação. URLs contêm apenas filtros/paginação ou o identificador exigido pela rota administrativa. A aplicação não persiste tokens; o mecanismo existente lê o cookie XSRF para cada escrita. A limpeza é do estado/visibilidade da aplicação, sem promessa de apagamento físico da memória do navegador.

Todas as chamadas usam credentials: include. GET não prepara CSRF e usa cache: no-store; POST reutiliza apiFetch, preparação compartilhada e X-XSRF-TOKEN. VITE_API_URL, cookies, CORS e hostname seguem [o fluxo público](public-booking-flow.md). A autorização efetiva permanece no backend; esconder botões não substitui adminAuth.

Limitação já existente: o CORS atual do backend não expõe Retry-After em outra origem. O frontend utiliza espera conservadora de 60 segundos quando o header é ilegível. Exibição do prazo exato requer proxy na mesma origem ou exposição explícita do header em PR separada; esta etapa não modifica o backend.

## Interface e testes

Cartões responsivos evitam tabelas horizontais em telas estreitas. Contatos/nomes/motivos longos quebram linha, status têm texto além da cor, e auditoria usa details/summary. Filtros possuem labels, ações áreas de toque e diálogo nativo oferece modalidade/teclado/foco sem dependências novas. Não há auditoria formal com leitor de tela ou teste em aparelho físico.

```bash
npm test
npm run lint
npm run build
npm run dev -- --host localhost
```

Vitest/Testing Library usam fetch simulado e cobrem sessão/login/logout, privacidade, filtros/limites/bissextos, paginação, respostas antigas, histórico, CSRF/cookies, confirmação, motivo, duplicação, início do atendimento, negação de papel, erros, reconciliação e auditoria idempotente. O ambiente jsdom recebe somente shims de showModal/close; foco modal e Escape também são verificados em Chrome real com respostas interceptadas.

Para validar com backend real, usar um ambiente de testes autorizado: entrar com admin, consultar dias/períodos e páginas, cancelar uma reserva futura com motivo, conferir status/auditoria na releitura, tentar disputa entre administradores e verificar 401/403/CSRF/409/503. Recarregar a disponibilidade pública deve refletir o cancelamento conforme as regras do calendário. Esses passos fazem escritas reais: não executá-los contra banco de desenvolvimento ou produção sem autorização.

A validação visual/interativa usa Chrome headless em desktop/mobile com todas as APIs simuladas, sem acesso ao banco real; não substitui integração ponta a ponta. Backend, migrations, banco, lockfile e arquivos de ambiente permanecem preservados.


## Reflow com texto ampliado

A navegação preserva as cinco ações e passa a mais linhas quando falta espaço, sem reduzir a fonte. O conteúdo reserva a altura real da barra fixa; o fundo original do cabeçalho acompanha sua altura. Serviços, clientes e configurações redistribuem seus elementos conforme o espaço disponível em unidades de texto, preservando nomes, telefone, preço e ações.

A regressão Playwright R1 abre as cinco seções em 320, 360, 390, 768 e 1440 px, a 100% e 200% de fonte raiz (50 combinações por projeto), com nomes e telefone sintéticos longos. Verifica largura do documento, legibilidade, conteúdo dos controles, separação da marca, reserva da barra, Tab/Enter e foco visível. Capturas e medições são anexadas ao relatório Playwright. Viewport mobile não substitui validação em aparelho físico; ampliação da fonte raiz não é uma certificação de acessibilidade.
