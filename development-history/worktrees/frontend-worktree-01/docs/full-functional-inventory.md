# Fechamento funcional e lançamento — 15/12/2026

**NÃO PRONTO para o lançamento completo solicitado.** O núcleo de agenda está integrado e testado, mas existem ações visíveis sem implementação e canais externos ainda não validados. A classificação técnica anterior **PRONTO PARA HOMOLOGAÇÃO** permanece compatível com esse parecer: homologação não é liberação para clientes reais.

## Decisão vigente — WhatsApp manual no lançamento

Atualização do proprietário: WhatsApp será apenas contato manual via `wa.me`. **Cloud API, disparos automáticos, webhooks, filas de mensagens e serviços pagos estão fora do lançamento.** Propostas anteriores F2/F6 relativas a automação não serão executadas nem contam como bloqueador obrigatório dessa modalidade de contato. Um formulário com entrega por provedor também não é necessário para o canal WhatsApp escolhido; não será simulado.

`VITE_BARBERSHOP_WHATSAPP_MESSAGE` permite saudação pública genérica opcional, até 500 caracteres. A URL usa `encodeURIComponent`, sem interpolar nome, telefone de cliente, reserva ou serviço. Configuração vazia não adiciona `text`; texto inválido não desativa um número válido e o gate de configuração informa o problema. O visitante revisa e envia no WhatsApp; o site não confirma envio/entrega. Saudação e ausência podem ser configuradas pelo proprietário no WhatsApp Business, fora do sistema.

Canais públicos auditados: contato em todas as etapas e erros (`PublicContactLinks`), “Fale comigo” após confirmação (`BookingConfirmed`) e o contato repetido dentro dessa confirmação. Todos usam o mesmo helper e número configurado. Sem número válido não há link fictício. O botão administrativo direcionado ao cliente tem finalidade distinta, não deve ser redirecionado ao telefone da barbearia; foi mantido como contato manual por decisão do proprietário; reaproveita o número cadastrado e exige conferência do país quando ausente.

Continuam necessários o teste real da conta/destinatário pelo proprietário, validação do pin no Maps e os demais gates funcionais/operacionais. O endereço foi expressamente confirmado pelo proprietário. Documentação histórica sobre automação abaixo é apenas opção futura, condicionada a novo escopo; não autoriza implementação ou contratação.

## Bases, alcance e evidências

- Frontend: `f9997d97b410015bf914f2305bbe6879c9ab5cf3`, branch isolada `feat/functional-contact-foundation`.
- Backend: `8ec82e3f98d27f2253beb8bca0d2aabf2a791285`, worktree de leitura/teste `audit/full-functional-inventory`, sem alteração de código.
- Raiz local: `/home/sid/.local/share/lourenco-functional-closure`. Relatórios de execução e capturas estão em `reports/`, fora dos repositórios.
- Inventário de fonte: **96 módulos TS/TSX**, **257 templates de controles/rotas/handlers**, **31 declarações de rotas backend**, **65 funcionalidades**. O grafo de imports alcança 75 módulos a partir de `src/main.tsx`; `src/lib/utils.ts` não é importado pelo produto. Código legado Inertia é identificado separadamente.
- A revisão incluiu botões/links/campos/forms/dialogs/details/summary e handlers em wrappers, menus gerados por arrays, ações por swipe, paginação automática, assets e rotas legadas. Um template em um laço pode gerar vários controles reais. Tipos, helpers e componentes de apresentação são associados à funcionalidade que suportam; não são recursos independentes inventados para inflar o total.
- **100% dos itens catalogados têm classificação e referência de fonte. Isso NÃO significa 100% dos estados possíveis executados nem todos os dispositivos/provedores testados.** Não houve envio de mensagem, publicação de avaliação ou teste de ligação real. Mocks sob `src/test`, Vitest e cenários E2E declarados não são recursos simulados de produção.

### Anexos rastreáveis

- [Todas as funcionalidades, lacunas, custos, riscos, recomendações e testes](functional-inventory/features.md).
- [Cada controle/template, atributos, arquivo, linha e família funcional](functional-inventory/controls.csv).
- [Cobertura e contagens](functional-inventory/coverage.json).
- [Módulos e alcance dos imports](functional-inventory/source-files.json).
- [Todas as declarações de rotas backend](functional-inventory/backend-routes.json).
- [HTML, CSS, assets, recursos de teste e legado](functional-inventory/entrypoints-and-assets.md).

Classificações: FUNCIONAL = comportamento delimitado implementado e validado por integração/HTTP real; PARCIAL = há comportamento real, com lacuna explicitada; SIMULADA = referência/template fictício fora de teste; NÃO IMPLEMENTADA = recurso ausente ou ação visível que só apresenta planos; BLOQUEADA POR CONFIGURAÇÃO EXTERNA = depende de dados/conta/validação do proprietário. Uma entrega manual externa permanece parcial/bloqueada até validar o destinatário e o resultado real.

Distribuição do candidato: **29 FUNCIONAL; 18 PARCIAL; 2 SIMULADA; 11 NÃO IMPLEMENTADA; 5 BLOQUEADA POR CONFIGURAÇÃO EXTERNA.** Não é um percentual de prontidão: um único recurso crítico ausente impede o aceite.

## Situação por superfície

| Superfície | Verificado | Pendência real |
| --- | --- | --- |
| `/` | Catálogo ativo, múltiplos serviços, política da API, mês/dias, disponibilidade, nome/telefone, revisão, confirmação persistida | Contato humano e localização precisam validação externa; recuperação após resposta incerta depende desse canal ou novo protocolo |
| `/admin` | Login/me/logout, autorização, setup, Início, Agenda, Serviços, Clientes, Configurações e editor de horários | Notificações são só planos; Segurança não altera conta; não há recuperação self-service |
| Agenda | Data diária, busca de todas as páginas, ações/detalhes, cancelados/histórico, auditoria, conclusão/desfazer | Tela não oferece intervalo de datas; avaliar necessidade, sem alegar truncamento em 100 registros |
| Clientes | Busca privada, cadastro, agendamento administrativo de um serviço, métricas reais delimitadas | País/identidade telefônica legado; edição/paginação server-side futuras; média de avaliação não existe |
| Serviços | Cadastro, edição, ícones locais, ativação, exclusão só sem histórico; snapshots preservados | Não é upload de fotografia nem cadastro de múltiplos profissionais |
| Horários | Semana, intervalos, bloqueios, exceções, confirmação, ETag e reservas protegidas | Guard depende de `history.state.idx`; rever em upgrade do router |
| Mobile | Reflow/teclado/foco em Chrome, cinco larguras e duas fontes | Aparelhos físicos, Safari/Firefox, leitores de tela e aplicativos externos pendentes |
| Backend legado | Rotas Inertia e componentes inspecionados | `/` e `/dashboard` são starter templates; não expor como produto; signup/settings sem rota não justificam criar contas de clientes |
| Arquivos públicos | Favicon e sprite de serviços usados; assets extras e referência de design inspecionados | `public/ideia-desktop.png` contém mock de painel, nomes e métricas; não é dado do dashboard e não tem import no app, mas é servível diretamente. Limpar artefato de release em PR própria |

Não há depoimentos numéricos fictícios no dashboard: “Avaliação média” mostra `–` porque não existe fonte. Isso é uma lacuna, não uma métrica implementada. “Receita do dia” é soma dos preços históricos dos atendimentos concluídos, não conciliação de pagamentos; ajustar a descrição após concordância do proprietário.

## Correções independentes implementadas nesta branch

1. Configuração pública tipada para WhatsApp, Maps, e-mail, avaliação, privacidade, termos e release. Nenhum valor fictício de fallback. `VITE_` nunca deve receber credencial de fornecedor.
2. Contato público acessível também antes da confirmação, inclusive quando o fluxo está bloqueado por quota/erro. Somente links válidos são interativos; ausência é explicitada. Abrir aplicativo/conversa não é apresentado como envio/entrega.
3. Confirmação usa links externos seguros, sem nome/telefone/reserva em texto pré-preenchido; preserva o recibo real e não cria uma confirmação adicional.
4. Ação WhatsApp de cliente substitui o botão desativado por conferência explícita do número internacional. Não presume `+55`, não altera o cliente, não envia conteúdo e não armazena dados. Foco nativo/teclado e reflow testados. `tel:` existente permanece distinto de WhatsApp.
5. Sobre deixa de exibir `pipipopopo` e `v1.0.0` fictícios. Segurança informa as capacidades e limitações reais; isso **não implementa troca de senha/e-mail ou duração de sessão**. O sino continua identificado no inventário como NÃO IMPLEMENTADO.
6. Gate `npm run check:public-contact`: verifica apenas sintaxe/ausência/configuração insegura. Não comprova conta, propriedade de domínio, pin, entrega ou prontidão global. Build genérico continua possível para desenvolvimento; inserir o gate na futura rotina de release, com checklist humano.

Não houve mudança de API/backend, preços, autenticação, modelos, regras de reservas, migrations, dependências ou lockfiles. O contrato `reviewedServices`, os erros `409 BOOKING_OFFER_CHANGED` e `422 BOOKING_TOTAL_PRICE_INVALID` permanecem intactos.

## Dados públicos recebidos e configuração

O proprietário informou `+55 38 9983-9463` e `Rua Quatro Vintens, 320, Serra Dos Cristais, Diamantina MG, 39100-000, Brasil`. O número foi preservado exatamente, resultando em `https://wa.me/553899839463`: **não foi acrescentado um 9**. A resposta posterior repetiu o endereço; não confirmou expressamente a conta WhatsApp. Deve-se validar no aparelho do proprietário antes de publicar.

Foi criado somente neste worktree um `.env.local` novo, ignorado pelo Git, com esses valores públicos. Não foi alterado qualquer `.env` existente. Maps usa busca textual pelo endereço fornecido, não um Place ID/pin verificado. O link oficial ainda deve ser fornecido/confirmado. Não há e-mail, URL de avaliações ou política inventados.

Variáveis disponíveis em `.env.example`:

| Variável | Uso / responsável |
| --- | --- |
| `VITE_BARBERSHOP_WHATSAPP` | Número explícito `+país DDD número`; proprietário confirma a conta e a conversa |
| `VITE_BARBERSHOP_WHATSAPP_MESSAGE` | Saudação pública opcional; mensagem pré-preenchida não é enviada automaticamente |
| `VITE_BARBERSHOP_MAPS_URL` | URL HTTPS oficial do local; proprietário confere endereço/pin/rota |
| `VITE_BARBERSHOP_EMAIL` | Opcional, abre aplicativo; proprietário fornece caixa e verifica recebimento |
| `VITE_BARBERSHOP_REVIEWS_URL` | Link oficial; não representa coleta, média ou moderação |
| `VITE_PRIVACY_URL`, `VITE_TERMS_URL` | Conteúdo real aprovado pelo responsável, não políticas geradas para preencher espaço |
| `VITE_RELEASE_ID` | Identificador real de build/commit; ausência mostra desenvolvimento |

Configuração Vite é embutida no build: mudar env no servidor depois não modifica um bundle existente; é necessário rebuild. Nenhum segredo em arquivo público. O frontend permite configuração vazia em desenvolvimento, mas **ausência não é aceita como recurso concluído para lançamento**.

## Decisões necessárias antes das integrações

### Contato: canal manual escolhido; formulário fora do lançamento

WhatsApp manual é contato real quando o número correto abre uma conversa e o proprietário recebe a mensagem enviada pelo usuário. Não oferece garantia de entrega pelo site, não requer API de disparo e não satisfaz sozinho o requisito de formulário integrado com feedback de envio.

Somente se uma etapa futura autorizar formulário: aguardar caixa destinatária, domínio de remetente e provedor. Contrato proposto para revisão: `POST /api/contact` recebe somente nome, meio de retorno validado e mensagem limitada; destinatário fixo no servidor, sem arquivos/anexos/URLs de callback. `202` significa recebido/enfileirado, nunca “entregue”; validação 422, limite 429, indisponibilidade 503. Duplicação e resposta perdida precisam semântica idempotente definida antes da implementação.

Recomendação técnica: outbox durável, limite de corpo, quotas por IP/global e custo, CSRF preservado, headers sem dados do usuário, prevenção de header injection, logs sem mensagem/telefone/e-mail, retenção limitada, alertas de fila e webhooks autenticados quando aplicáveis. Testar recebimento e falha na caixa real depois de configurar credenciais exclusivamente no servidor. Não foi criado endpoint que finge enviar.

### Avaliações reais

Primeiro passo recomendado: link oficial do Google, sem inventar depoimentos. Exibir notas no site é outra integração. Places exige chave/billing e regras de atribuição/cache; avaliações próprias exigem token opaco de uso único após atendimento concluído, moderação, proteção antifraude e política de publicação. Não vincular autoria a nome/telefone público automaticamente. Não publicar uma avaliação falsa para testar.

### Notificações: separar central interna de integrações futuras fora do lançamento

- Central dentro do painel: eventos duráveis reais e estado lido/não lido por administrador; nenhum provedor pago é obrigatório. Não substituir o sino por uma mera lista de reservas e declarar o requisito concluído.
- Confirmação ao cliente: enviar somente após commit por outbox; nunca antes da reserva existir.
- Lembrete: job persistente, timezone da barbearia, rechecagem de status/horário e cancelamento antes de cada envio.
- Cancelamento: evento na primeira transição, mantendo a primeira auditoria; retry não pode gerar mensagem duplicada.
- Push/PWA: permissão/subscription/SW e conteúdo genérico na tela bloqueada; instalar PWA não significa receber push e vice-versa.

Automação WhatsApp requer conta elegível, número autorizado, opt-in/regras de mensagens e templates quando exigidos; e-mail exige destinatário coletado com finalidade clara, hoje ausente no cadastro do cliente. Não adicionar um campo obrigatório ou autenticação de clientes sem plano de contrato. Recibos “aceito pelo provedor”, “entregue” e “lido” são estados distintos. Credenciais, serviços externos ou envio real não foram inventados.

## PRs pequenas, em ordem de dependência

Cada linha é uma entrega revisável. Nada foi publicado, contratado ou integrado automaticamente.

| PR proposta | Objetivo e arquivos/componentes | Dependência / risco | Testes e aceite |
| --- | --- | --- | --- |
| F0 — inventário e decisões | Este documento, catálogo e rastreabilidade; aprovar escopo do produto completo | Proprietário escolher contato, avaliações, tipos de alertas, recuperação e responsável de dados | Revisão de cada item; nenhuma ausência mascarada; distinguir código legado e produto |
| F1 — contatos manuais e informação verdadeira | Alterações locais em `contactConfig`, `PublicContactLinks`, `BookingConfirmed`, `CustomerWhatsApp`, `SettingsDashboard`, env/script e testes | Dados públicos confirmados; risco de destinatário incorreto; sem novos pacotes/backend | Vitest + F1–F3 + regressões; proprietário abre destinos reais e recebe contato; sem envio automático falso |
| FUTURO, não executar — F2 formulário integrado | Backend validator/controller/serviço/outbox e formulário público | Aprovar contrato/provider/remetente/retensão; migration somente após revisão; dependência F0/F1 | 422/429/503, quotas, header injection, idempotência, fila/restart, recibo e recebimento reais |
| F3 — avaliações: link oficial | URL configurada, texto correto na confirmação e instrução de coleta real | Perfil oficial confirmado; sem API de notas | Link real, ausência/config inválida, acessibilidade; não coletar depoimentos fictícios |
| F4 — notas reais, se desejado | Fonte Places ou fluxo próprio pós-atendimento, API/UI privada/pública limitada | Decisão separada de F3, billing/atribuição ou moderação; privacidade de autores | Fonte/falhas, média correta/zero, token e reuso, consentimento e atribuição |
| F5 — central administrativa real | Eventos, leitura por admin, `NotificationsButton`, preferências e retenção | Novo contrato/modelo: apresentar desenho antes de migration; não precisa provedor externo | Auth/CSRF, novos/cancelados, lido/reload, isolamento, nenhuma notificação sintética |
| FUTURO, não executar — F6a confirmação externa | Outbox transacional + worker e recibos para um canal aprovado | F2 ou provedor configurado, política de posse/opt-in; risco de vazamento/envio duplicado | Sem envio em rollback, retry/restart, webhook assinado/duplicado, entrega real |
| FUTURO, não executar — F6b lembrete/cancelamento | Jobs e rechecagem de estado, cancelamento da fila e auditoria | F6a; dono define antecedência e canais | Reserva cancelada não recebe lembrete; conflito de workers, timezone, primeira auditoria |
| F6c — push/PWA, se aprovado | Manifest/SW/subscriptions e preferências reais | F5, aparelhos e consentimento; não bloquear agendamento sem permissão | iOS/Android, permissão recusada/revogada, tela bloqueada sem PII, subscription expirada |
| F7a — recuperação operacional | Runbook de acesso e restauração segura, sem senha em docs/logs | Proprietário indica responsável e identidade de quem pode pedir recuperação | Ensaio com conta sintética, troca segura, sessão antiga revogada quando suportado |
| F7b — segurança de conta no painel | Senha/e-mail/perfil/reset conforme política aprovada | Mudança de auth é alto risco: desenho/reautenticação/token/revogação antes do código; canal de F2 se e-mail | TTL/hash/uso único, resposta genérica, CSRF/rate limit, revogação e ataques de takeover |
| F8a — telefone e quota | País explícito, contrato coordenado e plano de legado/duplicados | Não mudar normalização em segredo; nenhuma fusão automática de clientes | Nacional/internacional, migração reversível, quota, concorrência e ausência de enumeração |
| F8b — acabamento de gestão | Rótulo de receita; multi-serviço admin/intervalos/edição de cliente se aprovados | São decisões de produto, não funções que existem hoje; manter preços históricos | Regressões históricas/preços e concorrência, >100 reservas sem perder linhas |
| F9 — limpeza da superfície de release | Mock estático e starters/rotas legadas, sem remover função aprovada | Validar deploy same-origin/proxy; nenhuma autenticação nova | Nenhum mock de painel no build, SPA/API/404 corretos, admin e CSRF preservados |
| O1–O3 — preparação operacional anterior | Revisar patches isolados de persistência/health/backup, proxy/systemd e CI/runbooks | Hospedagem/domínio, custos e segredos reais; não estão nesta branch | Ensaio já realizado deve repetir no provedor: restart, restore, HTTPS, quotas, alertas e rollback |
| H1 — homologação e aceite final | Matriz completa de todos os itens aprovados e dispositivos reais | Dependências externas reais prontas; backup verificado; nenhuma ação visível quebrada/simulada | Lista assinada de evidências por função, teste de recebimento/recovery/alerts, monitoramento inicial |

Separar implementação de contrato/migration/backend e UI consumidora quando apropriado, com integração coordenada. Não criar dez PRs dependentes sem decisão de produto. Recursos que o proprietário decidir explicitamente não oferecer devem ter promessa/ação retirada em PR revisada, preservando a identidade; **não simplesmente esconder funcionalidades aprovadas para declarar êxito**.

## Custos e fontes verificadas em 15/12/2026

- Contato manual `wa.me`: abre conversa com número internacional; não é API de envio. [Documentação WhatsApp](https://faq.whatsapp.com/5913398998672934/?locale=pt_BR).
- Automação WhatsApp: cobrança varia por mensagem entregue, mercado/categoria e possível BSP; regras de janela/template/opt-in e orçamento precisam decisão. Não há tarifa brasileira fixa estimada aqui. [Preços oficiais](https://whatsappbusiness.com/products/platform-pricing/), [recursos](https://whatsappbusiness.com/products/business-platform-features/).
- E-mail: comparar domínio/caixa e franquia/plano. Resend publica limite diário 100 no Free; isso não é garantia de entrega nem escolha/contratação do fornecedor. [Tabela oficial](https://resend.com/pricing).
- Google: link manual inicial evita API de notas. Places usa billing e cobrança por SKU/field mask; revisar quota/custo antes de ativar. Não considerar vigente o crédito antigo de US$200 com término em 2025. [Billing](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing), [políticas](https://developers.google.com/maps/documentation/places/web-service/policies), [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details).
- Hospedagem/backup/domínio/monitoramento: arquitetura e estimativas constam do plano operacional anterior, não contratadas. Usar um processo Node e SQLite persistente fora de releases inicialmente; jamais disco efêmero ou múltiplas instâncias sem novo projeto de concorrência/limites.

## Critério de lançamento e participação do proprietário

Para lançamento completo, encerrar cada item **visível e aprovado** com resultado real, não apenas clique, e os gates operacionais do relatório anterior. Não é necessário criar cadastro/login de cliente, pagamentos ou múltiplos profissionais porque código legado/imagem de referência menciona recursos extras. Qualquer expansão assim exige decisão própria.

Proprietário: confirmar WhatsApp/recebimento e pin, fornecer e-mail e links oficiais, escolher tipo de contato/avaliações/notificações, autorizar contas/limites financeiros, aprovar texto de privacidade/termos e responsável de recuperação, cadastrar serviços/horários reais e validar aparelhos reais. Senhas/chaves devem ser inseridas no secret store/ambiente do servidor, nunca na conversa, frontend ou Git.

Responsável técnico: manter contratos/testes/CI, implementações em PRs pequenas, backup/restore e rollback, patching de dependências e proteção de abuso; registrar resultado incerto sem reenvio automático e monitorar fila/entregas sem PII. Nenhum alerta ou contato será chamado de entregue sem prova apropriada.

Pendências técnicas de liberação: dependências com avisos de severidade crítica ainda demandam triagem/patch; limite por telefone não prova posse e variantes com/sem país não são unificadas; limiter em memória é por processo/reinício; catálogo público ainda pode criar sessões; backups offsite/retensão/domínio/provedor e integrações reais não foram provisionados. Patches operacionais anteriores permanecem isolados, preservados e sem publicação.

## Reprodução

Node 24, dependências existentes com `npm ci`. Em worktree isolado:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run check:public-contact
```

O último comando deve falhar se o contato obrigatório está ausente/inválido; configurações de teste são sintéticas. Uma passagem certifica somente sintaxe.

```bash
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-functional-closure/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-functional-closure/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=mobile
```

Executar sequencialmente e preservar os relatórios antes da segunda rodada. O runner cria cópias, banco e portas próprios; não lê `.env` da aplicação. F1 intercepta a navegação externa para destino sintético, sem envio real; F2 comprova estados não configurados; F3 mede reflow e teclado do novo diálogo. O ensaio adicional do bundle usa configuração pública recebida, API 503 declaradamente simulada e bloqueia toda requisição externa. Nenhum desses ensaios prova recebimento por WhatsApp/e-mail ou exatidão do pin.

O relatório local `reports/RELATORIO_FECHAMENTO_FUNCIONAL.md` registra os resultados reais, falhas intermediárias e preservação final; não inferir sucesso de um teste apenas por estar mencionado no catálogo.
