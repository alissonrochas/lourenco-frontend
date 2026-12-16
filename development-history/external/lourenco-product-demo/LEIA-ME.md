# Lourenço Barbearia — demonstração local

A demonstração está preparada e os servidores ficam em segundo plano, sem depender de terminal interativo.

- Agendamento: http://localhost:5195/
- Administração: http://localhost:5195/admin
- API: http://localhost:3355/api/services
- E-mail fictício: `admin@demonstracao.example.test`
- Senha fictícia: `CONFIGURE_PRIVATE_VALUE_EXTERNALLY`

Use estas URLs com **localhost** nas duas aplicações. Misturar com 127.0.0.1 muda a origem permitida por CORS. Uma janela privativa/perfil separado evita compartilhar cookies com outras demonstrações abertas em localhost; cookies não são isolados por porta.

```bash
python3 /home/sid/.local/share/lourenco-product-demo/manage.py status
python3 /home/sid/.local/share/lourenco-product-demo/manage.py start
python3 /home/sid/.local/share/lourenco-product-demo/manage.py stop
python3 /home/sid/.local/share/lourenco-product-demo/manage.py restart
```

Start não repopula o banco. Stop e restart preservam os dados. O script verifica PID, diretório e grupo de processos antes de encerrar somente seus próprios servidores. Se outra aplicação ocupar uma porta, recusa iniciar sem encerrá-la. Não há autoinicialização no boot nem supervisor de reinício após falha; use status/start depois de reiniciar o computador.

Banco exclusivo: `/home/sid/.local/share/lourenco-product-demo/backend/tmp/db.sqlite3`.
Configuração própria: `config.json` (permissão 600, chave local sintética; não publicar).
Logs: `logs/backend.log` e `logs/frontend.log`.

Dados preparados em 11/12/2026: cinco serviços, dez clientes fictícios e dez reservas. Há duas concluídas, duas canceladas e seis pendentes; uma concluída é histórica de 09/12. O dia 12/12 está cheio para o corte de 60 minutos reservado. Tente 13/12 ou 14/12 para horários livres. Em 18/12 há fechamento integral; 13/12 15h e 23/12 14h têm bloqueios excepcionais. Segunda abre 08h; outros dias 09h; todos encerram 18h, almoço 12h–13h e bloqueio semanal 10h–11h.

A configuração inicial já foi concluída pelo navegador. Não reexecute bootstrap/seed/histórico sobre esta demonstração: scripts de preparação são de execução única. Para uso diário, utilize somente manage.py. Conforme a data avançar, as reservas deixarão de ser futuras; o motor continua usando a data real e a política de 30 dias.

Consulte `RELATORIO_OPERACAO.md` para resultados, problemas identificados e capturas. Não houve alteração no código de produção, commit, push, PR ou deploy nesta operação.
