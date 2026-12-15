# Inventário funcional detalhado — 15/12/2026

Classificação do candidato local, não da main. FUNCIONAL descreve somente o comportamento e evidências delimitados. Links externos sem entrega ou destinatário confirmado não são concluídos. Templates de testes não são funcionalidades do produto.

## P01 — Rotas /, /admin e página inexistente

**FUNCIONAL**

- **Existe:** React Router, skip link, marca e retorno ao início; refresh preserva sessão
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** Vitest PublicPage/AdminPage; E2E public-shell e E1/E4
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/App.tsx;src/main.tsx;src/layouts/SiteLayout.tsx;src/pages/NotFoundPage.tsx

## P02 — Catálogo público e seleção múltipla

**FUNCIONAL**

- **Existe:** Lê apenas serviços ativos; nomes, descrições, preço e duração reais; ícones locais
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** E2E A/A2/S1/S2/booking-selection; funcionais public_services
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/pages/PublicPage.tsx;src/lib/serviceIcon.ts;src/components/ServiceIcon.tsx

## P03 — Disponibilidade, mês, dias e horários

**FUNCIONAL**

- **Existe:** API autoritativa; America/Sao_Paulo; datas locais; política de 30 dias; slots de 30 minutos e duração composta
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** A/A2/booking-selection pt-BR/T1/T2; unitários DST/leap year
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/usePublicBooking.ts;src/hooks/useDaySelection.ts;src/components/MonthPicker.tsx;src/components/DayStrip.tsx;src/lib/booking.ts;src/lib/dateLabels.ts

## P04 — Identificação pública sem conta

**FUNCIONAL**

- **Existe:** Nome/telefone validados; não consulta nem revela nome por telefone
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** N1; funcionais customers e booking_creation
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/pages/PublicPage.tsx;src/lib/customer.ts;app/controllers/customers_controller.ts

## P05 — Revisão explícita da oferta

**FUNCIONAL**

- **Existe:** reviewedServices obrigatório; transação compara composição, nome, preço e duração; preço calculado no servidor
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** O1/O2; unitários booking_services_price/booking_creation
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/lib/bookingOffer.ts;src/components/booking/BookingSummary.tsx;app/services/booking_creation_service.ts

## P06 — Confirmação e recibo na tela

**FUNCIONAL**

- **Existe:** HTTP 201 real, snapshots e dados retornados; não promete mensagem automática
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** A/A2/O1; tabela bookings inspecionada nos E2E
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/booking/BookingConfirmed.tsx;src/hooks/usePublicBooking.ts

## P07 — Conflitos e prevenção de duplicação

**FUNCIONAL**

- **Existe:** Lock/constraints transacionais; sem reenvio automático; botão pendente; 409/422/429/503 diferenciados
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** B/E6/E7/E8; testes funcionais/concorrência
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/lib/api.ts;src/hooks/usePublicBooking.ts;app/services/booking_creation_service.ts

## P08 — Resultado incerto após perda da confirmação

**PARCIAL**

- **Existe:** Bloqueia reenvio; instrui contato humano
- **Falta:** Falta reconciliação pública confiável e canal humano comprovado
- **Dependências:** Contato real; eventual token opaco/idempotência requer projeto
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Repetição pode criar expectativa errada; não reabrir consulta pública por telefone
- **Implementação recomendada:** Manter bloqueio e oferecer contato configurado; planejar recuperação sem enumeração
- **Testes / aceite:** E7 + perda de resposta/consulta assistida sem dados pessoais em URLs
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/usePublicBooking.ts;src/lib/api.ts

## P09 — Cadastro público legado

**PARCIAL**

- **Existe:** POST /api/customers retorna mensagem genérica e não sobrescreve nome; sem formulário dedicado no fluxo atual
- **Falta:** API isolada preservada, sem experiência pública independente
- **Dependências:** Decisão de manter endpoint legado
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Abuso pode criar linhas sintéticas; não revelar existência
- **Implementação recomendada:** Não criar formulário redundante; avaliar necessidade da rota
- **Testes / aceite:** Funcionais customer_privacy/security; unicidade e orçamento
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** app/controllers/customers_controller.ts

## P10 — Som de clique opcional

**PARCIAL**

- **Existe:** WebAudio sintetiza tick; falha não impede ação
- **Falta:** Audibilidade real/dispositivos físicos não verificada
- **Dependências:** Política de autoplay e preferência de som
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Evitar som obrigatório ou confundir com notificação entregue
- **Implementação recomendada:** Validar em dispositivos; eventual opção de silenciar sem prometer alertas
- **Testes / aceite:** Interação real com e sem AudioContext e áudio bloqueado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/lib/clickSound.ts

## C01 — WhatsApp público

**BLOQUEADA POR CONFIGURAÇÃO EXTERNA**

- **Existe:** Link seguro configurável em todas as etapas e confirmação; número informado preservado sem acrescentar 9
- **Falta:** Confirmar conta/destinatário do número de oito dígitos após DDD e envio manual real
- **Dependências:** Número e conta WhatsApp do proprietário
- **Custos possíveis:** Link não exige API de mensagens; conta/conectividade próprias
- **Segurança e privacidade:** Número público pode receber spam; rate limit da API não protege inbox externa. Abertura compartilha número/IP com terceiro; sem dados da reserva na URL
- **Implementação recomendada:** Validar número no aparelho do proprietário; rebuild com env público
- **Testes / aceite:** 408 Vitest; F2 ausência; href/rel; teste manual envio/recebimento pendente
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/booking/PublicContactLinks.tsx;src/lib/contactConfig.ts;src/components/booking/BookingConfirmed.tsx;src/lib/contact.ts

## C02 — WhatsApp administrativo por cliente

**PARCIAL**

- **Existe:** Botão antes desativado agora exige confirmação de país e abre wa.me sem texto; não edita registro
- **Falta:** Não comprova conta, envio ou entrega; telefone legado ambíguo
- **Dependências:** Conta/dispositivo e destinatário correto
- **Custos possíveis:** Link sem API paga
- **Segurança e privacidade:** Possível destinatário errado; minimizar metadados e não inferir +55
- **Implementação recomendada:** Conferir +país manualmente; normalização persistente em PR separada
- **Testes / aceite:** F1: API real, destinatário sintético interceptado, nenhuma escrita; foco/teclado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomerWhatsApp.tsx

## C03 — Endereço / Como chegar

**BLOQUEADA POR CONFIGURAÇÃO EXTERNA**

- **Existe:** Busca Google Maps com endereço fornecido; URL limitada a domínios oficiais
- **Falta:** Proprietário validar pin, rota e acessibilidade em aparelho real
- **Dependências:** Link oficial do estabelecimento ainda não fornecido
- **Custos possíveis:** Abrir link não requer chave Maps
- **Segurança e privacidade:** Não confundir busca textual com local verificado; terceiros recebem consulta
- **Implementação recomendada:** Substituir busca por link oficial confirmado; sem endereço inventado
- **Testes / aceite:** Validação URL/phishing; abrir pin/rota manualmente pendente
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/booking/BookingConfirmed.tsx;src/lib/contactConfig.ts

## C04 — Contato por aplicativo de e-mail

**BLOQUEADA POR CONFIGURAÇÃO EXTERNA**

- **Existe:** mailto opcional seguro, sem cabeçalhos arbitrários; sem sucesso de entrega
- **Falta:** E-mail real não informado; cliente instalado e recebimento real não testados
- **Dependências:** Caixa postal e endereço público reais
- **Custos possíveis:** Plano da caixa escolhido pelo proprietário
- **Segurança e privacidade:** URL não incluir dados do cliente; não prometer entrega
- **Implementação recomendada:** Informar endereço e testar ida/volta; mailto não substitui formulário integrado
- **Testes / aceite:** Unitários header injection; abrir cliente/receber manualmente
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/booking/PublicContactLinks.tsx;src/lib/contactConfig.ts

## C05 — Formulário Entre em contato com entrega

**NÃO IMPLEMENTADA**

- **Existe:** Não há endpoint, formulário, caixa ou provedor de entrega
- **Falta:** Validação, feedback recebido/enfileirado/falhou, proteção de abuso e entrega real
- **Dependências:** Escolha proprietário: WhatsApp manual ou formulário/e-mail; provedor+domínio+caixa
- **Custos possíveis:** E-mail: franquia/uso conforme provedor; Resend free até 100/dia na tabela consultada, sujeito às regras
- **Segurança e privacidade:** Open relay, injection de headers, spam, PII em logs, retenção e abuso financeiro
- **Implementação recomendada:** Não implementar agora. Preservar como possibilidade futura sob novo escopo. Destinatário fixo no servidor; tamanho/quota; CSRF; rate limit; remetente verificado; outbox durável e recibos autenticados
- **Testes / aceite:** 422/429/503, duplicação, replay, injeção, perda de resposta, caixa real, falha e recuperação
- **Escopo de lançamento:** Fora do lançamento inicial por decisão do proprietário: somente WhatsApp manual, sem Cloud API, automação, webhooks, filas ou serviço pago.
- **Código:** Sem implementação de envio; docs/full-functional-inventory.md

## V01 — Solicitar avaliação real no Google

**BLOQUEADA POR CONFIGURAÇÃO EXTERNA**

- **Existe:** Link opcional validado aparece só quando configurado; não gera nota/depoimento
- **Falta:** URL oficial e conta do estabelecimento
- **Dependências:** Proprietário fornecer link oficial de avaliação
- **Custos possíveis:** Link sem API paga
- **Segurança e privacidade:** Não afirmar cliente verificado ou conceder incentivo indevido
- **Implementação recomendada:** Preferir link oficial inicial; proprietário testar publicação real
- **Testes / aceite:** URL permitida/ausente; teste externo voluntário sem publicar avaliação fictícia
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/booking/BookingConfirmed.tsx;src/lib/contactConfig.ts

## V02 — Nota média e avaliações exibidas

**NÃO IMPLEMENTADA**

- **Existe:** Clientes mostra travessão em Avaliação média; nenhum dado coletado; nenhum depoimento inventado
- **Falta:** Fonte real, identificação/atribuição e critérios de média
- **Dependências:** Decidir Google Places versus avaliações próprias verificadas
- **Custos possíveis:** Places: billing/API por SKU; própria: desenvolvimento, moderação e eventual entrega de convite
- **Segurança e privacidade:** Fraude/moderação; não expor autor/telefone sem base; não raspar Google
- **Implementação recomendada:** Google: API server-side, restrições/atribuição/cache; própria: token pós-atendimento, uso único, limites, moderação
- **Testes / aceite:** Fonte indisponível/zero reviews, atribuição, média correta, token/replay, nenhum dado inventado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomersDashboard.tsx

## N01 — Sino de notificações / central

**NÃO IMPLEMENTADA**

- **Existe:** Abre PlannedDialog com planos de PWA/alertas; nenhuma notificação real
- **Falta:** Eventos reais, lista, leitura, preferências e sincronização
- **Dependências:** Decisão sobre tipos/retenção; nenhuma contratação para central interna
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Não publicar PII em notificações ou duplicar alertas; isolamento admin
- **Implementação recomendada:** Primeira PR central interna com eventos duráveis e leitura por admin; manter claramente pendente até lá
- **Testes / aceite:** Novo evento real, nenhum evento falso, autorização, mark-read, recarga e erro
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/NotificationsButton.tsx;src/components/admin/PlannedDialog.tsx

## N02 — Confirmação automática ao cliente

**NÃO IMPLEMENTADA**

- **Existe:** Somente confirmação visual após servidor; nada enviado
- **Falta:** Escolher canal/opt-in/templates/destinatário/recibos
- **Dependências:** WhatsApp Business Platform ou provedor e-mail; hoje cliente não fornece e-mail
- **Custos possíveis:** WhatsApp por mensagem entregue/mercado/categoria+BSP; e-mail conforme plano
- **Segurança e privacidade:** Não enviar antes do commit nem para número sem posse/consentimento; evitar duplicação
- **Implementação recomendada:** Não implementar agora. Preservar como possibilidade futura sob novo escopo. Outbox na mesma transação; worker durável, chave idempotente, status entregue/falhou via webhook autenticado
- **Testes / aceite:** Rollback sem envio, retry, webhook falso/duplicado, concorrência e entrega real
- **Escopo de lançamento:** Fora do lançamento inicial por decisão do proprietário: somente WhatsApp manual, sem Cloud API, automação, webhooks, filas ou serviço pago.
- **Código:** Nenhum provider/job no código atual

## N03 — Lembretes automáticos

**NÃO IMPLEMENTADA**

- **Existe:** Nenhum scheduler/outbox/PWA
- **Falta:** Janela, antecedência, timezone, opt-out e regra de cancelamento
- **Dependências:** Mesmos provedores de N02 e decisão de horário
- **Custos possíveis:** Mensagens+worker; não inventar tarifa Brasil
- **Segurança e privacidade:** Rever estado da reserva no envio; não lembrar cancelada; conteúdo mínimo
- **Implementação recomendada:** Não implementar agora. Preservar como possibilidade futura sob novo escopo. Job persistente com lock, idempotência e rechecagem em transação
- **Testes / aceite:** Reinício, horário local/DST, cancelamento antes do disparo, atraso e retry
- **Escopo de lançamento:** Fora do lançamento inicial por decisão do proprietário: somente WhatsApp manual, sem Cloud API, automação, webhooks, filas ou serviço pago.
- **Código:** Nenhum worker no código atual

## N04 — Aviso automático de cancelamento

**NÃO IMPLEMENTADA**

- **Existe:** Cancelamento atualiza banco/UI; não avisa cliente
- **Falta:** Canal, auditoria de entrega e conteúdo aprovados
- **Dependências:** Mesmo canal N02
- **Custos possíveis:** Mensagens conforme categoria/provedor
- **Segurança e privacidade:** Não substituir auditoria inicial; não entregar aviso antes de commit
- **Implementação recomendada:** Não implementar agora. Preservar como possibilidade futura sob novo escopo. Evento durável só na primeira transição; retry não cria aviso novo
- **Testes / aceite:** Idempotência, primeira auditoria, falha/retentativa e entrega real
- **Escopo de lançamento:** Fora do lançamento inicial por decisão do proprietário: somente WhatsApp manual, sem Cloud API, automação, webhooks, filas ou serviço pago.
- **Código:** app/services/admin_booking_service.ts

## N05 — Push/PWA e notificações do aparelho

**NÃO IMPLEMENTADA**

- **Existe:** Não há service worker, manifest de instalação ou inscrição push
- **Falta:** Permissão explícita, subscriptions/VAPID, SW, revisão da tela bloqueada
- **Dependências:** Decisão do proprietário e suporte dos navegadores
- **Custos possíveis:** Sem tarifa WhatsApp; hosting/worker e manutenção
- **Segurança e privacidade:** Permissão negada; PII na tela bloqueada; endpoint expirado
- **Implementação recomendada:** PR separada após central real; conteúdo genérico e opt-in; não prometer suporte universal
- **Testes / aceite:** Recusa/revogação, iOS/Android físicos, sessão revogada, subscription expirada
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/NotificationsButton.tsx

## A01 — Login e sessão administrativa

**FUNCIONAL**

- **Existe:** Sessão verificada por /me antes de dados; refresh válido preserva login
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** E1/E3/E4/T5; funcionais admin_auth
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/pages/AdminPage.tsx;src/hooks/useAdminSession.ts

## A02 — Autorização e revogação

**FUNCIONAL**

- **Existe:** Role verificada no backend; negado retira dados privados; CSRF não equivale a logout
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** E2/E3/T5/S3/U4; unitários/funcionais
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** app/middleware/admin_auth_middleware.ts;src/lib/api.ts

## A03 — Logout, perfil e navegação

**FUNCIONAL**

- **Existe:** Perfil exibe identidade autenticada; logout API e limpeza; menu abre/fecha/Escape
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** E1/E4/R3; Vitest AdminPage/BookingDashboard
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ProfileMenu.tsx;src/components/admin/AdminPanel.tsx

## A04 — Editar perfil/e-mail/senha/sessão

**NÃO IMPLEMENTADA**

- **Existe:** Perfil somente leitura; Segurança agora informa a limitação em vez de mostrar planos vagos
- **Falta:** Formulários reais/reautenticação/revogação/validação
- **Dependências:** Política de conta, recuperação, confirmação de e-mail e dispositivos
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção; entrega e-mail se adotada
- **Segurança e privacidade:** Troca de conta e sessão são alto risco; não aplicar silenciosamente
- **Implementação recomendada:** Plano conjunto backend/frontend: senha atual, hash, auditoria sem segredo, revogação, confirmação antes de alterar e-mail
- **Testes / aceite:** CSRF/role, senha errada, dupla submissão, sessão antiga inválida, concorrência
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ProfileMenu.tsx;src/components/admin/SettingsDashboard.tsx

## A05 — Recuperação de acesso

**NÃO IMPLEMENTADA**

- **Existe:** Não existe Esqueci a senha nem endpoint/token; seeder não reseta senha existente
- **Falta:** Procedimento técnico seguro inicial ou reset com token
- **Dependências:** Proprietário definir responsável de recuperação; e-mail se self-service
- **Custos possíveis:** Manual: operação; e-mail: plano/domínio
- **Segurança e privacidade:** Enumeração, tokens vazados, reuso, takeover; nunca enviar senha antiga
- **Implementação recomendada:** Antes de implementar apresentar desenho de token hash/TTL/uso único/resposta genérica/rate limit/revogação
- **Testes / aceite:** Token expirado/reuso, origem/link falso, e-mail não existente sem enumeração
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** database/seeders/admin_seeder.ts;inertia/pages/auth/login.tsx

## A06 — Configuração inicial e conclusão

**FUNCIONAL**

- **Existe:** Wizard real: serviços, semana, intervalos; conclusão persistida uma vez
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** W1 + funcionais admin_setup
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/SetupWizard.tsx;src/components/admin/SetupIntro.tsx;src/components/admin/SetupServicesStep.tsx;src/components/admin/SetupScheduleStep.tsx;src/components/admin/SetupBreaksStep.tsx;src/hooks/useSetupWeek.ts

## A07 — Navegação entre cinco seções

**FUNCIONAL**

- **Existe:** Início/Agenda/Serviços/Clientes/Config.; não são cinco URLs; foco e bloqueio durante escrita
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** R1/R3/U5; Vitest
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/AdminPanel.tsx

## A08 — Links diretos às subseções / histórico de navegação

**PARCIAL**

- **Existe:** /admin real; seção selecionada em memória; refresh volta ao início
- **Falta:** Não há deep links de agenda/clientes/serviços
- **Dependências:** Decisão de produto sobre rotas de subseções
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Navegação deve respeitar rascunhos/pendências e não pôr PII em URL
- **Implementação recomendada:** Não é botão quebrado; se requerido, PR de rotas com bloqueador suportado pelo router
- **Testes / aceite:** Back/forward, refresh, logout e rascunho preservado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/AdminPanel.tsx;src/hooks/useScheduleNavigationGuard.ts

## D01 — Início: data/filtros/contagens/lista e Ver agenda

**FUNCIONAL**

- **Existe:** Dados reais de todos os resultados do período; helper percorre todas as páginas; preview intencional de 4 linhas
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** E2E C/E5; Vitest BookingDashboard; getAllAdminBookings
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/HomeDashboard.tsx;src/lib/api.ts

## D02 — Receita do dia / comparação

**PARCIAL**

- **Existe:** Soma snapshots de atendimentos concluídos; comparação ao dia anterior; não é valor aleatório
- **Falta:** Não há pagamentos/conciliação; nomenclatura pode sugerir recebimento
- **Dependências:** Proprietário aprovar rótulo faturamento estimado/valor de atendimentos concluídos
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Não usar como contabilidade nem afirmar pagamento recebido
- **Implementação recomendada:** Rótulo explícito; não implementar pagamentos nesta fundação
- **Testes / aceite:** Snapshots preservados, somas seguras e zero anterior; validação do significado pelo proprietário
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/HomeDashboard.tsx;src/lib/adminBooking.ts

## D03 — Agenda diária e navegação de datas

**FUNCIONAL**

- **Existe:** Dia, faixa de dias/selector nativo, ordenação API; histórico e cancelados preservados
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** C/D/E5/booking-selection; helper percorre meta.lastPage
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/BookingDashboard.tsx;src/components/admin/DatePicker.tsx;src/components/DayStrip.tsx

## D04 — Consulta de intervalos no painel

**PARCIAL**

- **Existe:** Backend suporta período até 31 dias; tela atual é diária; sem truncamento em 100, pois helper busca todas páginas
- **Falta:** UI de período/paginação explícita só se requerida pelo produto
- **Dependências:** Decisão sobre necessidade de intervalo no painel
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Paginar leituras não garante snapshot único entre páginas sob novos commits
- **Implementação recomendada:** Manter diário funcional; se expandir, desenhar paginação consistente e filtros sem PII
- **Testes / aceite:** >100 incluindo cancelados, dados alterados entre páginas, intervalo inválido
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/useAdminBookings.ts;src/lib/api.ts

## D05 — Detalhes e auditoria de reserva

**FUNCIONAL**

- **Existe:** Nome/telefone admin, serviço/preço históricos, status e primeira auditoria
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** D/E5/S2; funcionais admin_bookings
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/BookingDetailsDialog.tsx;src/components/admin/BookingStateBadge.tsx

## D06 — Ligar para o cliente

**PARCIAL**

- **Existe:** Link tel usa telefone cadastrado; visível só após autenticação
- **Falta:** Chamada real/aplicativo/dispositivo não testados; país pode ser ambíguo
- **Dependências:** Aplicativo/dispositivo de telefonia
- **Custos possíveis:** Operadora conforme plano
- **Segurança e privacidade:** Conferir destinatário e país antes da chamada; não divulgar telefone publicamente
- **Implementação recomendada:** Padronização explícita futura; validar chamada em aparelho proprietário
- **Testes / aceite:** tel correto, nenhum dado antes de auth, teste físico sem chamada não autorizada
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/BookingDetailsDialog.tsx

## D07 — Concluir atendimento, desfazer, cancelar/no-show

**FUNCIONAL**

- **Existe:** Transições reais com lock, auditoria e histórico; ações acessíveis por menu/teclado e swipe
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** D/E5/E2/E6; snapshots/primeira auditoria
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/BookingRow.tsx;src/components/admin/CancelBookingDialog.tsx;src/hooks/useAdminBookings.ts

## D08 — Reconciliação de escrita administrativa incerta

**FUNCIONAL**

- **Existe:** Bloqueia nova escrita até releitura bem-sucedida; não tenta POST automaticamente
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** S4/T6; Vitest BookingDashboard/ScheduleDashboard
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/useAdminWrite.ts;src/hooks/useAdminBookings.ts

## S01 — Listar, buscar e criar serviços

**FUNCIONAL**

- **Existe:** Campos reais, centavos seguros, duração, descrição; filtro local
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** S1; backend testes admin_services e preço agregado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ServicesDashboard.tsx;src/components/admin/ServiceEditor.tsx;src/lib/adminService.ts;src/hooks/useAdminServices.ts

## S02 — Editar/ativar/desativar e snapshots

**FUNCIONAL**

- **Existe:** Updates reais; catálogo ativo; reservas antigas imutáveis; oferta antiga exige revisão
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** S2/O1/O2; funcionais admin_services
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ServiceEditor.tsx;app/controllers/admin_services_controller.ts

## S03 — Excluir serviço sem histórico

**FUNCIONAL**

- **Existe:** Confirmação explícita; backend recusa se referenciado; sem apagar reserva
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** S1; testes funcionais destroy
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/DeleteServiceDialog.tsx

## S04 — Escolher ícone de serviço

**FUNCIONAL**

- **Existe:** Conjunto SVG local selecionável; persistência real; não é upload de foto
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** S1/W1; Vitest
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ServiceIconPicker.tsx;src/components/ServiceIcon.tsx

## K01 — Clientes: listagem/busca/cadastro

**FUNCIONAL**

- **Existe:** Dados reais privados; nome/telefone normalizados sem divulgação pública
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** N1; CustomersDashboard.test; funcionais admin_customers
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomersDashboard.tsx;src/components/admin/CustomerForm.tsx;src/components/admin/CustomerIdentity.tsx

## K02 — Agendar um serviço para cliente pelo painel

**FUNCIONAL**

- **Existe:** Seleciona cliente/serviço ativo/dia/slot e cria via API administrativa; preço servidor
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** N1; funcionais admin booking creation
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomerBookingForm.tsx

## K03 — Agendamento administrativo multisseleção

**PARCIAL**

- **Existe:** Backend aceita múltiplos; formulário admin seleciona um serviço; público aceita múltiplos
- **Falta:** UI múltipla admin se necessária
- **Dependências:** Decisão do proprietário
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Mesmas regras de duração/preço/snapshots e conflito
- **Implementação recomendada:** Pequena PR para alinhar seletor admin sem mudar autoridade do servidor
- **Testes / aceite:** 2+serviços, alteração concorrente, serviço inativo e preço seguro
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomerBookingForm.tsx

## K04 — Editar/corrigir cliente e padronizar país

**PARCIAL**

- **Existe:** Cadastro/lista/agendamento existem; não há ação de edição; normalização remove só pontuação
- **Falta:** Edição segura e identidade E.164 explícita; local e +55 são chaves distintas
- **Dependências:** Decisão país padrão/captura; plano legado/duplicados sem fusão automática
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Quota por telefone não prova posse; aliases nacionais/internacionais podem contornar limite de duas
- **Implementação recomendada:** Plano de contrato+migração+UI coordenados antes de alterar normalização
- **Testes / aceite:** Formato local vs internacional, duplicados legados, nenhuma união errada/enumeração
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** app/services/phone.ts;tests/unit/public_booking_policy.spec.ts;src/components/admin/CustomerForm.tsx

## K05 — Escala de clientes e minimização

**PARCIAL**

- **Existe:** Listagem completa privada e busca local; contagem real
- **Falta:** Paginação/busca server-side para volume alto; retenção/eliminação formal
- **Dependências:** Responsável por privacidade/retensão
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Dados em memória de todos os clientes; sem armazenamento local, mas volume futuro aumenta exposição
- **Implementação recomendada:** Planejar paginação e política de retenção/acesso auditável; não exportar contatos
- **Testes / aceite:** Carga/escopo/roles, nomes longos, logs sem telefone
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/CustomersDashboard.tsx;app/controllers/customers_controller.ts

## H01 — Abrir editor de horários após setup

**FUNCIONAL**

- **Existe:** Configurações → Horário de funcionamento é navegação real
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** T1/R2/R3; ScheduleDashboard.test
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/SettingsDashboard.tsx;src/components/admin/ScheduleDashboard.tsx

## H02 — Semana: dias, abertura/fechamento, intervalos e bloqueios

**FUNCIONAL**

- **Existe:** Edição real, sliders/mais/menos, validação e confirmação; sem abrir o que é fechado
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** T1/T3; funcionais booking settings
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ScheduleForms.tsx;src/components/admin/TimeRangeSlider.tsx;src/hooks/useAdminSchedule.ts

## H03 — Exceções por data / horas e liberações

**FUNCIONAL**

- **Existe:** Datas reais, bloco inteiro hora; liberação não ignora semana/almoço/reservas; motivo privado
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** T2/T3/T5/U1/U3; funcionais calendar_exceptions
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/ScheduleForms.tsx;src/hooks/useAdminSchedule.ts

## H04 — ETag/If-Match e proteção de reservas

**FUNCIONAL**

- **Existe:** Conflito não sobrescreve; transação impede invalidar reserva confirmada
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** T3/T4/T6; funcionais e unitários
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/lib/adminSchedule.ts;src/hooks/useAdminSchedule.ts;src/components/admin/ScheduleConfirmDialog.tsx

## H05 — Rascunhos, consulta contextual e saída

**FUNCIONAL**

- **Existe:** Confirmar descarte; GET não desmonta semana; erros/foco locais; logout/brand/back protegidos
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** R3/U1/U3/U4; Vitest
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/useScheduleNavigationGuard.ts;src/hooks/useAdminFocusVisibility.ts

## H06 — Dependência de navegação do router

**PARCIAL**

- **Existe:** Guard usa history.state.idx; regressões atuais passam
- **Falta:** API interna pode mudar em upgrade
- **Dependências:** Versão React Router controlada
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Upgrade sem testes pode perder rascunhos ou travar back/forward
- **Implementação recomendada:** Não refatorar aqui; planejar blocker suportado quando migrar router
- **Testes / aceite:** R3, popstate, versão nova, múltiplas abas e beforeunload
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/hooks/useScheduleNavigationGuard.ts

## G01 — Sobre e informação de segurança verdadeira

**FUNCIONAL**

- **Existe:** Remove pipipopopo/v1.0.0; versão via configuração; informa limites de conta e políticas ausentes
- **Falta:** Sem lacuna demonstrada no escopo descrito
- **Dependências:** Nenhuma contratação
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Preservar autenticação/CSRF, privacidade e testes existentes
- **Implementação recomendada:** Manter; validar em homologação real antes de liberar
- **Testes / aceite:** SettingsDashboard.test; F2
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/SettingsDashboard.tsx

## G02 — Termos/privacidade e identificação comercial

**BLOQUEADA POR CONFIGURAÇÃO EXTERNA**

- **Existe:** Links HTTPS configuráveis; ausência explícita, sem texto legal inventado
- **Falta:** Responsável, finalidades/base, retenção, fornecedores, direitos e canais reais; texto aprovado
- **Dependências:** Dados e aprovação proprietário; revisão jurídica quando necessária
- **Custos possíveis:** Redação/revisão e eventual domínio
- **Segurança e privacidade:** LGPD/dados pessoais; não criar política falsa ou capturar consentimento genérico desnecessário
- **Implementação recomendada:** Preparar conteúdo aderente à operação real; publicar URLs oficiais e testar acessibilidade
- **Testes / aceite:** Links válidos/ausentes/inseguros, leitura mobile, canal efetivamente atendido
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/components/admin/SettingsDashboard.tsx;src/components/booking/PublicContactLinks.tsx

## G03 — Release e configuração pública por ambiente

**PARCIAL**

- **Existe:** Env VITE explícito; sem segredos; check:public-contact recusa ausente/inseguro; rebuild necessário
- **Falta:** CI ainda não integrado/publicado; configurar release e validar destinos reais
- **Dependências:** Pipeline/owner dados reais
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Env VITE é público; não incluir API keys/tokens; gate sintático não comprova entrega
- **Implementação recomendada:** Executar gate antes do build de release e checklist humano; manter secrets só servidor
- **Testes / aceite:** 3 probes missing/valid/unsafe; unitários e revisão bundle
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/lib/contactConfig.ts;scripts/check-public-contact.mjs;.env.example

## M01 — Responsividade e teclado

**PARCIAL**

- **Existe:** Matriz real em 320/360/390/768/1440 e fonte 100/200; foco/reduced-motion/modal
- **Falta:** Dispositivos físicos, outros motores, leitor de tela e Web Vitals em rede/dispositivo lento não ensaiados
- **Dependências:** Aparelhos/tempo para teste assistivo
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Evitar foco oculto, perda de estado, sobreposição ou actions só swipe
- **Implementação recomendada:** Concluir homologação assistiva e handoff de aplicativos em aparelhos reais
- **Testes / aceite:** R1/R2/U2/U5/U6 e nova matriz dos diálogos F1–F3; TalkBack/VoiceOver pendentes
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** src/index.css;src/hooks/useAdminFocusVisibility.ts;src/hooks/useModalDialog.ts

## M02 — Aplicativo instalável / modo offline

**NÃO IMPLEMENTADA**

- **Existe:** Site responsivo online; sem manifest/SW/cache offline
- **Falta:** Só se aplicativo instalável for produto aprovado
- **Dependências:** Decisão; PWA não necessária para agendar na web
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Nunca cachear reservas/PII ou simular confirmação offline
- **Implementação recomendada:** Não anunciar suporte até implementar e validar; instalação separada de push
- **Testes / aceite:** Offline antes/durante POST, atualização SW, cache sem dados pessoais
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** Nenhum service worker/manifest no código atual

## L01 — Home e dashboard legados do backend

**SIMULADA**

- **Existe:** Inertia / mostra starter inglês; /dashboard protegido mostra empty template; não são SPA de produto
- **Falta:** Não publicar superfície de demonstração técnica como aplicação real
- **Dependências:** Configuração proxy com SPA no / e somente /api no backend
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Exposição de superfície extra e confusão operacional; sem clientes reais nesses templates
- **Implementação recomendada:** Manter backend acessível só loopback/rede privada; planejar limpeza de rotas após impacto; não remover aqui
- **Testes / aceite:** Proxy bloqueia raiz backend externa; SPA /admin e API funcionam; 404 sem stack
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** inertia/pages/home.tsx;inertia/pages/dashboard.tsx;inertia/layouts/marketing.tsx;inertia/layouts/app.tsx

## L02 — Login/logout legados Inertia e tema

**PARCIAL**

- **Existe:** Rotas autenticadas reais, sem signup público; tema em cookie app_theme; links técnicos Adonis
- **Falta:** Não houve browser E2E dessas telas nesta rodada; não são produto aprovado
- **Dependências:** Decisão descontinuar/ocultar via borda sem quebrar rotas atuais
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Login adicional exige manter auth/CSRF/rate limit; cookie de tema não é cadastro de cliente
- **Implementação recomendada:** Reter API única para SPA; não anunciar duas áreas administrativas; auditoria separada se expor
- **Testes / aceite:** Testes backend segurança, browser legado e headers se escolhido
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** inertia/pages/auth/login.tsx;inertia/components/theme_toggle.tsx;inertia/layouts/auth.tsx

## L03 — Signup e settings legados sem rota

**NÃO IMPLEMENTADA**

- **Existe:** Signup informa indisponível; layout settings tem lista vazia; não são alcançáveis por rota registrada
- **Falta:** Não são funcionalidades visíveis no fluxo SPA; nenhum cadastro de conta de cliente deve ser criado
- **Dependências:** Nenhuma conta de cliente necessária
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Não expor cadastro público/conta admin para preencher lacuna visual
- **Implementação recomendada:** Não implementar; classificar como código legado não alcançável; limpar em PR própria se aprovado
- **Testes / aceite:** Requisições signup não criam usuários; rota desconhecida controlada
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** inertia/pages/auth/signup.tsx;inertia/layouts/settings.tsx

## L04 — Assets de referência e mocks

**SIMULADA**

- **Existe:** public/ideia-desktop.png é imagem estática de referência com nomes/métricas; sem import na aplicação; Vite/React SVG também sobraram
- **Falta:** Asset de mock é diretamente servível embora não seja UI; não confundir com reservas reais
- **Dependências:** Nenhuma
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Pode parecer evidência real/dado de cliente; não inventar métricas
- **Implementação recomendada:** Excluir referências não usadas do artefato de release em PR pequena; não remover funcionalidade aprovada
- **Testes / aceite:** rg sem referências; build sem imagem; confirmar origem sintética antes de reter
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** public/ideia-desktop.png;src/assets/react.svg;src/assets/vite.svg

## O01 — Persistência, reinício, health e backup

**PARCIAL**

- **Existe:** Etapa anterior tem alterações locais isoladas de produção e ensaio HTTPS/restart/restore; NÃO estão nesta branch/main
- **Falta:** Revisar/integrar prep; provedor/volume/offsite/restore agendado/domínio
- **Dependências:** Hospedagem persistente, domínio e responsável operacional
- **Custos possíveis:** VPS referência US$12/mês+backup/domínio; cotar antes contratar
- **Segurança e privacidade:** SQLite em disco efêmero perde dados; vários processos enfraquecem limiter em memória
- **Implementação recomendada:** Um processo Node24, SQLite fora de releases, Nginx mesma origem, backup consistente criptografado offsite
- **Testes / aceite:** Relatório prontidão anterior: 10 grupos; repetir no provedor com dados sintéticos
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** /home/sid/.local/share/lourenco-production-readiness/backend/docs/production-launch-plan.md

## O02 — Dependências e abuso residual

**PARCIAL**

- **Existe:** Testes segurança passam; npm audit backend 1 crítico/1 baixo, frontend 1 crítico/4 moderados na inspeção anterior; limiter em memória
- **Falta:** Triagem/patch compatível e orçamento de abuso; posse de telefone não provada
- **Dependências:** Decisão patch/dependências e proteção de abuso
- **Custos possíveis:** Sem taxa adicional de provedor; desenvolvimento e manutenção
- **Segurança e privacidade:** Avisos condicionais não descartados; reinício zera contadores; múltiplos workers não compartilham orçamento
- **Implementação recomendada:** PR separada de dependências + validação; um processo e borda; avaliar verificação se abuso observado
- **Testes / aceite:** npm audit atual; abuso distribuído/capacidade/restart; não reduzir proteções
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** app/services/rate_limiter.ts;package-lock.json

## O03 — CI, lançamento, observabilidade e manutenção

**PARCIAL**

- **Existe:** CI/infra/runbooks preparados em worktrees anteriores; não publicados nem executados no GitHub
- **Falta:** Revisão, owners, alertas, primeiro admin seguro, operação e homologação final
- **Dependências:** Proprietário+responsável técnico+serviços reais
- **Custos possíveis:** Infra/monitoramento conforme plano; nada contratado
- **Segurança e privacidade:** Sem logs de PII, sem secrets VITE; restore/rollback não desfazer dados novos cegamente
- **Implementação recomendada:** Revisar PRs pequenas; gate funcional sem recurso visível quebrado; checklist técnico anterior continua obrigatório
- **Testes / aceite:** CI real + revisão manual + restore total + contato/avalição/notificação entregues conforme produto aprovado
- **Escopo de lançamento:** Ver critérios de aceite e decisões do plano de lançamento.
- **Código:** /home/sid/.local/share/lourenco-production-readiness/reports/RELATORIO_PRONTIDAO.md

