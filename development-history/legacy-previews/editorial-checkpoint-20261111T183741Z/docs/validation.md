# Validação da primeira etapa — 11/11/2026

## Resultados

| Verificação | Resultado |
| --- | --- |
| npm run lint | Passou, sem erros ou avisos |
| npm run typecheck | Passou, TypeScript strict |
| npm test | Passou, 9 testes Vitest |
| npm run build | Passou, Next.js 16.4.6 |
| npm run test:e2e (produção) | Passou, 6 testes: desktop e mobile 360 × 780 |
| PLAYWRIGHT_USE_DEV=1 npm run test:e2e | Passou, 6 testes no servidor de desenvolvimento; executado antes dos últimos ajustes de estilos e metadados de scroll |

Testes Playwright executados com Chrome local via PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome. Screenshots de landing e painel foram gerados em test-results/ (ignorado pelo Git); landing mobile e painel mobile foram inspecionados visualmente. O servidor de teste foi encerrado automaticamente.

## Cobertura

Domínio: intervalos adjacentes/sobrepostos, duração, almoço, bloqueios, fim de expediente, horários passados, deduplicação, dia fechado, consulta inválida, seleção automática do único profissional e configuração de tenant.

Navegador: CTA inicial visível, fluxo curto completo, profissional automático, ausência de requisições POST/PUT/PATCH/DELETE na simulação, dia fechado, confirmação explicitamente fictícia, painel preenchido/vazio com primeiro atendimento visível sem rolar, ausência de overflow em desktop/mobile e atalho de teclado para o conteúdo.

## Problemas encontrados e resolvidos

- O sandbox bloqueou acesso npm e portas locais usadas por Next/Playwright. Instalação, build e testes de navegador foram executados com permissão fora do sandbox; o download interrompido foi retomado.
- Os primeiros testes em desenvolvimento permaneceram em carregamento e o Next reportou bloqueio de origem do recurso HMR. Foi incluído allowedDevOrigins para 127.0.0.1 e a suíte passou tanto em produção quanto em desenvolvimento.
- Corrigidos export anônimo no PostCSS, configuração ESM do Vitest e metadado de smooth scroll solicitado pelo Next.
- A revisão visual levou à compactação do painel; o teste final exige primeiro atendimento visível no viewport em desktop e mobile.
- Aviso de ambiente NO_COLOR/FORCE_COLOR é emitido pelo runner; não afeta resultados. O npm informou depreciação upstream do ESLint 9; a versão compatível instalada está fixada no lockfile e o lint passou.

## Escopo e limites

Sem Supabase conectado, migration aplicada, dados reais, reservas persistidas, login, WhatsApp ou deploy. Sem skills de terceiros instaladas. A ilustração é um SVG local original, explicitamente marcado como placeholder.

Os testes não equivalem a auditoria completa de acessibilidade nem medição de Core Web Vitals em campo. Emulação mobile foi executada no Chrome; Safari/iOS real ainda não foi testado.

O schema SQL precisa ser executado e testado em PostgreSQL/Supabase local no próximo incremento, incluindo isolamento RLS entre dois tenants e disputa concorrente entre reserva e bloqueio. A função transacional de produção ainda não existe; não utilizar as tabelas diretamente como API de reservas.

## Preparação Static Export — 11/11/2026

- `npm run build`: aprovado com `next build --webpack`; todas as rotas `/`, `/agendar` e `/admin` aparecem como estáticas. Turbopack falhou por restrição de porta interna neste ambiente; o build usa Webpack do Next sem nova dependência.
- `npm run lint`: aprovado, sem avisos.
- `npm run typecheck`: aprovado após conclusão do build, para usar os tipos de rota gerados (não executar em paralelo com o build).
- `npm test`: 9 testes aprovados.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome npm run test:e2e`: 8 testes aprovados, desktop e mobile 360 × 780. Executados contra `out/` com preview Node na porta 3001, sem reutilizar Next dev. O preview de teste foi encerrado pelo Playwright.
- Novo caso testa serviço pela query em acesso direto e recarga, fallback para serviço desconhecido e navegação a partir do catálogo.
- Verificados `out/index.html`, `out/agendar/index.html`, `out/admin/index.html`, `out/404.html`, JS/CSS, imagem local e igualdade de `out/_headers` com `public/_headers`. Sem `.env`, `_worker.js` ou Functions na saída. `out/` está ignorada pelo Git.
- `git diff --check`: aprovado.

Não houve commit, push, conexão Supabase, dados pessoais adicionados ou deploy nesta etapa. O preview local não emula os cabeçalhos do Cloudflare; validar a aplicação efetiva das regras no host quando uma publicação for autorizada. Orientações em [static-export.md](static-export.md).

## Protótipo híbrido local — 11/11/2026

Direção: Assinatura Lourenço para landing e Caderno de horários para agenda/painel. Nenhum commit, push ou deploy nesta etapa; o commit base permanece 844e228. Fonte de decisões em [prototype-direction.md](prototype-direction.md).

### Verificações finais

- `npm run lint`: aprovado, sem avisos.
- `npm run typecheck`: aprovado após o build.
- `npm test`: 9 testes Vitest aprovados.
- `npm run build`: aprovado; `/`, `/agendar` e `/admin` exportadas como estáticas. Verificados HTML das três rotas, 404 e _headers em out/, sem .env.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome npm run test:e2e`: 20 testes aprovados (5 cenários × desktop 1280 × 720, mobile 320/360/390 × 780).
- Cenários: CTA visível, fluxo sem requisições de mutação, resumo completo, foco no resultado e no serviço ao reiniciar, anúncios de conclusão e agenda vazia, dia fechado, primeiro atendimento visível, skip link, parâmetros de serviço/recarga/fallback e CLS ≤ 0,1 com serviço pela URL.
- `git diff --check`: aprovado. Uma seleção de teste foi ajustada porque o novo anúncio acessível repete o texto do estado vazio: agora o teste distingue o heading e a região de status. Nenhum erro funcional remanescente observado.
- Playwright/axe-core 4.14 já instalados: 12 verificações adicionais (3 rotas × 1440 × 900 e 320/360/390 × 780), nenhuma violação ou regra inconclusiva nos grupos WCAG 2 A/AA, 2.1 AA e 2.2 AA selecionados; nenhum erro JavaScript ou overflow. Não substitui auditoria com leitor de tela.
- Screenshots revisados: landing desktop/mobile, agenda e painel em 320 px. Capturas dos testes estão em test-results/; capturas da medição em /tmp, sem versionamento.

### Comparação com a auditoria anterior

Mesma metodologia: Chrome headless, acesso direto ao preview de out/, contextos novos, sem throttling, medições antes de injetar axe. Alturas do topo do elemento em pixels CSS, antes de rolar. Os valores anteriores são os registrados na auditoria em conversa.

| Indicador | Anterior | Protótipo |
| --- | --- | --- |
| CLS agenda mobile (320/360/390) | 0,179 / 0,182 / 0,184 | 0 / 0 / 0 |
| CLS agenda desktop 1440 | 0,053 | 0 |
| Horários: topo mobile (320/360/390) | 963 / 963 / 888 px | 655 / 655 / 631 px |
| Horários: topo desktop 1440 | 943 px | 440 px |
| Primeiro cliente admin mobile (320/360/390) | 709 / 636 / 636 px | 609 / 566 / 566 px |
| CTA landing: topo mobile (320/360/390) | 444 / 421 / 423 px | 358 / 317 / 317 px |
| Menores textos avaliados | 8–11 px | 14 px |
| Overflow horizontal | Nenhum | Nenhum |
| Foco após concluir/reiniciar | body | Título do resultado / serviço selecionado |
| Imagem exibida: bruto / gzip estimado | 2177 / 798 bytes | 790 / 457 bytes |
| LCP local observado, todas as telas | 48–92 ms | 56–124 ms |

CLS 0 também foi observado na landing e no painel em todas as larguras. A imagem agora é um SVG original de estudo de retrato, sem representar pessoa real; não há fotos de clientes ou do profissional.

| JS inicial referenciado no HTML (sem nomodule) | Anterior bruto / gzip | Protótipo bruto / gzip |
| --- | --- | --- |
| `/` | 504687 / 153127 bytes | 504690 / 153129 bytes |
| `/agendar/` | 514228 / 156892 bytes | 513003 / 156196 bytes |
| `/admin/` | 511567 / 155948 bytes | 510289 / 155294 bytes |

O custo de JavaScript permanece praticamente estável, dominado pelo runtime compartilhado. Não afirmamos redução substancial de bundle ou melhora de LCP: os tempos são amostras locais curtas e a imagem passou a participar da primeira tela em alguns tamanhos. Gzip foi calculado separadamente; o preview não comprime HTTP. Prefetch adiciona recursos além dos scripts iniciais. Não foram medidos INP de campo, rede móvel real, Safari/iOS real, Lighthouse ou métricas do site publicado. Não houve novas dependências, fontes externas, conexão Supabase ou reservas reais.

## Refinamento final local — 11/11/2026

Branch `preview/assinatura-caderno`, commit base `fa0e926c1e945e9b4f432df4dc149811a4c0df1f`; alterações locais sem commit, push, merge ou deploy. Nenhuma dependência adicionada. Versão publicada não acessada nem alterada.

### Execuções

- Lint, typecheck, nove testes unitários e build aprovados. `out/index.html`, `out/agendar/index.html`, `out/admin/index.html` e `out/_headers` presentes.
- 24 testes Playwright aprovados, seis cenários em desktop 1440×900 e mobile 320/360/390×780. Foram ampliados os testes de recuperação do painel vazio, sexta-feira com 15 horários de barba, alvos ≥44 px, nome completo do dia e confirmação/reinício por teclado.
- A porta 3001 já estava ocupada; a suíte usou configuração temporária fora do repositório em `/tmp/lourenco-refinement.playwright.cjs`, porta 3002, com dois workers e Chrome instalado. Comando: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome npm run test:e2e -- --config=/tmp/lourenco-refinement.playwright.cjs`. O build precisou de execução fora da restrição de subprocessos do sandbox; nenhuma configuração de build foi modificada.
- Auditoria adicional em preview isolado na porta 3003, com Playwright/axe já disponíveis: 20 análises WCAG selecionadas (três rotas, query barba e confirmação nas quatro resoluções), sem violações detectadas. Sem overflow horizontal ou erros JavaScript; textos operacionais avaliados ≥14 px. Capturas da landing e agenda revisadas visualmente.
- 467 requisições registradas na auditoria adicional, incluindo auxiliares do axe; todas locais GET/HEAD. Nenhuma tentativa de mutação ou requisição externa observada. Nenhuma escrita de Web Storage instrumentada, cookies ou itens em local/sessionStorage. Simulação mantém três atendimentos fictícios no painel e zero na sexta-feira; retorno pelo botão restaura a data preenchida.
- Foco no título do resultado e no serviço ao reiniciar; resumo completo imediatamente antes da conclusão; domingo fechado, query/recarga e navegação do catálogo aprovados. Controles da agenda ≥44×44 px; horários 48 px e conclusão 50 px de altura.
- Paleta e pares de contraste preservados: texto principal 16,75:1, secundário 6,03:1, limites 3,39:1. A composição nova usa marfim sobre marinho; dourado permanece decorativo.

### Comparação com a última auditoria somente leitura

Posições do topo no documento em pixels CSS, antes de rolar; valores arredondados. Sexta-feira com 15 horários refere-se a barba (30 min); corte (45 min) continua com 13.

| Indicador mobile (320 / 360 / 390) | Antes | Refinamento |
| --- | --- | --- |
| Primeiro horário, data inicial | 655 / 655 / 631 | 651 / 651 / 627 |
| Último horário, sexta com barba | 823 / 823 / 799 | 819 / 819 / 795 |
| Conclusão, data inicial | 1141 / 1096 / 1073 | 1109 / 1064 / 1041 |
| Conclusão, sexta com barba | 1245 / 1200 / 1177 | 1213 / 1168 / 1145 |
| CLS nas rotas padrão | 0 / 0 / 0 | 0 / 0 / 0 |
| CLS com `?servico=barba` | 0,014 / 0,016 / 0,018 | 0,014 / 0,016 / 0,018 |

O CTA principal da home ficou em y≈335 nas três larguras, inteiramente visível. A compactação antecipou a conclusão em cerca de 32 px; continua exigindo rolagem para preservar o resumo completo. O pequeno CLS da query permanece abaixo de 0,1: opções inicialmente renderizadas são reposicionadas quando o serviço da URL é aplicado. Não foi alegada eliminação desse residual.

Medições locais em Chrome headless, sem throttling; não representam dados de campo, Lighthouse, Safari/iOS real ou teste com leitor de tela. A soma de layout shifts observados serve como indicador local de hidratação, sem afirmar Core Web Vitals de produção. Evidências temporárias: `/tmp/lourenco-refinement-audit.json`, `/tmp/lourenco-refinement-results/`, `/tmp/lourenco-refined-desktop.png` e `/tmp/lourenco-refined-booking390.png`. Não são arquivos versionados.
