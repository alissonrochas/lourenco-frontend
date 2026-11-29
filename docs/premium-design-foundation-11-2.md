# Etapa 11.2 — fundação visual, tokens e acessibilidade

**Implementação proposta, pendente de revisão técnica e visual. Sem merge ou deploy.** Base frontend: `3122f3bb6f429952574090497d0c8a1295be73cd`, merge da PR #10. Backend dos E2E: `de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9`, em cópia descartável. O backend original não foi modificado.

Escopo: `index.css` e três componentes compartilhados; testes e documentação necessários. Não foram alterados páginas/layouts/rotas, hooks, `lib/api.ts`, textos de negócio, payloads, regras de reservas, sessão, CSRF ou fluxos de cancelamento. Não há novo hero, dashboard ou stack. Estados de loading existentes continuam nos respectivos fluxos; nenhum bootstrap de CSRF foi adicionado.

## Problemas corrigidos e decisões

| Achado histórico | Antes | Implementação |
| --- | --- | --- |
| V01 — cores | Tokens completos `oklch(...)` envolvidos por `hsl(var(...))`; login/logout sem preenchimento | Tokens completos consumidos diretamente via `var(...)` no `@theme inline` do Tailwind 4. Paleta semântica da auditoria, com navy/secondary/destructive e respectivas cores de texto/hover. |
| V02 — foco | Login com :focus-visible, mas sem outline/box-shadow/borda perceptíveis | Contorno sólido de .1875rem, offset de .1875rem e separador branco; aplicado a botões, links, inputs, selects, textarea e radios. Não muda tabIndex ou ordem de navegação. |
| V08 — reduced motion | Scroll permanecia smooth com preferência reduce | Media query define scroll auto e reduz transições/animações não essenciais a .01ms, uma iteração. Feedback textual e estados funcionais permanecem. |

A negociação de cores agora aceita cores CSS completas: root em HEX/aliases semânticos e composições completas quando há transparência. Não há conversão de canais HSL aplicada a uma cor já completa. O mapeamento mantém os nomes consumidos pelo Tailwind, evitando espalhar valores literais em componentes React. As referências de cor das regras públicas/administrativas existentes foram normalizadas para os tokens; estrutura, grids e breakpoints não foram reorganizados.

O preenchimento do login é marinho, do logout secondary claro com borda de controle. Default, secondary, outline, ghost, destructive e link mantêm suas variantes; a ação destrutiva não depende só de mudar a cor do texto. Ativação tem reforço inset sem movimento; hover usa cores finais definidas, disabled usa opacidade .6/cursor e loading informa aria-busy, mantém texto e impede cliques repetidos.

## Paleta implementada

| Token | Valor/alias | Função |
| --- | --- | --- |
| `--background` | `#F5F6F8` | Canvas neutro aprovado |
| `--foreground` | `#17283B` | Texto principal |
| `--card`, `--popover` | `#FFFFFF` / alias | Superfícies de leitura; foreground herda texto principal |
| `--primary` / `--primary-hover` | `#0F2238` / `#162F49` | Identidade e ações principais |
| `--primary-foreground` | `#FFFFFF` | Texto em marinho |
| `--secondary` / `--secondary-hover` | `#EEF1F5` / `#E1E7EE` | Ações de apoio; texto principal |
| `--muted` / `--muted-foreground` | canvas / `#536276` | Apoio legível |
| `--accent` / `--accent-foreground` | `#FCF8EF` / `#775623` | Seleção e texto de acento |
| `--gold` / `--gold-light` | `#A88145` / `#D2B57A` | Assinatura, seleção e detalhe em marinho |
| `--on-brand-muted` | `#C5D0DB` | Apoio no hero existente |
| `--destructive` / `--destructive-hover` | `#8B2635` / `#711C29` | Ações destrutivas; foreground branco |
| `--error-surface` / `--error-border` | `#FCEFF0` / `#B66572` | Feedback de falha |
| `--success` / surface / border | `#24553C` / `#EEF6F0` / `#6E937C` | Sucesso confirmado |
| `--warning` / surface / border | accent-foreground / `#FFF7E5` / gold | Aviso semanticamente separado |
| `--border` / `--input` | `#C3CDD8` / `#7A899C` | Divisória decorativa / limite de controle |
| `--ring` / `--focus-separator` | `#8A641F` / `#FFFFFF` | Contorno de foco / separação em fundo escuro |
| `--brand-divider` | mistura de on-brand-muted 35% e primary | Divisor da introdução existente |
| `--overlay` / `--shadow-surface` | navy com 72% / sombra leve navy 3% | Diálogo e elevação existentes, sem novas camadas |

Aliases chart/sidebar existentes continuam disponíveis, sem introduzir gráficos ou sidebar. O bloco `.dark` legado foi mantido; esta etapa não cria seletor de tema nem declara um modo escuro completo aprovado. O teste de foco em superfície marinha usa explicitamente o token de marca, sem presumir essa funcionalidade.

### Contrastes

Cálculo local de luminância sRGB, valores arredondados; os testes de navegador também calculam contraste a partir de estilos computados opacos. Contraste de texto enabled é exigido em todos os seis tipos de Button e nos quatro tons de Feedback. Disabled usa opacidade e não recebe uma alegação de contraste igual ao estado enabled.

| Par | Razão |
| --- | ---: |
| Branco / primary | 16,08:1 |
| Branco / primary-hover | 13,66:1 |
| Foreground / canvas | 13,84:1 |
| Foreground / secondary | 13,21:1 |
| Foreground / secondary-hover | 12,02:1 |
| Branco / destructive | 8,65:1 |
| Branco / destructive-hover | 11,05:1 |
| Muted-foreground / branco | 6,22:1 |
| Warning / warning-surface | 6,27:1 |
| Success / success-surface | 7,82:1 |
| Destructive / error-surface | 7,72:1 |
| Input / branco | 3,57:1 |
| Ring / branco | 5,35:1 |
| Gold-light / primary | 8,14:1 |

Gold decorativo não é usado indiscriminadamente como texto normal em branco. Separadores decorativos não são a única forma de identificar campos. O anel branco proporciona separação no marinho; o anel externo dourado escuro se destaca em branco. Isso não certifica todas as combinações possíveis, opacidades ou conteúdo futuro.

## Tipografia, espaço e controles

Geist Variable existente para corpo/controles, Georgia existente para a assinatura editorial. O body e o shell passam a usar o mesmo token de fonte; nenhuma nova fonte ou dependência. Escala compartilhada em rem: .75 para metadados, .875 para labels/apoio, 1 para corpo/inputs/Button, 1.125 para lead e 1.5 para título de componente. Os títulos e proporções de página existentes não foram redesenhados.

Espaços: .25/.5/.75/1/1.5/2/3/4rem. Controles compartilhados com mínimo 3rem e compactos com mínimo 2.75rem (48/44 px com raiz de 16 px), crescendo com preferência de fonte. Radios mantêm o controle nativo e sua área clicável maior nos labels existentes. Raios compartilhados .5rem, superfície .75rem e diálogo 1rem; borda de 1px. As dimensões de cards/páginas atuais permanecem onde sua migração não é necessária.

As transições usam 140/180ms para propriedades visuais, sem movimento de layout no Button. Select nativo permanece, com chevron discreto e recuo no campo; não há novo calendário customizado. Em forced-colors, select recupera aparência nativa e o foco usa Highlight. A aparência no modo de alto contraste do Windows não foi validada em hardware real.

## Componentes e compatibilidade

- **Button:** preservados Base UI, export buttonVariants, variantes, tamanhos, className, ref e atributos/handlers. Prop opcional loading adiciona somente apresentação/semântica: aria-busy e bloqueio da interação; não dispara requests, muda labels de negócio ou injeta spinner. Páginas existentes continuam usando seus estados/pending originais.
- **FormField:** preservados id/label e atributos nativos, eventos, autocomplete, name, min/max/required etc. className do chamador é respeitada. Props opcionais hint/error geram IDs associados por aria-describedby, preservando descrições externas e sem duplicar IDs; erro define aria-invalid. Não são novos validators, e as páginas não foram reescritas para usá-las nesta PR.
- **Feedback:** message/error continuam compatíveis. Variante opcional success/warning/error/info define apenas tom/semântica, sem mudar texto. error legado tem prioridade; erro mantém role alert, outros estados role status; mensagem vazia não é renderizada.
- **index.css:** tokens, fonte base, controles e foco comuns; seleção e cores existentes alinhadas à paleta. Nenhuma alteração em layout JSX, hierarquia de páginas ou fluxo de reserva.

## Foco e movimento reduzido

O foco usa **forma e separação**, não apenas uma cor diferente. Tab e Shift+Tab são exercitados em navegador real nos seis Buttons, campo, select, radio, link e ação sobre superfície marinha, nas cinco larguras. O título público programaticamente focado continua com seu tratamento existente; não se adiciona tabIndex a títulos ou altera o gerenciamento dos diálogos nativos.

A preferência reduce é emulada via Playwright: scroll-behavior do html deve ser auto e transition-duration computado até .001s. O estilo implementa .01ms, mantendo eventos de finalização possíveis sem movimento perceptível. Os feedbacks permanecem textuais e as animações não são usadas como condição de confirmação. Sem preferência reduce, o smooth scroll preexistente permanece.

## Testes e isolamento

Novos testes de componentes verificam encaminhamento de atributos/ref/eventos para todas as variantes, disabled/loading e ausência de duplicidade, label/hint/erro associados, preservação de aria-describedby externo, retirada de erro e semântica dos tons de feedback. Não são snapshots de classes.

O teste `e2e/design-foundation.e2e.ts` mede CSS real de componentes React/CSS de produção em uma fixture de desenvolvimento. Exercita cinco larguras dentro de cada um dos dois projetos Playwright existentes, com cores válidas, uso real de bg-primary/text-primary-foreground pelo mapeamento do Tailwind, contraste, hover final, active, disabled/loading, foco por Tab/Shift+Tab e reduced motion. É **um cenário novo executado duas vezes**, separado dos 44 cenários reais com backend. A fixture não chama API e não substitui nenhum teste de integração.

`e2e/fixtures/design-foundation.html` e `src/test/DesignFoundationPreview.tsx` são somente entrada de QA no Vite dev, não uma rota do produto. A fixture tem guard de desenvolvimento e não é importada pelo App/index.html. A ausência do conteúdo/entrada no dist foi conferida; nenhum laboratório ou tela de demonstração foi adicionado ao produto.

Todos os E2E reais usam o runner existente com backend main em cópia e SQLite descartável. Credenciais/dados são sintéticos; não se carrega .env ou banco original. Não houve alteração de timeouts ou assertions dos 44 testes existentes.

### Ocorrências investigadas durante a validação

A primeira asserção nova de hover lia a cor imediatamente após mover o mouse, antes de terminar a transição de 140ms. Foi trocada por espera pela **cor final exata**, não pela aceitação de qualquer resultado. Também houve uma colisão de artefatos ao executar um probe Playwright na mesma pasta da suite: o cenário E7 terminou com ENOENT ao fechar/gravar traces; sua captura mostrava o estado incerto correto. A bateria final foi repetida sem outra execução compartilhando a pasta. Nenhum teste funcional foi alterado para contornar essas ocorrências.

## Resultados finais

| Check oficial | Resultado |
| --- | --- |
| npm run typecheck | Exit 0, zero diagnósticos do app/configuração/E2E |
| npm run lint | Exit 0 |
| npm run build | Exit 0 |
| npm test | **270 testes, 14 arquivos, aprovados**: 253 anteriores + 17 novos |
| npm run test:e2e | **46 execuções aprovadas**: 44 integrações reais existentes + cenário de estilos em dois projetos |
| Inspeção complementar | 6 percursos aprovados: cinco larguras × 14 estados reais + um de feedback/foco com falhas de rede controladas |

A inspeção complementar repete as mesmas telas da auditoria: público/serviço/data/horário/dados/revisão/confirmação, login, agenda vazia e preenchida, cancelamento em diálogo, serviços/editor e calendário/diálogo. Nas **70 capturas de fluxos**, o documento não excedeu a largura de viewport e não houve erro JS de página. Loading, vazio, 429/503 e estado incerto também foram observados em cenário controlado; não são falhas reais de produção nem substituem os E2E.

### Estilos computados antes/depois

Exemplo do CTA de login, focado por Tab em 390 px. Dados completos, incluindo bordas dos outros controles, variantes, contraste e foco em todas as larguras, estão em [computed-styles.json](premium-design-foundation-evidence/computed-styles.json).

| Propriedade | Antes | Depois |
| --- | --- | --- |
| background-color | rgba(0,0,0,0) | rgb(15,34,56) |
| color enabled do Button | rgb(22,36,58), herdado | rgb(255,255,255) |
| border-color do CTA | Transparente | Transparente; o foco é indicado pelo contorno externo, não depende da borda |
| outline | none, embora :focus-visible=true | solid 3px rgb(138,100,31), offset 3px |
| box-shadow em foco | none | rgb(255,255,255) 0 0 0 3px |
| height | 32px | 48,39px; mínimo em rem, não altura rígida |
| scroll-behavior com reduce | smooth | auto |
| transition-duration com reduce | Sem regra específica | 0,00001s (.01ms) |

Os 48,39px do botão resultam da linha, padding e bordas; os controles não são travados em 48px quando a fonte cresce. Campos/outline usam a borda `--input`, com contraste 3,57:1 em branco. Ghost/link permanecem transparentes por definição, com texto de alto contraste; não são confundidos com a falha anterior do botão primário.

### Capturas reais antes/depois

- Login focado: [antes](premium-design-foundation-evidence/390-login-focus-before.png) / [depois](premium-design-foundation-evidence/390-login-focus-after.png).
- Público 320 px: [antes](premium-redesign-evidence/320-public-services.png) / [depois](premium-design-foundation-evidence/320-public-after.png).
- Login 360 px: [antes](premium-redesign-evidence/360-admin-login.png) / [depois](premium-design-foundation-evidence/360-login-after.png).
- Revisão 390 px: [antes](premium-redesign-evidence/390-public-review.png) / [depois](premium-design-foundation-evidence/390-review-after.png).
- Calendário 768 px: [antes](premium-redesign-evidence/768-admin-schedule.png) / [depois](premium-design-foundation-evidence/768-calendar-after.png).
- [Serviços administrativos e logout em 1440 px](premium-design-foundation-evidence/1440-admin-services-after.png).

![Login com foco real depois da correção](premium-design-foundation-evidence/390-login-focus-after.png)

As imagens são da aplicação real em desenvolvimento isolado com dados sintéticos, não mockups nem evidência de produção. A altura e a composição das páginas continuam atuais; não se afirma ter resolvido a distância até o serviço no mobile ou a extensão do calendário, que pertencem às próximas PRs.

### Assets

| Asset | Linha de base 11.1 | Depois | Diferença |
| --- | ---: | ---: | ---: |
| JS principal | 367,21 kB | 365,58 kB | −1,63 kB |
| JS gzip | 116,05 kB | 115,59 kB | −0,46 kB |
| CSS | 41,12 kB | 38,38 kB | −2,74 kB |
| CSS gzip | 8,91 kB | 8,63 kB | −0,28 kB |

Fontes existentes mantidas, sem novos subsets/pacotes. O CSS de QA pode ser visto pelo scanner do Tailwind, mas a entrada/conteúdo React da fixture não é emitida no produto. Os totais são do build final completo, incluindo o que o scanner considera; não são métricas de Core Web Vitals, tempo de rede móvel ou experiência de produção.

## Skills efetivamente utilizadas

O [inventário da Etapa 11.1](premium-redesign-skills.md) foi consultado e os locais foram verificados novamente: 15 skills anunciadas na sessão e 37 arquivos SKILL.md locais. Não apareceu skill especializada dedicada a React, frontend-design, WCAG, responsividade, performance ou Playwright. Arquivos apenas em cache não foram apresentados como capacidades ativas.

Foi usada **sites:sites**, exclusivamente nas orientações aplicáveis de design: preservar marca e tarefa principal, texto legível, escala em rem, evitar fundos genéricos/efeitos gratuitos, hierarquia e controles responsivos. SKILL.md e referências de composição editorial/preview local foram lidos antes das mudanças. O guia editorial não autoriza novo hero, texto ou reorganização nesta etapa; o preview foi local e isolado. Não houve chamada a ferramentas de hosting, migração de stack, instalação de skill ou biblioteca.

Imagegen/Visualize/templates não foram necessários. Playwright e Testing Library foram utilizados diretamente como ferramentas de verificação; não são skills especializadas que tenham sido encontradas ou invocadas. A aplicação de Sites não equivale à execução de seu fluxo de criação/publicação.

## Preservação e limites

A preparação usou worktree isolado da main atualizada; o merge 3122f3b é a base. O backend original e suas referências não foram alterados; E2E usou um clone separado da main pós-PR21. HEAD/status, ambientes, bancos SQLite, lockfiles, shim não rastreado e branches/worktrees preexistentes foram conferidos, sem operações destrutivas ou migrations no banco original.

Os arquivos `usePublicBooking`, `useAdminSession`, `lib/api.ts`, páginas/layouts e os 44 testes de integração existentes foram conferidos contra a base e permanecem sem diff. A suite real confirma login/logout, revogação, CSRF, política pública, confirmação incerta, preços históricos, cancelamento e concorrência/calendário preservados.

Limites: validação em Chrome headless, viewports 320/360/390/768/1440 e fuso America/Sao_Paulo, não aparelhos físicos. Não houve Safari/iOS, Firefox, leitor de tela, zoom real 400%, alto contraste Windows, Lighthouse, rede móvel ou validação da infraestrutura de produção. Reduced motion e cores foram medidos no navegador; não se declara conformidade integral WCAG nem modo escuro completo.

A mudança melhora a fundação existente. V03 e reorganizações de conteúdo/navegação/calendário permanecem fora do escopo. As associações opcionais hint/error estão prontas para uso futuro, mas não se afirma que todos os formulários de domínio já foram migrados para erro por campo. A PR aguarda revisão técnica e visual, **sem merge ou deploy**.
