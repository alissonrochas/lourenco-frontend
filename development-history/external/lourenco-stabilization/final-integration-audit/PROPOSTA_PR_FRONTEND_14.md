# Proposta local de descrição — frontend PR #14

Não publicada. Referência auditada: `aceb54c8d37c4b14f5ef7587a460db1264aa8cdc`.

Novo painel e fluxo público de agendamento, preservando a direção visual aprovada. Requer a PR #22 do backend e entrega coordenada; não usar com o contrato antigo.

## Experiência pública

- Seleção de 1–10 serviços, calendário local America/Sao_Paulo e horários que comportam todo o atendimento, em blocos de 30 minutos.
- Telefone e nome preenchidos pelo próprio cliente; removida a busca/autopreenchimento do nome pelo telefone. Autocomplete nativo do próprio navegador permanece permitido.
- Revisão congela os termos da oferta e envia `reviewedServices`. Mudança de nome, preço, duração ou disponibilidade do serviço exige nova seleção/revisão/confirmacão explícita, preservando nome e telefone.
- `409 BOOKING_OFFER_CHANGED` difere de conflito de horário. Consulta prévia não substitui a validação transacional do backend.
- Resultado incerto após envio bloqueia outro POST e orienta contato; não há reenvio automático.
- Política de 30 dias e duas reservas futuras por telefone, cookies, CSRF, 409/422/429/503 e tratamento de Retry-After preservados.

## Administração

- Verificação de sessão antes de exibir dados; logout/negação desmontam os dados privados.
- Configuração inicial guiada; Início, Agenda, Serviços e Clientes funcionais.
- Agenda diária, detalhes, conclusão/reabertura e cancelamento com confirmação e auditoria preservada. Histórico permanece acessível.
- Cadastro administrativo de clientes e agendamento para cliente registrado; ícones e exclusão de serviço somente quando autorizada pelo backend.
- Configurações e notificações continuam marcadas como Em desenvolvimento. O editor semanal/exceções não tem entrada na navegação de produção.

## Validação local — auditoria de 07/12/2026

- 375 testes Vitest em 21 arquivos aprovados.
- Typecheck e build aprovados. Lint aprovado com dois avisos Fast Refresh existentes.
- 37 E2E desktop + 37 em viewport mobile aprovados, zero retries, com servidores e SQLite descartáveis. T1–T6 foram reativados por fixture somente de teste, autenticada; não representam um editor liberado na navegação de produção.
- **Pendência bloqueadora encontrada na auditoria:** teste visual adicional falha a 200% em 12 das 50 combinações seção/largura/tamanho de fonte. Navegação sobreposta e overflow em 320–390 px. Corrigir e revisar antes do merge coordenado.
- O diff completo contém um espaço final em docs/admin-service-management.md:44; não afeta execução.
- GitHub não possui checks/statuses para este SHA; resultados acima são locais.

## Limitações

WhatsApp e Maps ainda precisam dos dados reais em src/lib/contact.ts. A receita exibida deriva de snapshots de atendimentos marcados como concluídos e não representa conciliação de pagamentos. Sem reagendamento, cancelamento pelo cliente, autenticação de clientes ou recuperação pública do resultado de confirmação. Validação em Chrome/Linux; viewport mobile não substitui teste em aparelho real/Safari.

Não fazer merge ou deploy até concluir a revisão conjunta e resolver o bloqueador visual.
