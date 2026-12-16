# Estabilização de UX, calendário e responsividade — 14/12/2026

Base frontend: `d5c1dd03da9cf5abe4560b653d363b56d0e75194`. Base backend: `8ec82e3f98d27f2253beb8bca0d2aabf2a791285`. Branch frontend: `fix/schedule-date-ux-and-reflow`. Backend sem alterações.

## Diagnóstico e correções

- Consulta de data: a recarga completa limpava data e desmontava o conteúdo, contraindo a altura e limitando o scroll. Antes: desktop 2.004→1.000 px, scrollY 939→0; mobile 3.095→855 px, scrollY 1.799→11. Agora o GET é contextual e mantém a semana e os rascunhos montados; a data/ETag só muda com resposta válida. Resultado/erro recebe foco local.
- A01: height:100% em cartões que são itens diretos do flex-wrap. Ajuste local para height:auto elimina a sobreposição com busca/lista sem esconder conteúdo.
- A03: scroll nativo não descontava a navegação fixa. O hook administrativo revela foco apenas quando necessário, considera visualViewport e ignora diálogos; preventScroll preserva o fundo dos modais.
- A04: duas colunas em pouco espaço fragmentavam data/telefone/valor. Container query aplica uma coluna sem mudar valores ou contratos.
- Rascunhos preservados, leituras com timeout e geração, 401/403 retiram dados, 419/CSRF não provocam logout indevido, 429 mantém espera. Conflitos/resultado incerto exigem reconciliação real antes de outra escrita; não há reenvio automático.

Uma rodada mobile concluiu os 47 testes, mas seu runner terminou com código 143 (compatível com SIGTERM) antes da limpeza automática. A origem do sinal não foi comprovada. Somente seu Vite/runtime descartável identificado foi encerrado/removido, com evidências preservadas em mobile-passed-runner-interrupted; a rodada foi repetida para validar também a saída e a limpeza.

## Medições finais

- desktop: antes 540 px; submit 540 px; durante 540 px. Altura antes/durante 2107/2107 px. Mesmo formulário: True. GET semanal 0; escritas 0; prompts 0. 60 focos, menor distância à barra 11.53 px.
- mobile: antes 1645 px; submit 2019 px; durante 2019 px. Altura antes/durante 3317/3317 px. Mesmo formulário: True. GET semanal 0; escritas 0; prompts 0. 60 focos, menor distância à barra 11.53 px.

## Testes reais

| Verificação | Resultado |
| --- | --- |
| Frontend Vitest | 395/395, 21 arquivos |
| Backend unitários | 151/151 |
| Backend funcionais | 244/244 |
| Playwright desktop | 47/47 |
| Playwright mobile | 47/47 |
| Typecheck, lint e build, ambos | Aprovados; dois avisos Fast Refresh preexistentes no frontend |

Nenhum E2E pulado ou flaky na rodada final. Banco/API reais descartáveis para integrações; componentes usam mocks, U3 injeta rede/503/429, U1 apenas atrasa uma resposta real. T1–T6 e os fluxos de oferta/concorrência/CSRF anteriores continuam passando.

Os três testes específicos U2/U5/U6 reprovaram na base original, demonstrando os problemas anteriores. A retomada encontrou duas falhas de medição: o clique revelava o botão encoberto antes do submit (374 px); o GET não deslocava o layout. O teste compara agora ao envio nativo e ainda exige altura e formulário estáveis. A medição do seletor reservava uma seta não renderizada/além do padding; agora mede texto e estilos reais e fixa Segunda-feira independentemente da fixture. Esse teste passou no seletor original. Nenhum ajuste CSS de seletor permaneceu.

## Arquivos publicados

- `README.md`
- `docs/admin-schedule-management.md`
- `docs/schedule-date-ux-and-reflow.md`
- `e2e/real-integration.e2e.ts`
- `src/components/admin/AdminPanel.tsx`
- `src/components/admin/ScheduleConfirmDialog.tsx`
- `src/components/admin/ScheduleDashboard.test.tsx`
- `src/components/admin/ScheduleDashboard.tsx`
- `src/hooks/useAdminFocusVisibility.ts`
- `src/hooks/useAdminSchedule.ts`
- `src/index.css`

## Evidências visuais e reprodução

- `before/`: scroll e colapso reproduzidos no calendário original (desktop/mobile).
- `baseline/`: capturas e medidas das reprovações A01/A03/A04 antes da correção.
- `desktop/test-results/` e `mobile/test-results/`: consulta carregando/concluída, erros locais, clientes a 320/200%, foco e revisão pública; anexos JSON e HTML Playwright preservados nos mesmos diretórios.
- Capturas inspecionadas manualmente: calendário antes/depois, clientes, foco e revisão em desktop/mobile. O layout denso a fonte ampliada e a quebra dos rótulos do indicador público são melhorias visuais futuras, fora destas correções.

Comandos no worktree frontend: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Para E2E: `TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-ux-stabilization/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop` e depois `--project=mobile`; preservar relatórios entre as execuções. O runner usa cópias, portas dinâmicas e SQLite próprios e limpa seus recursos.

## Riscos e preservação

- Dependências não foram atualizadas: audit backend 1 crítico/1 baixo; frontend 1 crítico/4 moderados, inclusive no filtro de produção. Triagem Windows/cross-spawn e cadeias/minimatch documentada em docs/schedule-date-ux-and-reflow.md; atualização exige PR separada. Não foi demonstrado vetor HTTP explorável nesta análise, sem declaração de ausência de risco.
- Browser Chrome, viewport mobile simulado; leitores de tela, dispositivos físicos e demais motores não foram validados. Dependência anterior de history.state.idx/React Router permanece; regressão R3 passou.
- Nenhum workflow, webhook ou deployment acessível cadastrado no frontend, nem hook local executável personalizado. Integrações administrativas externas não acessíveis não podem ser descartadas por essa inspeção.
- Demonstração protegida localhost:5195/3355 e /home/sid/.local/share/lourenco-product-demo não foi acessada por HTTP, arquivo, SQLite ou gerenciamento de processos. Não foi feito checksum do banco ativo. Pastas principais e worktrees históricos não foram modificados.
- Sem alteração de API/backend, migrations, pacotes, lockfiles, env ou regras de negócio. Apenas a branch de correção frontend será publicada. Sem merge ou deploy.

Parecer: correções prontas para revisão técnica por PR; alertas de dependências e validação adicional em dispositivos reais permanecem documentados.

A repetição mobile encerrou com código zero e limpeza automática concluída.

Commit frontend: `a19952ac8c5586c11a827d11738a0bc1885b9b60`.

## Publicação

PR #16: https://github.com/alissonrochas/lourenco-frontend/pull/16

Push normal concluído; PR aberta para main, MERGEABLE/CLEAN, sem auto-merge. HEAD a19952ac8c5586c11a827d11738a0bc1885b9b60. Checks GitHub vazios (sem CI configurada); validações locais acima. Main remota frontend d5c1dd03da9cf5abe4560b653d363b56d0e75194 e backend 8ec82e3f98d27f2253beb8bca0d2aabf2a791285 preservadas. Worktrees próprios limpos, manifesto dos 11 arquivos conferido após publicação. Deployments registrados no frontend: 0. Nenhum merge ou deploy executado.
