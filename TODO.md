# To do

## Tela Clientes (admin)

### Integração com WhatsApp

- [ ] Adicionar o ícone do WhatsApp ao lado do calendário.
- [ ] Ao clicar, abrir diretamente a conversa com o cliente.
- [ ] Utilizar `https://wa.me/55{telefone}`, removendo caracteres especiais do número.

### Perfil do cliente

- [ ] Remover temporariamente o ícone de seta.
- [ ] Não implementar a página de perfil individual nesta versão.
- [ ] Reservar essa funcionalidade para uma implementação futura.

## Notificações (admin)

- [ ] Verificar a possibilidade de adicionar PWA.
- [ ] Adicionar uma verificação automática de novos atendimentos, com notificação no celular pelo PWA.
- [ ] Adicionar nas configurações quais atendimentos devem ser notificados. Ex.: "Somente novos atendimentos nas próximas 2 horas", "Somente novos atendimentos para hoje".

## Configurações (admin)

### Horário de funcionamento

- [ ] Configurar as outras semanas, de forma semelhante ao primeiro acesso, com horários de atendimento e intervalos personalizados para um ou vários dias.
- [ ] Nos dias não configurados, seguir a última configuração feita para o mesmo dia da semana.

### Segurança

- [ ] Permitir a alteração de e-mail, senha e duração da sessão.

### Sobre

- [ ] Mostrar a versão do app, os termos e a privacidade.

## Versão desktop

- [ ] Otimizar a versão desktop (imagem de referência: `public/ideia-desktop.png`).

## Splash screen

- [ ] Criar splash screen com loading animado.

## Agendamento (cliente)

- [ ] Permitir o cancelamento de horário pelo cliente.
- [ ] Deixar a última tela, de agendamento realizado com sucesso, bonita.
- [ ] Configurar o WhatsApp do botão "Fale comigo" na tela final (`src/lib/contact.ts`).
- [ ] Configurar o link do Maps do botão "Estamos aqui" na tela final (`src/lib/contact.ts`).
