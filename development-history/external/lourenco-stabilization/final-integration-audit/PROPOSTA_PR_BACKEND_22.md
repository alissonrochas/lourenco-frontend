# Proposta local de descrição — backend PR #22

Não publicada. Referência auditada: `70bdfe5cd23a3fe816bdb0516f4017787bd85ea2`.

Implementa o novo painel administrativo e reservas públicas com 1–10 serviços. Depende da PR #14 do frontend; os contratos mudaram e exigem integração coordenada. Merge não autoriza deploy.

## Comportamento

- Primeiro acesso administrativo com configuração de serviços, dias e intervalos.
- Expediente e pausas em grade de 10 minutos; reservas ocupam a soma das durações arredondada para blocos de 30 minutos. Bloqueios manuais continuam de 60 minutos.
- Administração de clientes e reservas, conclusão/reabertura e cancelamento de pendentes, inclusive após o início. Concluídas preservam a ocupação.
- Ícones e exclusão de serviços somente sem qualquer reserva histórica.
- Reservas antigas preservam snapshots; relacionamento `booking_services` mantém cada serviço da seleção múltipla.
- O telefone não revela nomes: o endpoint público de compatibilidade responde sempre `data.name: null`, sem consulta ao cadastro. O cliente informa o nome manualmente; dados existentes não são sobrescritos.
- O POST público exige `reviewedServices` com id, nome, preço em centavos e duração, correspondentes a `serviceIds` na mesma ordem. A comparação ocorre sob o bloqueio de escrita, dentro da transação; o preço autorizado vem do banco.
- Oferta alterada, removida ou inativa: `409 BOOKING_OFFER_CHANGED`, sem reserva/cliente parcial ou exposição de dados pessoais. Horário ocupado continua um conflito distinto.
- Sessão, adminAuth, CSRF, respostas privadas no-store, limites públicos e proteção de calendário mantidos.

## Migrations e operação

Cinco migrations novas. Aplicar somente após autorização operacional, backup consistente e interrupção das escritas. O backfill preserva reservas anteriores; FKs, índices, triggers e sequência são testados. Rollback recusa dados incompatíveis com o esquema antigo, incluindo reservas múltiplas ou durações diferentes de 60 minutos. Não executar down indiscriminadamente após uso do novo sistema.

Backend estrito antes do frontend compatível em futura entrega coordenada, com confirmações públicas temporariamente protegidas. Clientes antigos sem `reviewedServices` recebem 422 e precisam recarregar; não existe bypass legado.

## Validação local — auditoria de 07/12/2026

- 149 testes unitários e 241 funcionais aprovados.
- Typecheck, lint e build aprovados.
- Integração conjunta: 37 E2E desktop e 37 em viewport mobile aprovados, com SQLite, sessões e servidores descartáveis; alguns cenários de erro/visual usam interceptação declarada.
- Sonda adicional encontrou HTTP 500 para soma de preços superior a MAX_SAFE_INTEGER, embora cada item seja válido; CHECK rejeita e a transação não grava a reserva. Melhorar validação agregada com erro controlado.
- Auditoria visual adicional do frontend encontrou reflow administrativo insuficiente a 200%; merge coordenado está pendente desse ajuste e de nova revisão.
- Não há checks/statuses automatizados registrados no GitHub para este SHA; resultados acima são locais.

## Limitações

Sem verificação de posse de telefone, idempotência/recuperação pública de confirmação ou pagamentos. Limite em memória é por processo, com capacidade de 10.000 entradas e limpeza; configurar TRUST_PROXY somente para proxies confiáveis. Contenção SQLite retorna 503 controlado. Não há alegação de prontidão para deploy.
