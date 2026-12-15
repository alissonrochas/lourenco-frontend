# Plano de fechamento funcional — decisões antes da implementação

15/12/2026. Este documento prepara os contratos e testes; não cria migrations, endpoints, fornecedores ou conteúdo comercial sem decisão do proprietário. WhatsApp continua exclusivamente manual, inclusive no painel para falar com cliente. Cloud API, envio automático, webhooks e filas de mensagens estão excluídos.

## Central administrativa proposta

Opções enviadas ao proprietário: novas reservas e cancelamentos, ou somente novas reservas, com lido/não lido por administrador. Aguardando resposta; não presumir aprovação de um novo modelo de dados.

Proposta: evento durável associado à reserva, criado na mesma transação da alteração real, mais leitura por usuário. Payload mínimo: identificador, tipo, bookingId e instante; sem duplicar telefone/nome no evento ou logs. Índice único impede emitir novamente o primeiro cancelamento numa resposta idempotente. A leitura usa sessão/role atual e dados autorizados; não expor publicamente. Não preencher a central com eventos fictícios ou gerar retroativamente alertas sobre todas as reservas antigas sem regra aprovada.

Contrato a revisar: GET /api/admin/notifications com cursor e limite máximo, total não lido; POST /api/admin/notifications/:id/read idempotente, usuário derivado da sessão, CSRF e no-store. Atualização inicial/ação explícita; eventual consulta periódica somente com aba visível e orçamento definido. Não adicionar push/PWA por inferência. Nenhuma API precisa de preço/cliente completo para marcar leitura.

Testes: criação real/rollback sem evento, cancelamento repetido sem duplicar, leitura isolada entre dois admins, role revogada, CSRF, cursor/ordem, reinício, nenhuma PII em cache/log/endpoint público, rede perdida sem duplicar. Vitest e navegador devem comprovar evento real da API e atualização do sino. PRs: dados/serviço transacional → API protegida → painel e E2E.

## Avaliações verificáveis

Escolha pendente: link oficial Google; Places com notas reais/billing/atribuição; avaliações próprias após atendimento com moderação. O link não implementa uma média: não substituir `–` por um número inventado nem chamar nota Google de média exclusiva dos clientes internos.

Google exige perfil/link oficial fornecido; caso seja escolhida API, chaves restritas no servidor, field mask, quota, atribuição/cache conforme fornecedor e orçamento aprovado. Avaliação própria exige convite opaco de uso único após atendimento concluído, regras de publicação/moderação e privacidade; não publicar telefone/nome automaticamente. Não raspar páginas nem gerar uma avaliação falsa para provar funcionamento.

Testes: origem/atribuição, zero dados/falha externa, média correta e fonte explícita; token expirado/reutilizado e rate limit se própria; prova externa com perfil real e revisão voluntária do proprietário. Contrato e migration somente após escolha.

## Recuperação administrativa

Opções pendentes: recuperação técnica sem provedor, indicando responsável; ou e-mail com domínio/caixa/provedor. Nenhum cadastro/login de cliente será criado.

Procedimento técnico proposto: comando offline disponível apenas ao operador do servidor, conta administrativa existente, senha nova obtida por entrada protegida e nunca argv/log; hash pelo mecanismo atual e operação transacional. Identidade de quem solicita é verificada pelo responsável, não por um endpoint público. Seeder existente não deve ser tratado como reset.

A revogação precisa ser comprovada: o store de sessão atual não deve ser presumido consultável por userId. Avaliar estrutura real antes de codificar. Para database store, revogação global explícita das sessões pode ser opção simples, mas desconecta todos os usuários e precisa aprovação; para cookie store, apagamento da tabela não revoga cookies. Outra opção é versão de autenticação por usuário, com mudança de model/session/middleware e avaliação conjunta de login API e legado. Não prometer logout de sessões antigas sem prova.

E-mail alternativo: token aleatório, hash, TTL, uso único, resposta genérica, rate limit, origem fixa de link, nenhum segredo em URL de log/referrer e revogação real; é mudança de autenticação que exige desenho/validação antes da execução. Testar sessão anterior, concorrência/reuso, senha inválida, inexistente/role não admin, falha transacional e recuperação em SQLite descartável. Nunca alterar conta/banco real neste preparo.

## Comercial e privacidade

Endereço informado e confirmado: Rua Quatro Vintens, 320, Serra Dos Cristais, Diamantina MG, 39100-000, Brasil. Número informado preservado sem adicionar dígitos. Conta WhatsApp/destinatário e pin requerem teste do proprietário. Faltam identificação pública empresarial aplicável, responsável/canal de solicitações de dados, links oficiais e conteúdo de privacidade/termos aprovado conforme operação/fornecedores/retensão. Não solicitar CPF, senhas ou documentos pessoais na conversa e não inventar texto legal para preencher tela.

Reutilizar os links/configuração existentes. Preparar conteúdo aderente às finalidades e procedimentos reais; definir acesso, retenção, correção e atendimento de pedidos com o responsável. Não adicionar checkbox genérico ou publicar dados de clientes como solução automática. Testar links, teclado/mobile, destinatários, ausência/configuração inválida e atendimento real do canal.

## Demais itens e critérios

Sino, fonte de avaliações e recuperação continuam pendentes; horários, serviços, clientes e reservas não serão retirados para simplificar. Reavaliar rótulo “Receita do dia” (valor de concluídos não comprova pagamento), país/legado e quota por telefone, edição de cliente/seleção múltipla administrativa se aprovadas, assets de referência servíveis e rotas Inertia starter. Não presumir que menus desenhados numa imagem são funcionalidades já aprovadas.

Todo item implementado precisa integração transacional quando aplicável, erros controlados e navegador real com dados sintéticos. Informação clara não transforma uma função inexistente em completa. Homologação final inclui dispositivos físicos, domínio/HTTPS, backup externo/restauração, monitoramento e decisões de abuso residual.
