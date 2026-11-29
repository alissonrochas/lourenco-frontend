# Etapa 11.3 — Experiência pública e shell compartilhado

## Escopo e base

Implementação de apresentação sobre `9712c2a69a081a4ef7f0a5c3ca218c00e3de1b73` (main após PR #11), em worktree isolado e branch `feat/premium-public-experience-11-3`. Corrige V03 e a parte pública de V07 da auditoria. Não redesenha o dashboard administrativo.

As modificações de produção ficam em três arquivos: `src/layouts/SiteLayout.tsx`, `src/pages/PublicPage.tsx` e `src/index.css`. Os novos testes são `src/layouts/SiteLayout.test.tsx` e `e2e/public-shell.e2e.ts`; este documento e `docs/evidence/public-11-3/` registram a comparação. Não foram alterados App/rotas, API, hooks, BookingSummary, Button, FormField, Feedback, componentes administrativos, dependências ou lockfile.

## Diagnóstico verificado e decisões

Antes, em 320 px, a introdução institucional antecedia o formulário: primeira opção a 746 px e botão a 1000 px. O H1 pertencia à chamada editorial; a tarefa começava em H2. Não havia link de salto.

A composição agora prioriza a tarefa em telas de até 64rem: a introdução lateral é ocultada, mantendo marca, acesso à gestão, título e descrição do agendamento. Não há landing intermediária. Acima desse breakpoint, a composição editorial em duas colunas mantém a introdução azul-marinho, Georgia e dourado discreto; o formulário recebe uma superfície independente, com respiro entre as colunas. O cabeçalho é mais compacto, pode quebrar linha quando necessário e mantém alvos de pelo menos 44 px de altura. O rodapé continua discreto.

Reutilizam-se os tokens da 11.2, canvas `#F5F6F8`, azul-marinho `#0F2238`, dourado existente, Geist para interface e Georgia para a chamada editorial. Não há nova camada de tokens, imagem, gradiente, animação ou dependência. Os componentes atuais bastam: não houve extração artificial nem reescrita da página.

O H1 único passa a ser o título da tarefa e também identifica a região pública. Confirmação e resultado incerto mantêm H1 único e o foco já controlado pelo fluxo. Fieldsets, legends e labels permanecem; a descrição introdutória é associada ao formulário. O novo primeiro link leva ao main nomeado e focável nas três rotas, com foco visível herdado da fundação. O DOM mantém a mesma ordem de leitura do layout, sem reordenação visual por CSS.

Os cinco passos continuam visíveis, com labels, etapa atual e comportamento anteriores. Não se comprimiram mensagens para obter as medidas. O formulário pode crescer com catálogos e textos reais; visibilidade no primeiro viewport é evidência da fixture, não promessa para qualquer conteúdo.

## Comparação mensurável

Protocolo idêntico antes/depois: Chrome headless do sistema; viewport `largura × 900`, timezone America/Sao_Paulo; catálogo real da fixture E2E com Corte E2E, R$45 e descrição sintética; aguardar radio e `document.fonts.ready`; retornar scroll ao topo com comportamento instantâneo; medir `getBoundingClientRect()` da primeira `.service-option` e `.booking-primary`. Primeiro serviço ainda não selecionado, portanto CTA desabilitado nas duas versões. Os valores abaixo são coordenadas Y em pixels, arredondadas a uma casa; dados completos, retângulos, overflow e erros estão em [entry-measurements.json](evidence/public-11-3/entry-measurements.json).

| Largura | Primeiro serviço antes | Depois | CTA antes | Depois |
| --- | ---: | ---: | ---: | ---: |
| 320 | 746,2 | 403,5 | 1000,2 | 657,5 |
| 360 | 746,2 | 403,5 | 958,2 | 615,5 |
| 390 | 658,8 | 403,5 | 870,8 | 615,5 |
| 768 | 639,3 | 380,7 | 834,3 | 575,7 |
| 1440 | 443,9 | 397,3 | 638,9 | 592,3 |

Em 320 px, a primeira opção sobe 342,7 px, cerca de 46%. Serviço e CTA inteiros cabem nos 900 px de altura da fixture nas cinco larguras. `scrollY=0`, `scrollWidth=innerWidth` e nenhum erro JavaScript nas medições. Estas medidas são posições de layout, **não Core Web Vitals**.

### Capturas antes/depois

As imagens são capturas reais, sem composição ou retoque. Somente dados sintéticos do ambiente descartável. O conjunto versionado tem 18 PNGs, aproximadamente 1,04 MB; não inclui traces, cookies, banco, tokens ou credenciais.

| Viewport | Antes | Depois |
| --- | --- | --- |
| 320 × 900 | [Antes](evidence/public-11-3/320-before.png) | [Depois](evidence/public-11-3/320-after.png) |
| 390 × 900 | [Antes](evidence/public-11-3/390-before.png) | [Depois](evidence/public-11-3/390-after.png) |
| 1440 × 900 | [Antes](evidence/public-11-3/1440-before.png) | [Depois](evidence/public-11-3/1440-after.png) |

Complementares: [360 px](evidence/public-11-3/360-after.png) e [768 px](evidence/public-11-3/768-after.png). Capturas full-page podem ser mais altas que o viewport quando o estado exige; não representam ausência de rolagem vertical.

Antes, 320 px:

![Entrada anterior em 320 px](evidence/public-11-3/320-before.png)

Depois, 320 px:

![Entrada reformulada em 320 px](evidence/public-11-3/320-after.png)

Depois, desktop:

![Composição editorial e formulário em 1440 px](evidence/public-11-3/1440-after.png)

### Estados públicos

| Estado | Evidência em 390 px | Origem |
| --- | --- | --- |
| Serviço | [Entrada](evidence/public-11-3/390-after.png) | Catálogo real da fixture |
| Data | [Data](evidence/public-11-3/390-public-date.png) | Política real e input nativo |
| Horário | [Horário](evidence/public-11-3/390-public-time.png) | Disponibilidade real |
| Cliente | [Dados](evidence/public-11-3/390-public-client.png) | Nome e telefone fictícios |
| Revisão | [Resumo](evidence/public-11-3/390-public-review.png) | Estado do fluxo |
| Confirmação | [Sucesso](evidence/public-11-3/390-public-confirmed.png) | POST real / banco descartável |
| Loading | [Carregamento](evidence/public-11-3/390-loading-controlled-delay.png) | Atraso controlado do GET |
| Catálogo vazio | [Vazio](evidence/public-11-3/390-empty-services-simulated.png) | GET interceptado |
| HTTP 429 | [Limite](evidence/public-11-3/390-services-429-simulated.png) | GET interceptado com Retry-After |
| HTTP 503 | [Indisponibilidade](evidence/public-11-3/390-services-503-simulated.png) | GET interceptado |
| Resultado incerto | [Alerta](evidence/public-11-3/390-uncertain-simulated-network.png) | Falha de transporte simulada |

A evidência incerta acima simula falha do envio; o novo teste permanente complementa esse cenário com POST realmente concluído (201 e linha no SQLite) seguido de interrupção da resposta. Não há botão de reenviar em nenhum caso.

## Regressão e acessibilidade verificada

- Testes de componente: um H1, main e região nomeados, cinco passos, fieldset/legend, descrição associada, link de salto e navegação em `/`, `/admin` e fallback; loading, vazio, 429/503, confirmação e resultado incerto com foco.
- Navegador real: serviço e CTA dentro do viewport de teste, ausência de overflow nas cinco larguras, ativação nativa do link de salto e foco no main, Tab seguinte no primeiro radio, outline e separador de foco da 11.2 e reduced motion.
- Em 320 px, navegação por teclado até a revisão: foco por Tab/Shift+Tab, Space nos radios e Enter nas ações. Preenchimento dos inputs via automação após receberem foco. Os cenários anteriores continuam cobrindo submissão.
- Nomes longos, descrição extensa e trecho sem espaços nas cinco larguras: sem overflow horizontal. Fonte raiz ampliada a 200% nas cinco larguras: sem overflow e CTA presente. Trata-se de teste de reflow de texto, não zoom nativo do navegador nem prova de cobertura de 400%.
- Login real e dashboard após navegação pelo shell; fallback e retorno público; confirmação real com verificação no banco descartável; resultado incerto sem reenvio. A regressão completa mantém CSRF, cookies, autenticação, 409/422/429/503, concorrência, cancelamento, gestão, privacidade e política de reservas sob os testes existentes.
- A instrumentação temporária capturou os seis estados principais e oito estados administrativos por largura (70 capturas), mais feedbacks; nenhuma das cinco séries registrou erro JavaScript ou overflow da página. Só as evidências públicas representativas entram no Git. Os cenários de auditoria extras não substituem os testes permanentes.

Não se declara conformidade WCAG integral. Não foram realizados testes com leitor de tela ou dispositivo físico.

## Execução e resultados

Verificações na implementação:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Aprovado |
| `npm run lint` | Aprovado |
| `npm run test` | 280 testes aprovados em 15 arquivos (270 anteriores + 10 novos) |
| `npm run build` | Aprovado |
| `npm run test:e2e` | 50 execuções aprovadas (25 desktop + 25 mobile), em 3,5 minutos; isolamento preservado |

Verificações adicionais temporárias: cinco medições antes, 11 casos de medição/captura depois e dois novos cenários desktop isoladamente, todos aprovados. Esses casos extras não são somados às 50 execuções da suíte permanente.

Novos cenários de navegador: dois casos executados nos projetos desktop e mobile, quatro execuções adicionais. A suíte anterior tinha 46 execuções: 44 de integração de negócio e duas da fundação visual. Não foram removidos testes, reduzidas assertions ou aumentados timeouts.

Comando E2E utilizado neste ambiente:

```sh
TMPDIR=/dev/shm E2E_BACKEND_PATH=/tmp/lourenco-premium-backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e
```

O backend descartável está em `de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9`. O runner existente cria cópias e SQLite exclusivos, usa credenciais sintéticas, executa migrations apenas nesse banco e encerra os processos. Não usa `.env` real. Para repetir, prepare uma cópia descartável do backend atual com dependências e siga também [real-e2e-integration.md](real-e2e-integration.md). A variável acima identifica a cópia usada aqui, não uma exigência de caminho fixo.

### Bundle de produção

Builds executados antes/depois, com as mesmas dependências, sem novas fontes ou assets de runtime:

| Asset | Antes | Depois | Delta |
| --- | ---: | ---: | ---: |
| JS | 365,58 kB | 366,12 kB | +0,54 kB |
| JS gzip | 115,59 kB | 115,74 kB | +0,15 kB |
| CSS | 38,38 kB | 39,28 kB | +0,90 kB |
| CSS gzip | 8,63 kB | 8,75 kB | +0,12 kB |

Valores arredondados informados pelo Vite. Fontes e HTML mantêm os mesmos tamanhos; imagens de documentação não integram o build. Não se mediram LCP, INP ou CLS e não se infere ganho de performance dessas medidas.

## Skills e orientação aplicada

A descoberta reconfirmou as 15 skills anunciadas na sessão e os 37 arquivos SKILL.md locais inventariados em [premium-redesign-skills.md](premium-redesign-skills.md). Não foi encontrada uma skill dedicada a frontend-design, React, acessibilidade ou Playwright. Não houve instalação.

Foi utilizada **Sites**, lendo seu SKILL.md e as referências de design `presentation-led.md` e preview local. Contribuições efetivas: hierarquia da tarefa, identidade sem decoração gratuita, tipografia existente, controles legíveis, composição responsiva e inspeção em navegador. Aplicou-se somente sua orientação de design, sem hosting, publicação de site ou deploy. Playwright é a ferramenta de teste existente, não uma skill alegada. As demais skills disponíveis não têm função necessária nesta implementação.

## Preservação, limites e próximos itens

- API, hooks e regras de negócio permanecem byte a byte iguais à base. Não existe seleção de serviço por query/deep link no fluxo atual; não se adicionou nem se removeu essa funcionalidade. O link de salto usa apenas fragmento local e não altera parâmetros da query.
- Comparação de SHA-256 de `.env`, lockfiles, tipos locais e bancos dos repositórios originais, além de HEAD/status/branches/worktrees, preservada. O backend original continua com seu lockfile modificado e `types/` não rastreado, sem incluí-los nesta entrega.
- Chrome do sistema foi utilizado nos dois projetos Playwright. Firefox e WebKit não estão instalados; não há cobertura nesses motores nem Safari/iOS real. Não se instalaram browsers adicionais.
- O input date nativo segue o locale do browser; seu texto visual pode usar mês/dia enquanto o valor é YYYY-MM-DD e o resumo usa o calendário local da barbearia. Comportamento preexistente, não modificado.
- A introdução institucional é deliberadamente ocultada até 64rem; identidade e tarefa permanecem. Catálogos maiores naturalmente exigem rolagem. Revisão de textos reais e dispositivos físicos continua recomendada.
- V07 administrativo, auditoria completa com leitor de tela, zoom nativo e outros motores continuam pendentes. Administração não foi reorganizada; apenas recebeu o cabeçalho, rodapé e link de salto compartilhados.
- Próximas PRs: refinamentos visuais das etapas internas e seus estados, depois administração, mantendo hooks/contratos e regressão isolada. Nenhuma dessas frentes foi iniciada aqui.

Entrega para revisão técnica e visual independente. Sem merge, deploy ou declaração de prontidão para produção.
