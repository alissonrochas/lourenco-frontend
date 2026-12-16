# WhatsApp — contato manual no lançamento

Decisão do proprietário, 15/12/2026: somente links `wa.me`. Não implementar Cloud API, disparos automáticos, webhooks, filas de mensagens nem serviços pagos. Mensagens de saudação/ausência do WhatsApp Business são administradas pelo proprietário fora do site.

## Pontos de contato

| Controle | Destino e comportamento |
| --- | --- |
| “Entre em contato pelo WhatsApp” durante seleção/data/revisão/erros | Número oficial configurado; aparece independentemente da confirmação da reserva |
| “Fale comigo” na confirmação | Mesmo número e saudação pública; não envia confirmação automática |
| Contato no rodapé da confirmação | Mesmo helper e configuração, sem destino duplicado divergente |
| WhatsApp na lista administrativa de clientes | Conversa manual com o cliente selecionado, conforme decisão do proprietário. Reaproveita o telefone cadastrado no campo; exige código internacional explícito antes de gerar o link. Não redirecionar esse controle à barbearia |

Não há chamada de API para enviar mensagens. Abrir WhatsApp Web/aplicativo não comprova conta existente, envio ou entrega. O usuário revisa a conversa e envia. Nenhum nome, telefone de cliente, reserva ou serviço é interpolado na saudação pública.

## Configuração pública

- `VITE_BARBERSHOP_WHATSAPP`: `+` e número completo com país. O informado foi preservado como `+55 38 9983-9463`, sem acrescentar dígitos. A conta/destinatário ainda precisam de teste manual.
- `VITE_BARBERSHOP_WHATSAPP_MESSAGE`: opcional; texto público genérico, no máximo 500 unidades de texto JavaScript; controles e Unicode inválido recusados pelo gate. Vazio não gera `text`. Não inserir dados pessoais/segredos.
- `npm run check:public-contact`: valida sintaxe da configuração, não comprova conta ou entrega. Texto opcional inválido mantém o contato sem saudação, para não quebrar um número válido.
- Sem número válido: o site exibe “WhatsApp da barbearia não configurado.” e não oferece link fictício. Na confirmação, o cartão indisponível é informativo.

Env é embutido pelo Vite; mudar configuração exige rebuild. O `.env.local` deste worktree é novo, ignorado, e contém somente os dados públicos fornecidos. Não foram alterados ambientes antigos. A mensagem opcional foi testada com texto sintético; não foi escolhida uma saudação em nome do proprietário.

`whatsappHref` centraliza validação e monta `https://wa.me/<dígitos>?text=<encodeURIComponent>`. Domínio fixo, país não presumido, caracteres como `&`, `?`, `+` e acentos não criam parâmetros adicionais. Abas externas usam `noopener noreferrer`. Não há armazenamento de contatos/tokens no navegador nem pedidos automáticos a serviços externos.

O telefone legado de cliente não preserva necessariamente o país. Exibi-lo e permitir conferência evita redigitação sem adivinhar `+55`; a edição desse campo é temporária e não modifica cadastro. Se o proprietário quiser normalização persistente, ela exige projeto separado para evitar fusão incorreta de clientes e alteração de quota.

## Testes e aceite

Vitest cobre número ausente/inválido, formato internacional, saudação vazia/codificada/Unicode inválido/tamanho, consulta literal do parâmetro, ausência de sucesso falso, dados do cliente preservados e foco do diálogo. E2E F1–F3 usam API e SQLite descartáveis: cliente real sintético, conferência do país, link/aba interceptada sem envio, estados ausentes, teclado, reflow e contraste em desktop/mobile.

Um ensaio separado compila saudação sintética e verifica o bundle em dez combinações de largura/fonte, bloqueando qualquer requisição externa. É validação de integração do link, não entrega real de WhatsApp.

Antes da produção, o proprietário deve abrir os links em computador e telefone, conferir o destinatário, revisar a saudação opcional e confirmar recebimento de uma mensagem enviada manualmente por ele. A aplicação não detecta se o aparelho possui WhatsApp ou se uma mensagem foi entregue, e não exibe tal sucesso.

## Efeito sobre a auditoria de produção

Formulário com provedor, automações WhatsApp, webhooks, filas e integrações pagas são propostas históricas fora do lançamento; sua ausência não bloqueia este canal manual aprovado. O sino administrativo/central interna é outro recurso e permanece pendente; não se confunde com WhatsApp Business.

Permanecem os demais gates da auditoria: privacidade/termos e canais atendidos, fonte real de avaliações, recuperação administrativa, triagem de dependências, persistência/backup externo/restore, domínio/HTTPS/proxy e monitoramento. [Inventário e sequência de PRs](full-functional-inventory.md). Nenhum merge, deploy ou contato com clientes autorizado nesta etapa.
