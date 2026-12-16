# Entrypoints e recursos sem controles TSX

Complemento do ledger de módulos/controles. Inspeção de fonte e, para a referência de design, imagem local; não são dados extraídos de bancos.

| Arquivo/superfície | Papel / classificação |
| --- | --- |
| `index.html` | Entry da SPA; lang pt-BR, viewport, title/description e favicon. Verificado no navegador configurado. P01/M01 |
| `src/main.tsx`, `src/App.tsx` | StrictMode/BrowserRouter e três definições de rota. P01 |
| `src/index.css` | Tokens/layout/estados/reflow; importado pelo entrypoint. M01; matriz E2E |
| `src/App.css` | CSS legado sem import no grafo da aplicação; não é ação/funcionalidade ofertada. Limpeza F9 |
| `public/favicon.svg` | Favicon real, referenciado pelo HTML. P01 |
| `public/icones/sprite.svg` | Sprite de ícones locais usado pelo seletor/renderização de serviços. S04; não são avaliações, upload nem integração externa |
| `public/icons.svg`, `src/assets/hero.png` | Assets sem referência no grafo/CSS atual. Não são funcionalidades ou integrações externas; revisar remoção do artefato de release em F9 |
| `public/ideia-desktop.png` | Imagem estática de referência com nomes, métricas, menus e valores desenhados. Inspecionada visualmente; nenhum import na aplicação. SIMULADA (L04), embora diretamente servível no build. A imagem não implementa o menu Relatórios nem ações rápidas desenhadas |
| `src/assets/react.svg`, `src/assets/vite.svg` | Sobras do starter, sem import no produto; não são recursos oferecidos. F9 |
| `src/test/*`, `*.test.tsx`, `e2e/*` | Fixtures, previews e simulações de falhas explicitamente de teste; não importados pelo entrypoint SPA. Não classificados como simulações de produção |
| Backend `inertia/app.tsx`, `ssr.tsx`, `client.ts`, `css/app.css`, `resources/views/inertia_layout.edge` | Entry/template/estilo do Inertia legado; não equivalem à SPA de cliente. Rotas e limites L01–L03. Não desativar autenticação/CSRF para eliminar starter |
| Backend `start/routes.ts`, `start/kernel.ts`, `config/*`, controllers/services/validators/models/migrations | API e infraestrutura associadas a cada funcionalidade e à auditoria operacional anterior. Não há provedor, webhook de entrega, outbox, revisão, contato ou inscrição push implementados |

Não existem rotas públicas de conta de cliente, recuperação, reviews, formulário de contato ou central de notificação. Criá-las é mudança de produto/contrato, não apenas ativar um botão existente. Painel usa estado local em /admin, não URLs por seção. Configuração operacional health/backup/CI foi preparada em worktrees anteriores, não está na main desta inspeção.
