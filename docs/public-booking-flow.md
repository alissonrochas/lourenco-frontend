# Agendamento público

A rota `/` consome o backend Adonis existente sem criar conta de cliente. O formulário temporário de cadastro foi substituído por quatro telas, mostradas ao cliente como três etapas: **Serviço** (um ou mais), **Data** (data e horário na mesma tela) e **Agendamento** (dados de contato e revisão). Somente uma resposta HTTP 201 válida apresenta a confirmação, que substitui todo o conteúdo da página.

## Contratos e organização

- `src/lib/booking.ts`: tipos explícitos de serviço, disponibilidade, slot, payload e confirmação; calendário local, formato BRL e validação básica de contato.
- `src/lib/api.ts`: único cliente HTTP, CSRF compartilhado e chamadas `getPublicServices`, `getPublicAvailability`, `createPublicBooking`. Valida a estrutura essencial das respostas antes de usá-las; resposta de sucesso malformada nunca vira confirmação.
- `src/hooks/usePublicBooking.ts`: seleção, etapas, carregamento, invalidação, erros, submissão e proteção contra respostas antigas/desmontagem.
- `src/hooks/useRetryCountdown.ts`: assinatura do relógio para respeitar os prazos de Retry-After sem polling da API.
- `src/lib/clickSound.ts`: som curto ao escolher serviço ou horário e ao mudar de etapa, gerado com Web Audio. Sem suporte ou permissão, a tela funciona sem som. As animações respeitam `prefers-reduced-motion`.
- `DayStrip` e `MonthPicker`: carrossel de dias, o mesmo da gestão, e seletor só do mês, com os meses aceitos pela API. Escolher um mês abre o primeiro dia aceito dele.
- `BookingConfirmed`: tela exibida após o 201, com a mensagem "Seu agendamento foi realizado com sucesso!", que recebe o foco, e, na parte de baixo, serviço, data e horário retornados pelo servidor, **Fale comigo** (WhatsApp), **Estamos aqui** (Maps) e **Voltar ao início**, que começa outro agendamento sem os dados anteriores.
- `src/lib/contact.ts`: número do WhatsApp e link do Maps dessa tela. Enquanto um valor estiver vazio, o botão informa que o contato ainda não está disponível e não abre nenhum link.
- `PublicPage`, `BookingSummary` e `SiteLayout`: apresentação e navegação, com controles nativos rotulados, serviços em caixas de seleção, horários em rádios, feedback acessível e adaptação mobile.

`GET /api/services` retorna `{ data: PublicService[] }`, com id, name, description nullable, priceCents, durationMinutes, isActive e timestamps. São apresentados somente os ativos; o catálogo pode ficar vazio ou falhar, com atualização manual, oferecida quando ele está vazio ou houve erro. Cada cartão mostra ícone, nome, descrição (se houver), duração e preço; sem ícone escolhido, usa o sugerido pelo nome. O cliente escolhe de 1 a 10 serviços. O backend soma as durações e arredonda para cima em blocos de 30 minutos: 45 minutos ocupam dois blocos (60 minutos).

`GET /api/availability?date=YYYY-MM-DD&serviceIds=7,8` retorna `{ data: { localDate, weekday, timezone, slotDurationMinutes, durationMinutes, policy, slots } }`. `slotDurationMinutes` é 30 (intervalo entre os inícios) e `durationMinutes` é o tempo ocupado pelos serviços. Cada slot dura esse tempo; só são oferecidos inícios em que ele cabe. Sem `serviceIds`, a consulta considera um bloco de 30 minutos e serve para descobrir os limites de datas. Cada slot contém startsAtMinute, endsAtMinute, horários locais de parede, instantes ISO UTC e offsets. O frontend mostra os minutos retornados e não gera uma grade própria. Datas são strings locais canônicas; a seleção nunca é convertida com new Date('YYYY-MM-DD').toISOString(). Os meses e os dias habilitados vêm exclusivamente de `data.policy = { minDate, maxDate, timezone }`, validado pelo cliente; não há cálculo independente de horizonte de 30 dias. O backend permanece a autoridade final, inclusive quando o relógio do dispositivo está incorreto.

Ao entrar em **Data**, o primeiro dia aceito vem escolhido e seus horários são consultados; escolher outro dia no carrossel consulta os horários na mesma tela. Mudanças de serviço/data invalidam a seleção de horário. Cada consulta tem AbortController e verificação da geração/data atual: resposta antiga não substitui a nova, mesmo que o transporte simulado ignore abort. Não há polling regular da API nem retry automático de POST. Uma checagem local por minuto e eventos de foco/visibilidade consultam novamente os limites quando muda a data estimada em São Paulo; o mesmo prazo de Retry-After é respeitado. Voltar às etapas mantém os dados enquanto a página estiver montada; voltar dos dados de contato para **Data** mantém o horário; voltar para **Serviço** o limpa, e a disponibilidade é consultada de novo ao avançar.

Nos dados de contato, o telefone vem antes do nome, mas não é usado para consultar cadastros. O cliente informa o próprio nome em cada agendamento; nenhum nome é recuperado do backend a partir do telefone. Atributos nativos `autocomplete` continuam sob controle do navegador. O endpoint legado `POST /api/customers/lookup` permanece compatível com consumidores antigos, respondendo `{ "data": { "name": null } }` para qualquer telefone válido, cadastrado ou não, sem consultar clientes. Mantém validação, CSRF, limite de requisições e `Cache-Control: no-store`. Um telefone conhecido não comprova sua posse; rate limiting não torna segura a divulgação de nomes. Recuperar dados cadastrais exigiria decisão de produto e verificação de posse, fora desta correção.

A reserva de um telefone já cadastrado continua no cliente existente e não altera o nome salvo, mesmo que outro nome seja digitado.

O POST da reserva é enviado diretamente para `/api/bookings`, sem cadastro separado em `/api/customers`:

```json
{
  "serviceIds": [7, 8],
  "reviewedServices": [
    { "id": 7, "name": "Corte", "priceCents": 4500, "durationMinutes": 45 },
    { "id": 8, "name": "Barba", "priceCents": 3000, "durationMinutes": 30 }
  ],
  "localDate": "2026-12-28",
  "startsAtMinute": 540,
  "name": "Cliente Exemplo",
  "phone": "71999999999"
}
```

Os valores vêm das seleções reais. O cliente HTTP projeta explicitamente os seis campos. Nome/preço/duração em `reviewedServices` são valores de comparação da revisão, sem autoridade para cobrança; não são snapshots de gravação, status, UTC ou auditoria. Nome recebe trim e limite de 2–120 caracteres; telefone admite as mesmas formas básicas do cadastro, com 10–15 dígitos, até 30 caracteres formatados. O backend valida/normaliza novamente e resolve o Customer.

A confirmação 201 tem `{ data: { id, serviceName, priceCents, localDate, startsAtMinute, startsAtLocal, endsAtLocal, timezone, durationMinutes, status: 'confirmed' } }`. Com vários serviços, `serviceName` traz os nomes unidos por ` + ` e `priceCents` é o total. Nome/preço e horários apresentados vêm exclusivamente dessa resposta; o preço do catálogo/revisão não é usado como confirmação. Os horários dessa resposta incluem offset, diferentemente dos horários de parede da disponibilidade. A tela mostra somente serviço, data e horário. Nenhum dado pessoal adicional é esperado ou exibido. Nome/telefone do formulário são removidos do estado após sucesso.

## CSRF, cookies e ambiente

Todas as chamadas mantêm `credentials: 'include'`. GET não exige nem prepara XSRF. POST passa pelo mesmo `apiFetch`: lê XSRF-TOKEN, compartilha somente a preparação CSRF em andamento quando necessária e envia X-XSRF-TOKEN. Não há segundo cliente HTTP, armazenamento de token ou repetição de escrita após erro. Falha comprovadamente anterior ao despacho do POST informa que nenhuma reserva foi enviada.

Definir `VITE_API_URL` para a API, sem barra final obrigatória; variável ausente usa `/api` da própria origem e exige proxy. As variáveis VITE_* são públicas: não colocar chaves privadas, senhas ou APP_KEY nelas. O backend precisa permitir a origem exata do frontend e credenciais no CORS, incluindo exposição de Retry-After se a API estiver em outra origem. Use o mesmo hostname nas duas aplicações para permitir leitura do cookie XSRF conforme o contrato atual, por exemplo localhost nas portas 5173 e 3333. Cookies/HTTPS/SameSite devem ser configurados no backend para o ambiente real; esta PR não altera essa configuração.

### Limitação de CORS identificada

O backend atual usa `exposeHeaders: []`. Em chamadas de outra origem (inclusive portas distintas), o navegador não disponibiliza Retry-After ao JavaScript. Nesse cenário, o contador usa **60 segundos**, conservadoramente cobrindo a janela de 60 segundos dos limites atuais de consulta/criação; não tenta inferir headers privados nem contorna CORS/CSRF.

Para exibir o prazo exato retornado pelo servidor, usar um proxy `/api` na mesma origem do frontend ou, em outra PR autorizada do backend, expor explicitamente `Retry-After` no CORS. Esta PR não altera o backend ou a hospedagem. O consumo direto cross-origin permanece dependente de CORS/cookies corretos e do prazo conservador enquanto o header não estiver exposto.

## Erros e resultado incerto

- 409: invalidar o slot e pedir atualização manual dos horários. Preserva serviço, data e contato; não reapresenta o slot antigo como selecionado.
- 422 `BOOKING_DATE_OUT_OF_RANGE`: validar `policy` do erro e sua consistência com a data recusada, atualizar limites, invalidar horário e voltar à escolha de data. Preserva serviço, nome, telefone e valor da data para correção.
- 422 `PUBLIC_BOOKING_NOT_ACCEPTED`: recusa definitiva daquela tentativa, mantendo revisão e dados. Exibe orientação genérica de contato com a barbearia; não utiliza detalhes extras/mensagem arbitrária do JSON, não revela quantidade ou reservas de terceiros e não afirma erro no telefone. A confirmação fica bloqueada para a mesma tentativa até edição explícita dos dados, sem reenvio automático e sem resultado incerto.
- 422 `BOOKING_SERVICE_UNAVAILABLE` na consulta de horários: voltar à escolha de serviços. A atualização do catálogo retira da seleção somente os que saíram da lista.
- Outros 422 de dados/serviço mantêm o tratamento anterior. Erro de política malformado nunca atualiza limites; a interface pede atualização em vez de confiar no JSON.
- 429: respeitar Retry-After em segundos ou HTTP-date; sem valor válido, aguardar 60 segundos. Catálogo, disponibilidade e confirmação têm prazos separados, coerentes com os orçamentos independentes do backend. O botão correspondente fica desabilitado e a função também verifica o prazo. O contador por si só não dispara requisição; a revalidação de virada de dia também respeita o prazo.
- 503: mensagem de indisponibilidade temporária, permitindo nova tentativa manual.
- 403/419 de CSRF: manter o tratamento existente e orientar atualização da página; não reenviar o POST automaticamente.
- Erro de rede/abort/timeout após despacho, resposta de sucesso inválida ou 500 inesperado: manter a revisão, avisar que a reserva pode ter sido criada e bloquear a confirmação e a volta às etapas. Não há tela separada para o resultado incerto.

Antes de cada confirmação há uma leitura do catálogo para detectar alterações da oferta e uma leitura nova da disponibilidade, limitada a 20 segundos, validando a janela e se o mesmo intervalo (início e fim) ainda está livre. Falha/timeout nessa leitura não envia POST e não é resultado desconhecido. O POST mantém seu timeout próprio de 20 segundos. A janela entre leitura e gravação continua sujeita a concorrência; a API decide o resultado final. A preparação CSRF compartilhada mantém o ciclo original e não é abortada globalmente para outros consumidores. A navegação/desmontagem aborta a operação local e ignora atualizações tardias; isso **não garante rollback no servidor**.

**Não há idempotência no backend.** Se a conexão cair após o envio, a reserva pode ter sido criada sem a resposta chegar. A interface não afirma sucesso nem falha, não repete automaticamente e orienta contato com a barbearia pelo canal já conhecido, sem inventar número. Sair/recarregar perde o estado local e pode esconder essa incerteza: o cliente deve verificar com a barbearia antes de enviar novamente. Não há recuperação pública por telefone/ID nem token de cancelamento nesta etapa.

Um ref bloqueia submissões simultâneas antes da próxima renderização; botões/fieldset ficam desabilitados durante o POST. A confirmação não dispara outra reserva. Nome e telefone não são gravados em localStorage, sessionStorage, URL ou logs pela aplicação. O preenchimento automático do navegador pode ser oferecido pelos campos nativos e fica sob controle do usuário.

## Validar localmente

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run dev -- --host localhost
```

Vitest/Testing Library usam fetch simulado conforme os transformers reais: cobrem catálogo, seleção, datas/passado, respostas antigas, contato, revisão, payload, CSRF/cookies, 201, submissão duplicada, erros, prazos e incerteza. As regressões de `/admin`, sessão direta, login/logout e 404 permanecem. A UI usa caixas de seleção e rádios nativos, labels, fieldsets/legends, aria-current e alert/status, foco de etapas, alvos de toque e layouts para mobile/desktop. Não há auditoria formal com leitor de tela nesta PR.

A checagem interativa em Chrome headless utiliza interceptação local das APIs em desktop (1440×1000) e mobile (390×844), incluindo seleção, revisão, confirmação, acesso a `/admin`, ausência de rolagem horizontal e POST único. Essa checagem visual histórica utilizou respostas simuladas e não constitui prova de integração. A integração real desta etapa é coberta separadamente pela suíte E2E com o backend da PR #18 e SQLite descartável, descrita abaixo. Não foram feitas chamadas ao backend de desenvolvimento que possam persistir sessão ou reserva.

Roteiro com backend real, **em ambiente de testes autorizado**:

1. Configurar VITE_API_URL, CORS e hostname/cookies. Disponibilizar serviços ativos e calendário futuro nesse ambiente.
2. Abrir `/`, selecionar serviço/data e conferir que somente slots reais aparecem.
3. Escolher horário, preencher contato, voltar entre etapas e revisar todos os valores.
4. Confirmar uma única vez; conferir 201, serviço, data e horário do servidor e remoção da vaga numa nova consulta de disponibilidade.
5. Simular disputa de vaga para verificar 409 e atualização manual, mantendo os dados.
6. Testar 429 com Retry-After, 422, 503 e interrupção da resposta após POST; conferir que não há retry automático nem confirmação inventada.
7. Testar `/admin`, sessão persistida, login/logout, voltar/avançar e 404.
8. Repetir em mobile, com teclado, foco, zoom e nomes/descrições longos.

O roteiro de confirmação cria reservas no ambiente escolhido. Não executá-lo contra o banco de desenvolvimento/produção sem autorização. Não há mudanças no backend, migrations, gestão administrativa de reservas, cancelamento público, pagamentos, notificações, múltiplos profissionais ou laboratório 3D nesta etapa.

## Integração R04 — Etapa 10.2B

Esta versão depende dos contratos da [PR #18 do backend](https://github.com/alissonrochas/lourenco-backend/pull/18), commit `f823e60e745ba36932eea4eced5b5ce9032601ff`, ainda aberta na implementação desta etapa. Não se presume que a main do backend tenha esses campos. Sem política válida, o seletor e o avanço da etapa de data ficam bloqueados e há atualização manual; não se inventa um horizonte alternativo.

A descoberta ocorre ao entrar na escolha de data, com um GET de disponibilidade para a data estimada em `America/Sao_Paulo`. Essa data é somente uma tentativa: um 422 de horizonte válido também fornece os limites autoritativos. A política é mantida em memória durante o fluxo e reutilizada ao voltar entre etapas, evitando consultas repetidas por renderização. **Atualizar horários** aparece somente quando a consulta falhou ou o horário foi ocupado, e também relê os limites quando necessário. Escolher o mesmo dia consulta os horários outra vez. Consultas atrasadas/abortadas não substituem dados de uma seleção mais nova; uma sequência de leituras impede regressão dos limites por resposta antiga.

São validados formato/calendário real das datas, minDate <= maxDate, fuso exato e inclusão da data consultada na política de uma resposta 200. Um erro de horizonte deve excluir a data recusada e conter limites válidos; objetos malformados não são adotados. Apenas campos públicos permitidos são retidos. O cliente não valida o tamanho da janela contra um número fixo, pois a configuração pertence ao servidor.

A checagem local de dia não soma dias nem transforma uma política antiga em nova. Ao detectar mudança de dia, consulta o servidor e, se a seleção perdeu validade, volta à data preservando contato/serviço. Se o dispositivo estiver com hora incorreta, a leitura obrigatória anterior ao POST ainda detecta a mudança real no servidor. Sem relógio confiável/timestamp de servidor, não há promessa de atualização visual instantânea exatamente à meia-noite; o backend revalida todas as escritas. Leituras normais não são feitas a cada minuto: é uma checagem local, com nova consulta somente na mudança de dia. Uma descoberta por entrada de fluxo, uma consulta do primeiro dia e de cada data selecionada e uma leitura antes do POST são o caminho usual, sem repetição de escrita.

A fixture versionada `e2e/backend-fixture.stub` usa `String(71970000000 + created)` na paginação: preserva 51 reservas, primeira identidade esperada e todas as asserções, sem exceder a cota de um contato ou criar exceção no backend. Os cenários A/B agora também verificam restrição de datas e terceira reserva recusada com mensagem genérica. O cenário E6 coordena os dois POSTs após as leituras reais anteriores, mantendo dois envios concorrentes ao SQLite e todas as asserções: sem essa coordenação, a nova leitura pode corretamente evitar o segundo POST e o teste antigo ficava esperando uma resposta inexistente. Não foram aumentados timeouts nem reduzidas asserções. O cenário de rate limiting conta a descoberta inicial, o primeiro dia e mais 58 consultas para esgotar o orçamento existente de 60, preservando suas verificações de 429/Retry-After/CORS. A suíte mantém 44 execuções desktop/mobile.

Testes frontend: 253 aprovados, incluindo 37 novos casos de política/fluxo; lint aprovado com somente o aviso preexistente de Fast Refresh em button.tsx, typecheck e build aprovados. Os testes de UI incluem relógio incorreto, atualizações do servidor, viradas de calendário/meia-noite, respostas antigas, preservação de dados, timeout de leitura e recusa definitiva. Os testes anteriores de 201/409/429/503, CSRF, resultado incerto, rotas e autenticação permanecem.

Para integração real, com o backend da PR #18 na pasta irmã (ou `E2E_BACKEND_PATH` correspondente), executar `TMPDIR=/dev/shm E2E_BROWSER_CHANNEL=chrome npm run test:e2e` em Linux, se tmpfs estiver disponível. O harness existente cria suas próprias cópias e bancos e não carrega `.env` original. Nenhum patch temporário de fixture é necessário: a correção faz parte desta PR. Relatórios ficam ignorados no Git. Resultados são execuções locais relatadas pelo Codex, não checks independentes de CI.

As limitações de posse não verificada do telefone, inferência indireta por recusa e ausência de idempotência pública continuam. Recarregar a página perde os dados e eventual estado incerto; não foi acrescentada recuperação por telefone. Esta etapa não declara prontidão para produção, não muda o backend e não realiza merge/deploy.

Resultado final da suíte versionada: **44 E2E reais aprovados (22 desktop e 22 mobile)** com o backend da PR #18 em `f823e60e745ba36932eea4eced5b5ce9032601ff`. O harness confirmou preservação de arquivos originais e remoção de processos/bancos descartáveis. Não foram usados patches externos à PR para esse resultado.


### Concordância explícita — estabilização 1.1

Ao abrir a revisão, o hook congela os dados dos serviços mostrados. O POST inclui `reviewedServices` com ID, nome, preço e duração bruta de cada item. O catálogo continua informativo; a verificação decisiva acontece na transação do backend, após obter o writer lock.

Mudanças detectadas no catálogo ou HTTP 409 `BOOKING_OFFER_CHANGED` invalidam revisão/horário e voltam à seleção. O feedback informa nome anterior/novo, preço anterior/novo, duração anterior/nova ou serviço indisponível. Contatos permanecem em memória. Serviços disponíveis continuam selecionados; removidos/inativos exigem outra escolha. É necessário escolher horário, revisar e confirmar novamente. Nenhum POST é reenviado automaticamente.

Se a duração mudar entre a leitura do catálogo e a disponibilidade, o hook relê o catálogo antes de classificar o conflito de intervalo. Serviço indisponível na leitura 422 também desencadeia recuperação da oferta. Se o catálogo não puder ser recuperado após uma rejeição definitiva, a revisão antiga fica bloqueada até atualização explícita da lista. Falha de catálogo antes do POST não é resultado incerto; falha de rede depois do despacho continua incerta e sem reenvio.

Além de validar o formato de um 201, o cliente confere nomes, total, duração ocupada, data e início contra os termos enviados. Uma confirmação incompatível é tratada como resultado incerto, pois pode já ter sido gravada; não é exibida como sucesso nem reenviada. O servidor continua sendo a autoridade de preço e calcula os snapshots exclusivamente do banco.

O contrato mudou somente no POST público: consumidores sem `reviewedServices` recebem 422. Coordenar a entrega dos dois projetos e solicitar atualização de páginas antigas. Não há fallback inseguro, armazenamento local de dados pessoais, nova autenticação, pagamento ou dependência externa.
