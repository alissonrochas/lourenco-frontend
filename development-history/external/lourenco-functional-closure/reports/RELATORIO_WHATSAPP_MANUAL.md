# WhatsApp manual — adendo da auditoria de produção

15/12/2026. Implementação local na branch frontend `feat/functional-contact-foundation`; backend `audit/full-functional-inventory` sem alterações. Bases e worktrees permanecem as mesmas da auditoria anterior.

## Escopo aprovado e comportamento

- Somente `wa.me`: sem Cloud API, API de envio, webhook, fila de mensagens, serviço pago ou confirmação automática. Saudação/ausência do aplicativo Business é configuração externa do proprietário.
- Contato público em todas as etapas/erros e após confirmação: mesmo número oficial configurável e helper. Número informado preservado: +55 38 9983-9463; não foi acrescentado 9. Endereço expressamente confirmado pelo proprietário; pin e conta ainda exigem conferência real.
- Mensagem pública opcional via VITE_BARBERSHOP_WHATSAPP_MESSAGE, codificada uma vez com encodeURIComponent; vazia omite text; inválida não quebra o contato e é recusada pelo gate. Nenhum dado da reserva/cliente é interpolado. Não foi escolhida uma saudação em nome do proprietário.
- Sem número válido: informação clara e nenhum link fictício; cartões sem ação não têm cursor/efeito de clique. Nenhuma mensagem de envio/entrega bem-sucedida é inventada.
- Botão administrativo do cliente mantido conforme resposta do proprietário: campo reaproveita telefone cadastrado, com conferência do país ausente; não altera banco nem presume +55. Destino é o cliente, distintamente dos links públicos para a barbearia.

## Validações reais deste adendo

| Verificação | Resultado |
| --- | --- |
| Vitest frontend | 411/411, 24 arquivos, dois workers |
| Typecheck/lint/build frontend | Aprovados; dois avisos Fast Refresh preexistentes |
| E2E relevantes desktop/mobile | 8/8, sem retries/skips; API/banco sintéticos reais; contato externo interceptado |
| Saudação em bundle real | Texto sintético com acentos, &, ?, + e emoji; parâmetro round-trip exato; dez combinações de largura/fonte |
| Bundle sem saudação | Dez combinações; mesmo número oficial; nenhum parâmetro text |
| Preservação | E2E preservation=true; lockfile sem mudanças; backend limpo; 24 hashes da preparação operacional anterior mantidos |

Testes usam Chrome com viewports simulados (320,360,390,768,1440 e fontes 100/200). Não são aparelhos físicos nem entrega real de mensagem. Browser do bundle bloqueia qualquer requisição externa e simula API 503 apenas para validar o link/layout; os E2E de contato/admin usam API/Lucid/SQLite isolados. Nenhum WhatsApp real, mensagem a cliente, serviço contratado ou ligação foi realizado. Depois do ensaio de mensagem sintética, o bundle foi refeito sem saudação, preservando o .env.local existente deste worktree.

Backend não foi modificado nem suas suítes repetidas sem necessidade: 151 unitários/244 funcionais e 50+50 E2E completos da auditoria anterior continuam como evidências históricas delimitadas. Neste adendo foram executadas as regressões relevantes acima, não a suíte inteira de navegador novamente.

Logs: whatsapp-tests.log, whatsapp-typecheck.log, whatsapp-lint.log, whatsapp-build.log, whatsapp-e2e-final.log. Capturas/HTML: whatsapp-final/. Bundle configurado com saudação: whatsapp-greeting-browser/; sem saudação: configured-public/. Os scripts de teste e env ficam fora dos arquivos candidatos ou ignorados; não há segredos reais.

## Auditoria e próximos passos

A automação excluída NÃO é bloqueador do canal manual. Formulário com provedor não será exigido nem simulado neste lançamento escolhido. Separar disso a central de notificações ainda fictícia, fonte de avaliações, recuperação administrativa, privacidade, avisos de dependências, persistência/backup/restore, domínio/HTTPS e monitoramento. Push/PWA é decisão separada, não automaticamente aprovada/excluída pela mudança de WhatsApp.

Plano essencial revisado: [escopo de lançamento](../frontend/docs/launch-essential-scope.md). Contrato/configuração: [contato manual](../frontend/docs/whatsapp-contact.md). Inventário completo e PRs: [auditoria funcional](../frontend/docs/full-functional-inventory.md).

**Ainda não liberado para clientes reais.** A conta WhatsApp deve ser aberta/testada pelo proprietário em desktop/celular, confirmando destinatário e recebimento da mensagem enviada por ele. O site não consegue garantir que o aparelho possui WhatsApp ou que a mensagem chegou, e não o afirma.

Sem novos commits, pushes, PRs, merge, deploy, migrations ou mudanças em bancos. Mains, pastas principais, worktrees anteriores e demonstrações preservados. Manifesto atualizado em candidate-manifest.json; anterior guardado em pre-whatsapp-scope-manifest.json. Alterações acumuladas permanecem locais para revisão.
