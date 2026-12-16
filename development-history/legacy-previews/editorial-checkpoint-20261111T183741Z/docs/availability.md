# Disponibilidade

- Cada serviço define duração em minutos. O intervalo inteiro precisa caber em uma janela de expediente, sem atravessar almoço.
- A demo usa grade de início a cada 30 minutos, expediente 09:00–12:00 e 13:30–18:00; serviço pode durar 30, 45 ou 75 minutos.
- O único profissional é selecionado automaticamente. Futuro suporte múltiplo deve filtrar profissionais pelo vínculo profissional–serviço antes de calcular horários.
- Intervalos são semiabertos [início, fim): um atendimento pode começar exatamente no fim de outro.
- Reservas e bloqueios ocupam a mesma linha do tempo. A demo inclui atendimentos fictícios e bloqueio de 16:00 a 16:30 em 12/11/2026.
- 15/11/2026 é exemplo de dia fechado. Datas de demonstração são fixas, explicitamente identificadas, e não representam disponibilidade atual.
- Em produção: aplicar expediente semanal no timezone do estabelecimento (America/Bahia inicialmente), substituir pelas janelas de exceção de cada data e subtrair reservas/bloqueios ativos. Exceção fechada elimina as janelas; exceção aberta substitui todo o expediente daquele dia. A conversão para UTC ocorre no limite de persistência, usando timestamptz.
- Não permitir horários passados, duração/preço fornecidos pelo cliente, profissionais inativos ou sem serviço vinculado. A função pura aceita limite `now`; a demo usa zero por trabalhar com datas fixas.
- Mudança de serviço ou dia invalida o horário selecionado. A seleção não bloqueia horário e não constitui reserva.
- Produção: uma RPC/transação deve carregar serviço e profissional do mesmo tenant, validar expediente/exceções/antecedência, inserir ocupação e detalhes de reserva atomicamente. A constraint de exclusão é a última barreira contra concorrência, incluindo bloqueios. Traduzir SQLSTATE 23P01 em “horário indisponível” e atualizar a oferta.
- Cancelar muda status e libera ocupação; reagendar valida novamente e atualiza dentro de transação. Modificar expediente com reservas existentes exige política explícita antes de produção.
