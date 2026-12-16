# Escopo essencial de lançamento após decisão de WhatsApp

15/12/2026. Este registro substitui a ideia de que Cloud API ou mensagens automáticas seriam pré-requisito para lançar. Nenhuma integração paga de WhatsApp será criada.

| Item | Situação e próxima ação |
| --- | --- |
| Agendamento público, múltiplos serviços, disponibilidade e revisão de preço | Implementados; regressões completas registradas na auditoria. Não alterar contratos ou permitir confirmação de oferta antiga |
| Contato público manual | Implementado com `wa.me`, número configurável e saudação opcional. Número informado preservado; proprietário deve conferir destinatário e recebimento manual em computador/celular |
| Contato manual do barbeiro com cliente | Mantido por decisão do proprietário. Número cadastrado reaproveitado sem alterar dados; conferir país antes do link quando não estiver explícito |
| Cloud API, disparos automáticos, webhooks e filas de mensagens | Fora do escopo; não implementar, contratar nem exigir para liberar o canal manual. Saudação/ausência do aplicativo Business fica fora do sistema |
| Formulário com provedor de envio | Não necessário para o contato WhatsApp escolhido; não simular envio nem criar endpoint sem necessidade. Voltar ao tema somente com novo escopo |
| Notificações internas do painel | Sino atual só mostra planos: pendência real distinta de WhatsApp. Decidir conteúdo e implementar central real ou aprovar alteração do produto antes de lançamento; não declarar concluído por abrir modal |
| Push/PWA | Decisão de produto separada; não foi automaticamente aprovada nem excluída pela escolha de WhatsApp manual |
| Avaliações e “média” | Sem fonte real; não inventar notas. Obter perfil/link oficial; decidir se apenas link é suficiente ou se haverá integração real para notas |
| Recuperação administrativa e Segurança | Informação real foi corrigida. Definir responsável/procedimento de recuperação antes de clientes reais. Self-service exige escopo próprio; não inventar conta ou provedor |
| Privacidade e informações comerciais | Endereço confirmado; pin, conta WhatsApp e documentos/canais reais ainda devem ser validados pelo proprietário. E-mail não é obrigatório para abrir WhatsApp |
| Dependências | Avisos críticos/menores documentados e não descartados. Patch compatível em PR separada com lockfile revisado; nenhuma atualização automática nesta alteração |
| Abuso | Rate limit e quotas existentes preservados. Número público recebe contato fora da API; spam/identidade de telefone não são resolvidos por um link. Decisão de risco residual continua necessária |
| Infraestrutura real | Escolher hosting persistente, domínio/HTTPS, backup externo e manutenção; revisar preparação operacional existente. Repetir homologação/restore no provedor após autorização, sem deploy nesta etapa |

Ordem concreta: (1) revisar patch de contato e dados reais; (2) fechar notificações/avaliações/recuperação e privacidade conforme decisões; (3) triagem de dependências e patches operacionais em PRs pequenas; (4) homologação real com dados sintéticos, dispositivos e backup/restore; (5) autorização de lançamento controlado. Não usar ausência de integrações explicitamente excluídas como bloqueador artificial. Não retirar funcionalidades aprovadas sem decisão de produto.

Detalhamento, responsáveis, riscos, custos e testes: [inventário completo](full-functional-inventory.md) e [contato manual](whatsapp-contact.md). **Ainda não liberado para clientes reais.** Sem merge, deploy ou mudanças de bancos nesta execução.
