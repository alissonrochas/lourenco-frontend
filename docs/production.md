# Preparação de produção — frontend

Base validada: `f9997d97b410015bf914f2305bbe6879c9ab5cf3`. Série de PRs de lançamento; implantação continua pendente de autorização.

A arquitetura inicial proposta serve o conteúdo de dist por Nginx na MESMA origem HTTPS da API, encaminhando /api para Node em loopback. Build: `VITE_API_URL= npm run build`. Variáveis VITE são públicas e ficam no bundle; nunca inserir APP_KEY, senha ou token. Não usar dev server ou vite preview como servidor público.

Requisições /admin precisam retornar index.html em atualização direta. /api nunca recebe fallback da SPA: preservar códigos, JSON, Set-Cookie, ETag/If-Match, Cache-Control:no-store e os erros 409/422/429/503. Cookies XSRF host-only são lidos em document.cookie: colocar a SPA em Pages e a API em outro host NÃO funciona com os defaults apenas por habilitar CORS. Não desabilitar CSRF para resolver essa topologia.

Workflows preparados: ci.yml para testes/typecheck/lint/build em PR ou execução manual; real-e2e.yml apenas manual, com SHA completo do backend e eventual BACKEND_READ_TOKEN de leitura para repositório privado. Não têm deploy nem credenciais reais. Foram conferidos em YAML e reproduzidos localmente, mas não executados no GitHub. Audit é informativo e não substitui a decisão sobre os avisos existentes. Não executar workflow com secrets em código de origem não revisado.

Contato manual configurável e Sobre/Segurança verdadeiros são fornecidos pelas PRs anteriores desta série. WhatsApp Cloud API, automação, webhooks e filas de mensagens não fazem parte do lançamento. Conta/pin reais, privacidade, notificações internas, avaliações e recuperação administrativa continuam pendentes; ver [decisões e implementação](remaining-features-implementation-plan.md). Sem pagamento, reagendamento ou cancelamento pelo cliente inventados nesta preparação.

Arquitetura inicial recomendada: Nginx servindo SPA e /api na mesma origem HTTPS, um processo Node 24 e SQLite persistente fora de releases, backup consistente criptografado fora da máquina e restauração ensaiada. Um VPS de 2 GiB é referência inicial de baixo custo, não alta disponibilidade: falha do host exige recuperação e manutenção por operador. A tabela [DigitalOcean](https://www.digitalocean.com/pricing/droplets) consultada em 15/12/2026 lista US$12/mês para 2 GiB/1 vCPU/50 GiB; domínio, backup externo, impostos/câmbio e monitoramento são custos separados. Nenhum serviço contratado. Render exige disco persistente pago para sobreviver a restart/deploy; filesystem padrão é efêmero ([documentação](https://render.com/docs/disks)). Região/latência, acesso operacional e orçamento dependem do proprietário. PostgreSQL/cluster exigem projeto próprio; não migrar automaticamente.

Plano operacional, custos, achados e gates estão no worktree irmão `backend/docs/production-launch-plan.md`. Os exemplos de proxy/serviço/backup pertencem ao backend. Nenhuma infraestrutura pública foi configurada. Dependências e lockfiles não foram atualizados.

Verificações locais: 395 testes frontend, typecheck/lint/build aprovados (dois avisos Fast Refresh anteriores); 47 E2E desktop e 47 mobile com API/banco descartáveis. Há ensaio adicional de SPA compilada, Nginx e API NODE_ENV=production em HTTPS local com certificado sintético; isso não aprova DNS/CA/firewall públicos ou dispositivos físicos.


Evidências mais recentes do candidato funcional: 411 Vitest e oito E2E relevantes depois do WhatsApp manual; 50 desktop/50 mobile completos na auditoria anterior. As novas branches são revalidadas antes de publicar. Contagens por recorte e CI remoto constarão nas PRs; validação anterior não é afirmação de CI executada.
