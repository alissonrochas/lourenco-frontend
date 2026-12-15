# Preparação de produção — frontend

Base validada: `f9997d97b410015bf914f2305bbe6879c9ab5cf3`. Branch local `chore/production-readiness`; sem publicação nesta etapa.

A arquitetura inicial proposta serve o conteúdo de dist por Nginx na MESMA origem HTTPS da API, encaminhando /api para Node em loopback. Build: `VITE_API_URL= npm run build`. Variáveis VITE são públicas e ficam no bundle; nunca inserir APP_KEY, senha ou token. Não usar dev server ou vite preview como servidor público.

Requisições /admin precisam retornar index.html em atualização direta. /api nunca recebe fallback da SPA: preservar códigos, JSON, Set-Cookie, ETag/If-Match, Cache-Control:no-store e os erros 409/422/429/503. Cookies XSRF host-only são lidos em document.cookie: colocar a SPA em Pages e a API em outro host NÃO funciona com os defaults apenas por habilitar CORS. Não desabilitar CSRF para resolver essa topologia.

Workflows preparados: ci.yml para testes/typecheck/lint/build em PR ou execução manual; real-e2e.yml apenas manual, com SHA completo do backend e eventual BACKEND_READ_TOKEN de leitura para repositório privado. Não têm deploy nem credenciais reais. Foram conferidos em YAML e reproduzidos localmente, mas não executados no GitHub. Audit é informativo e não substitui a decisão sobre os avisos existentes. Não executar workflow com secrets em código de origem não revisado.

Pendências de lançamento: contato real em src/lib/contact.ts (WhatsApp e Maps vazios), informações de privacidade/cancelamento aprovadas e operação manual de confirmação incerta. Notificações, alteração de senha pela UI e Sobre permanecem planejados; o texto placeholder de Sobre deve ser substituído em ajuste próprio. Não há pagamento, reagendamento ou cancelamento pelo cliente. Esses recursos não foram inventados nesta preparação.

Plano operacional, custos, achados e gates estão no worktree irmão `backend/docs/production-launch-plan.md`. Os exemplos de proxy/serviço/backup pertencem ao backend. Nenhuma infraestrutura pública foi configurada. Dependências e lockfiles não foram atualizados.

Verificações locais: 395 testes frontend, typecheck/lint/build aprovados (dois avisos Fast Refresh anteriores); 47 E2E desktop e 47 mobile com API/banco descartáveis. Há ensaio adicional de SPA compilada, Nginx e API NODE_ENV=production em HTTPS local com certificado sintético; isso não aprova DNS/CA/firewall públicos ou dispositivos físicos.
