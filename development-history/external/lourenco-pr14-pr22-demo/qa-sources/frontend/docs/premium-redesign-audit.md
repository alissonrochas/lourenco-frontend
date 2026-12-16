# Etapa 11.1 — auditoria visual e planejamento do redesign premium

> Atualização Etapa 11.2: **V01, V02 e V08 tratados nesta proposta, pendentes de revisão/integração**. Cores completas mapeadas diretamente, foco real visível e reduced motion verificados; 270 testes Vitest e 46 execuções Playwright aprovadas (44 integrações existentes + 2 de componentes). Evidências antes/depois e limites em [premium-design-foundation-11-2.md](premium-design-foundation-11-2.md). Os achados e capturas abaixo permanecem como registro histórico da Etapa 11.1.

**Status: proposta para revisão técnica e visual; nenhum redesign implementado.** Data: 29/11/2026. Identidade: Lourenço Barbearia. Esta PR contém somente documentação e evidências da interface atual, não protótipos de uma interface nova. Não houve alteração do backend, merge ou deploy.

## 1. Base, método e limites

- Frontend main inspecionada: [`9c9d93660323cfd48cb53e386f544c9513e68f6a`](https://github.com/alissonrochas/lourenco-frontend/commit/9c9d93660323cfd48cb53e386f544c9513e68f6a), PR #9 integrada. Worktree separado, branch `docs/premium-redesign-audit`.
- Backend usado nos testes: [`de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9`](https://github.com/alissonrochas/lourenco-backend/commit/de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9), PR #21 integrada. Preparado como clone descartável; o repositório backend original não foi atualizado ou modificado.
- Os workspaces originais mantêm HEAD/branch, status, `.env`, lockfiles, banco e arquivos não rastreados. Backend original continua com lockfile modificado e `types/` não rastreado; nada foi descartado. Hashes e referências foram comparados antes/depois.
- Inspeção real em Chrome headless, fuso America/Sao_Paulo, **320, 360, 390, 768 e 1440 CSS px de largura, altura 900 px**. São viewports, não dispositivos físicos ou emulação de toque. Widgets nativos de data apareceram conforme locale do perfil Desktop Chrome; seus valores continuam ISO e isso não demonstra erro de fuso.
- Os fluxos principais usam frontend e backend reais, sessão database e SQLite descartável com fixtures sintéticas. Foram percorridos 14 estados por largura: **70 capturas**, sem overflow horizontal do documento nem erros JavaScript de página nesses estados. Isso não prova ausência de overflow para qualquer conteúdo, zoom ou idioma.
- Loading, catálogo vazio, HTTP 429/503 e confirmação incerta também foram observados em 390 px, usando atraso/interceptação de rede **explicitamente controlados na cópia de inspeção**. Não substituem os E2E reais nem demonstram uma falha real de infraestrutura. O estado incerto foi provocado abortando o POST antes de alcançar o servidor, sem alegar commit de reserva nessa simulação.
- Não houve Lighthouse, teste de rede móvel real, Core Web Vitals de produção, Safari/iOS, Firefox, leitor de tela, auditoria automática axe, zoom real 400% ou ensaio de todas as combinações de erro. Não se declara conformidade WCAG integral.

As medições resumidas e hashes das cinco imagens selecionadas estão em [baseline-metrics.json](premium-redesign-evidence/baseline-metrics.json). As demais capturas, scripts de inspeção, traces e logs são artefatos locais descartáveis, não código do produto. Apenas imagens/medições sintéticas foram incluídas nesta PR; nenhuma credencial, cookie ou token foi versionado.

## 2. Arquitetura verificada

| Área | Situação atual e implicação |
| --- | --- |
| Aplicação | React 19, TypeScript, Vite; versões declaradas em package.json e dependências existentes, sem instalação nesta etapa. |
| Navegação | BrowserRouter e Routes em `src/main.tsx`/`src/App.tsx`: `/`, `/admin` e fallback. `SiteLayout` compartilha marca/header/footer. Seções administrativas usam estado local, não rotas próprias. |
| Público | `PublicPage.tsx` apresenta cinco passos: Serviço, Data, Horário, Seus dados, Revisão; confirmação e estado incerto substituem o formulário. `BookingSummary` é compartilhável. |
| Estado público | `usePublicBooking` mantém requisições, seleção, política recebida da API, proteção contra respostas antigas e submissão repetida. `useRetryCountdown` controla esperas. Não reimplementar no visual. |
| Administração | `AdminPage`/`useAdminSession` verificam a sessão antes dos dashboards. Reservas, serviços e horários têm componentes/hooks próprios, formulários e diálogos de confirmação. |
| Integração | `src/lib/api.ts` centraliza cookies, CSRF, leitura de payloads, erros, Retry-After e contratos. Bibliotecas de formatação/regra de apresentação estão em `src/lib/booking.ts`, `adminBooking.ts`, `adminService.ts`, `adminSchedule.ts` e política pública. |
| UI | Tailwind 4, shadcn configurado em `components.json`, Base UI, variantes cva, lucide, Radix Slot e utilitários de classe já disponíveis. Só `components/ui/button.tsx` está instalado como primitiva local; não existe uma coleção completa de shadcn Dialog/Card/Input pronta para uso. `shadcn` declarado não significa que todos seus componentes sejam usados no runtime. |
| CSS | `index.css` contém tokens e 332 linhas de regras, com blocos públicos/admin, cores literais e breakpoints 380/480/720/800. `App.css` remanescente de template não é importado por `src`; não confundir esse arquivo com efeitos renderizados atualmente. |
| Fontes | Geist Variable importada localmente, Georgia na marca/hero; body ainda declara Inter/Segoe UI, mas `.site-shell` sobrescreve para Geist. Há múltiplas declarações, não evidência de download de Inter. |
| Carregamento | App importa páginas/dashboards estaticamente. O build emite um JS principal contendo também apresentação administrativa; isso não expõe dados privados, que dependem de sessão/API. Não há divisão de rotas com lazy/Suspense hoje. |

## 3. Observações verificadas e prioridades

P1 = corrigir na fundação, antes de ampliar o visual. P2 = melhorar durante a área correspondente. P3 = otimização posterior com medição. São prioridades desta proposta, não novos achados de segurança do backend.

| ID | Prioridade | Observação verificável | Recomendação, ainda não implementada |
| --- | --- | --- | --- |
| V01 | P1 | Tokens têm valores completos `oklch(...)`, mas o mapeamento usa `hsl(var(...))`. No Chrome, `--color-primary` resultou em `hsl(oklch(0.205 0 0))`; login e logout ficaram com background transparente. O botão público próprio permanece preenchido. | Um formato de cor consistente e um mapeamento direto de tokens; validar todas as variantes do Button. Não corrigir apenas com uma cor isolada no login. |
| V02 | P1 | Com Tab, login correspondeu a `:focus-visible`, porém outline-style era none, box-shadow none e borda transparente. Diálogos próprios já apresentam foco visível e restauram o acionador ao fechar com Escape. | Indicador consistente, perceptível e independente de tokens inválidos; preservar o comportamento funcional dos diálogos existentes. |
| V03 | P2 | Primeira opção pública fica muito abaixo do topo no mobile; hero, título, instrução e stepper precedem a escolha. Botão Continuar fica ainda mais abaixo. | Intro compacta no mobile, hierarquia editorial com ação prioritária; não acrescentar outra tela de entrada antes do agendamento. |
| V04 | P2 | Login/logout usam Button de 32 px de altura, enquanto ações públicas e administrativas próprias têm 46–48 px. Há estilos visuais/raios e estados de botão paralelos. | Variantes semânticas unificadas; alvo de conforto 44–48 px. 32 px não é, por si só, prova de falha do mínimo AA de 24 px. Radios de 18 px têm labels clicáveis amplas: avaliar o alvo completo. |
| V05 | P2 | Em 320/360/390, a navegação administrativa quebra em duas linhas; saudação, sucesso do login, logout e seções consomem espaço antes do conteúdo diário. A área de horários é especialmente longa. | Cabeçalho administrativo compacto e ações/contexto locais; não esconder status importantes nem lançar novos caminhos/menus complexos. |
| V06 | P2 | Calendário mostra 24 opções semanais, incluindo horários desabilitados, formulários e explicações extensas numa única coluna. A funcionalidade é clara, mas exige muita rolagem. | Agrupar funcionamento, intervalos e exceções com hierarquia e divulgação progressiva; manter resumo de bloqueios e regras de precedência sempre compreensíveis. |
| V07 | P2 | Existem focus de título público, fieldsets/legends, labels, status/alert e diálogos nativos. Faltam link de salto e H1 próprio na administração; FormField não tem API dedicada de hint/erro por campo. | Ampliar os componentes existentes com descrições/erros associados e hierarquia semântica, sem alterar mensagens do servidor ou inventar validações. |
| V08 | P2 | Após `prefers-reduced-motion: reduce`, o scroll-behavior computado permaneceu smooth; não há regra correspondente no CSS atual. | Desativar smooth scroll e movimento não essencial quando solicitado; novos efeitos apenas opacity/transform sutis. |
| V09 | P3 | Um JS principal de 367,21 kB (gzip 116,05); CSS 41,12 kB (gzip 8,91). São tamanhos do build, não tempos de carregamento ou Web Vitals. Fontes em múltiplos subsets são emitidas, não necessariamente todas baixadas. | Orçamento de assets, nenhuma biblioteca nova por aparência; considerar divisão público/admin somente em PR separada e medida. |
| V10 | P2 | A identidade já tem marinho, dourado contido, serif editorial e monograma. A tela é um formulário funcional com pouco ritmo editorial fora do hero. | Evoluir essa identidade, preservar reconhecimento e evitar trocar tudo por um template, gradientes, métricas inventadas ou excesso de cards. |

### Evidência responsiva medida

Medições da carga inicial, antes de rolar. A altura do calendário é do documento completo com a fixture atual e dia padrão; não equivale à altura fixa de um componente.

| Viewport | ScrollWidth máximo nos 14 estados | Y do primeiro radio de serviço | Altura inicial pública | Altura do documento em Horários |
| --- | ---: | ---: | ---: | ---: |
| 320 × 900 | 320 | 810,7 px | 1184 px | 3807 px |
| 360 × 900 | 360 | 789,7 px | 1142 px | 3586 px |
| 390 × 900 | 390 | 702,3 px | 1055 px | 3526 px |
| 768 × 900 | 768 | 674,3 px | 1003 px | 2698 px |
| 1440 × 900 | 1440 | 478,9 px | 900 px | 2650 px |

Pontos positivos a preservar: sem rolagem horizontal nos cenários medidos; seleção por radio/label; preço legível; revisão explícita; confirmação só após resposta real; estado incerto sem botão de reenvio; feedback textual; calendário com confirmação e resumo; histórico e motivo de cancelamento acessíveis; foco restaurado após Escape nos cinco viewports. O backend real confirmou as cinco reservas de demonstração nas respectivas cópias descartáveis.

### Imagens da interface atual

As imagens são capturas reais com nomes/serviços sintéticos; não representam o redesign proposto.

- [Público, 1440 px](premium-redesign-evidence/1440-public-services.png).
- [Público, 320 px](premium-redesign-evidence/320-public-services.png).
- [Login, 360 px](premium-redesign-evidence/360-admin-login.png).
- [Revisão pública, 390 px](premium-redesign-evidence/390-public-review.png).
- [Calendário administrativo, 768 px](premium-redesign-evidence/768-admin-schedule.png).

![Página pública atual em 1440 px](premium-redesign-evidence/1440-public-services.png)

## 4. Componentes: reaproveitar, evoluir e reorganizar

| Elementos | Decisão proposta |
| --- | --- |
| Hooks, lib/api, formatadores e política | Reutilizar integralmente o comportamento; mudar apresentação não autoriza alterar contratos, efeitos ou limites. |
| `SiteLayout` | Evoluir marca/header/footer, composição público/admin e link de salto. Manter Outlet e URLs. |
| `ui/button.tsx` | Reutilizar Base UI/cva e API de variantes. Corrigir tokens e consolidar tamanho, foco, disabled/loading. Não substituir por nova biblioteca. |
| `FormField`/`Feedback` | Evoluir visual e associação de label/hint/error. Preservar atributos HTML, alert/status e conteúdo das mensagens. |
| `BookingSummary` | Reutilizar sem alterar o significado dos dados. Evoluir tipografia, alinhamento e separadores; não transformar tudo em cards. |
| `PublicPage` | Reorganizar a apresentação de passos. Extrair pequenos componentes controlados somente se simplificar a revisão, sem duplicar o hook. Manter labels, foco, progresso e guardas. |
| Dashboards e formulários existentes | Preservar dados, paginação, ordenação, callbacks onDenied/onBusy e estados de reconciliação. Reorganizar densidade visual por domínio, em PRs diferentes. |
| Diálogos nativos | Reutilizar showModal, Escape, foco inicial/retorno, confirmação e bloqueio de duplicidade. Compartilhar estilos, não substituir a infraestrutura já testada sem necessidade. |
| `App.css` de template | Candidato a remoção posterior após conferir referências; não é usado e não precisa de um redesign próprio. |

## 5. Direção visual proposta — ainda não aprovada

**Editorial, calmo, preciso.** Marinho profundo para identidade e ações; superfícies claras neutras para leitura; dourado em assinatura, seleção e detalhe, sem brilho ou gradientes como padrão. Manter o monograma L até haver marca vetorial aprovada. Não inventar endereço, avaliações, equipe, fotos de clientes, promessas ou horários comerciais. Uma fotografia futura exige material/licença aprovados e orçamento de imagem; não é dependência desta proposta.

Público: no desktop, título editorial e formulário legível em composição assimétrica; no mobile, introdução curta seguida imediatamente da seleção. Administração: superfície de trabalho clara, títulos menores, dados organizados por tarefa, marinho em navegação/ação e dourado somente para identidade/seleção. Nada de gráficos financeiros, novos indicadores ou funcionalidades fora do escopo.

### Tokens de cor e uso

Valores propostos em HEX sRGB, calculados localmente; mapear diretamente no Tailwind com formato consistente, sem envolver uma função de cor completa em outra. Uma paleta editorial não significa implementar dark mode ou seletor de tema.

| Token semântico proposto | Valor | Uso |
| --- | --- | --- |
| brand/navy | `#0F2238` | Hero, identidade e CTA primário |
| brand/navy-raised | `#162F49` | Hover/superfície marinha secundária |
| brand/gold | `#A88145` | Filete, contorno decorativo e assinatura; não texto normal em branco (3,56:1) |
| brand/gold-text | `#775623` | Texto dourado acessível em branco (6,69:1) |
| brand/gold-light | `#D2B57A` | Detalhe/texto em marinho (8,14:1) |
| surface/canvas | `#F5F6F8` | Fundo neutro já presente na identidade atual |
| surface/default | `#FFFFFF` | Área de tarefa, formulário e diálogo |
| text/primary | `#17283B` | Texto sobre canvas (13,84:1) |
| text/muted | `#536276` | Apoio sobre branco (6,22:1) |
| border/subtle | `#C3CDD8` | Divisórias decorativas, sem função exclusiva de identificar controles |
| border/control | `#7A899C` | Limite de campo em branco (3,57:1) |
| focus/ring | `#8A641F` | Foco em branco (5,35:1), com separação clara; em marinho usar anel claro adequado |
| feedback/error + surface | `#8B2635` / `#FCEFF0` | Erro com texto e ícone opcional (7,72:1) |
| feedback/success + surface | `#24553C` / `#EEF6F0` | Sucesso confirmado (7,82:1) |

Razões de contraste são de pares opacos específicos, arredondadas; opacidade, hover, overlays e fundo real precisam de nova medição. Disabled não será o único mecanismo para explicar indisponibilidade. Erro, pendência, seleção e sucesso sempre terão texto/semântica além da cor.

### Tipografia, espaço e forma

- Texto e controles: **Geist Variable já instalada**, fallback Segoe UI/sans-serif. Consolidar a divergência de declarações body/shell. Títulos editoriais: Georgia/serif existente inicialmente; não instalar fonte nova antes de validar necessidade/licença/performance.
- Escala proposta: 12 px só para metadados secundários; 14 px apoio/labels; 16 px corpo/inputs; 18 px lead; 24/32 px títulos de área; hero fluido 32–56 px, com 64 px apenas em telas amplas e se o conteúdo couber. Os valores em px são referência de desenho; implementar a escala em rem para respeitar preferências de fonte do navegador. Line-height corpo 1,5–1,65; títulos 1,1–1,2. Preços/horários com números tabulares, sem transformar tudo em caixa alta.
- Espaços: 4/8/12/16/24/32/48/64/96 px. Formulários 16–24 px entre grupos; seções 32 px no mobile e 48–64 px no desktop. Container público até 1200 px e conteúdo de leitura/formulário 560–680 px; não usar largura fixa no mobile.
- Raios: 6 px em elementos pequenos, 8 px controles/botões, 12 px superfícies; arredondamento maior reservado a diálogo/capa, não pills em todos os elementos. Borda 1 px, seleção/foco com reforço perceptível. Sombras leves para camada elevada; nenhuma sombra necessária em cada linha.
- Botão primário marinho, secundário outline, link de baixa ênfase, destrutivo vermelho com confirmação. Altura padrão 48 px, mínimo de conforto 44 px e texto de 16 px nas ações principais. Loading conserva largura/label e bloqueia duplicidade. Hover/active/focus/disabled/error definidos por variante, sem deslocamentos de layout.
- Não usar setas decorativas em botões/links. Selects podem ter chevron discreto com recuo e espaço livre, preservando elemento/semântica nativos e teclado, sem biblioteca adicional.
- Campos mantêm label visível, fundo branco, altura 48 px, hint e erro associados. Radios/checkboxes com label clicável de tamanho adequado. Preservar date input nativo inicialmente; não adicionar calendário customizado apenas por estilo.
- Cards somente para escolhas, resumo e unidades com ações próprias; listas de dados usam alinhamento/separadores. Não aninhar card dentro de card sem função.
- Transições: 120–180 ms para cor/opacidade; até 200 ms para entrada discreta. Sem parallax, 3D, animação infinita ou mudança de altura animada nos formulários. Com reduced motion, scroll auto e remoção de movimento não essencial. Nada de biblioteca de animação nova.

## 6. Estratégia responsiva e acessibilidade

**Proposta responsiva:** base mobile de 320 px; ajustes orientados por conteúdo em 480, 768, 1024 e 1280 px. Os limites atuais 380/720/800 serão migrados por área, não removidos globalmente de uma vez. Revalidar especificamente 320/360/390/768/1440 em todas as PRs visuais.

- Mobile: margem externa 16 px, formulários de uma coluna, ações empilháveis e sem texto cortado; stepper compacto, com etapa atual explícita. A introdução não deve repetir grande bloco editorial em cada passo. Com a fixture de um serviço, buscar o início da primeira opção até Y=560 px em 320×740, a validar visualmente; não é promessa para catálogos arbitrariamente longos.
- Tablet: evitar uma composição de desktop comprimida; manter texto/controle legíveis e duas colunas apenas onde os dados justificarem. Reservas preservam cards legíveis; não introduzir tabela horizontal obrigatória.
- Desktop: hero + fluxo em colunas, altura determinada pelo conteúdo, sem min-height que produza vazios excessivos. Administração com header compacto, filtros organizados e largura de trabalho apropriada.
- Não colocar CTA sticky na primeira PR: pode cobrir foco, teclado virtual ou alertas. Só adotar depois de demonstrar benefício com scroll-padding, safe-area e testes; o objetivo não é adicionar efeitos.
- Testar nomes/serviços longos, preços grandes, múltiplos serviços, sem resultados, paginação e motivo extenso. Horários/preços não truncam; dados pessoais não vão para tooltips como única forma de leitura.

**Meta de acessibilidade:** WCAG 2.2 AA como critério de projeto, sem alegar certificação. Referências oficiais: [contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [tamanho mínimo de alvo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [foco não encoberto](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) e [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

- Texto normal com contraste pelo menos 4,5:1, texto grande 3:1; metas medidas em estados reais, não apenas em tabela de tokens. Indicadores essenciais de controle/foco também precisam de contraste adequado. O dourado decorativo não vira texto de apoio sem versão de contraste apropriada.
- O mínimo AA de alvo é 24×24 CSS px com exceções; a diretriz de conforto desta proposta é 44–48 px. Avaliar label/área clicável, não só o desenho do radio.
- Teclado completo, ordem lógica, foco sempre identificável e não encoberto, link “Ir para o conteúdo”, landmarks e H1 da página/área. Stepper preserva aria-current e retorno somente a etapas já concluídas. Não transformar botões de navegação em tabs ARIA sem implementar o padrão de teclado correspondente.
- Preservar showModal, foco inicial, Escape e devolução de foco; o botão menos destrutivo continua apropriado nos diálogos de confirmação. Manter motivo obrigatório e validação associada no cancelamento.
- Erros e status continuam anunciados; evitar alertas repetidos a cada segundo da contagem regressiva. Indicar campo inválido por aria-invalid/aria-describedby, sem depender só de vermelho ou placeholder.
- Testar 200% de texto, reflow equivalente a 320 CSS px/400% de zoom e reduced motion. Datas ISO continuam datas locais; apresentação do widget nativo pode variar por locale. Incluir pt-BR e en-US em testes futuros do campo nativo sem alterar o contrato.
- Avaliação manual futura com NVDA/VoiceOver e ao menos Safari/iOS e Android reais antes de considerar a experiência mobile aprovada. Não confundir um viewport Chrome com esses ensaios.

## 7. Invariantes funcionais e fronteira de escopo

Cada PR visual deverá manter os hooks e o cliente HTTP como autoridades de comportamento; o backend continua autoridade final das regras. As seguintes condições são bloqueadoras de regressão:

1. Horizonte de 30 dias e quota de duas reservas futuras por telefone continuam vindo/seguindo a política do servidor. Não criar outro calendário, contagem de reservas ou regra independente no CSS/componente.
2. Serviço e disponibilidade vêm dos endpoints reais. Não gerar horários por aproximação, ignorar bloqueios, transformar liberação em abertura ou alterar blocos fixos de 60 minutos. A duração cadastrada de um serviço não é a duração do bloco de agenda do MVP.
3. Revisão explícita antes do POST; sucesso só após 201. Em 409, reconsultar conforme fluxo existente; 422 respeita política/validação, 429 respeita Retry-After e 503 mostra indisponibilidade. Falha de rede após despacho mantém confirmação incerta, sem reenvio automático.
4. Cookies, credentials: include, preparação compartilhada de CSRF e X-XSRF-TOKEN permanecem no cliente existente. Nenhum bootstrap adicional por render/etapa visual, especialmente após a quota da PR #21.
5. Dados administrativos só após confirmação de sessão; 401/403 de autorização seguem diferentes de CSRF. Logout/negação limpa a apresentação/dados conforme o hook. Não persistir dados pessoais, tokens ou reservas em storage, URL ou logs de UI.
6. Cancelar só o que o fluxo/API permitem; confirmação, motivo, status pendente, reconciliação após falha e primeira auditoria preservados. Reservas canceladas seguem no histórico.
7. Preço e nome históricos da reserva continuam os snapshots retornados pela API, sem recalcular pelo catálogo atual. A ordenação/paginação vêm dos metadados reais; nenhuma métrica financeira será inferida.
8. Atualização de serviços/calendário mantém confirmações, proteção de reservas existentes, If-Match/ETag quando usados, detecção de respostas antigas e conflitos. Nunca mover transação/concorrência para o navegador.

Fora do redesign: backend/migrations, reservas novas funcionalidades, reagendamento, pagamentos, notificações, múltiplos profissionais, autenticação de cliente, exportação de contatos, laboratório 3D ou nova infraestrutura. Se uma mudança visual revelar dependência de contrato, diagnosticá-la antes de ampliar escopo.

## 8. Sequência de PRs pequenas e revisáveis

Cada PR depende de revisão própria; esta sequência é planejamento, não autorização para começar agora. Acrescentar testes visuais focados quando o ambiente já suportar; não instalar uma plataforma nova por padrão.

### PR 11.2 — fundação visual e foco

- **Objetivo:** corrigir V01/V02 e criar vocabulário de tokens utilizável.
- **Arquivos:** `src/index.css`, `src/components/ui/button.tsx`, `FormField.tsx`, `Feedback.tsx` e testes correspondentes; remoção de App.css só após comprovar ausência de referências.
- **Visual:** cores semânticas, tipografia base, raios, foco, estados e tamanhos de controles; reduced motion. Sem reorganizar telas nesta PR.
- **Dependências:** aprovação da paleta; bibliotecas existentes bastam.
- **Riscos:** CSS global afetar todo o produto; perder variantes/atributos HTML ou alterar área de toque.
- **Testes:** 253 testes atuais, typecheck/lint/build, 44 E2E; verificar estilos computados do Button e foco real com Tab em público/admin; validar contraste por estado.
- **Aceite:** CTA de login preenchido, foco perceptível, nenhuma combinação hsl(oklch(...)), variante destrutiva preservada, redução de movimento respeitada, sem alteração no contrato/API.

### PR 11.3 — identidade, shell e entrada pública

- **Objetivo:** criar a composição editorial e reduzir a distância até o serviço no mobile.
- **Arquivos:** `SiteLayout.tsx`, CSS público/header/footer e testes de rotas/layout.
- **Visual:** monograma e tipografia consistentes; hero compacto mobile e duas colunas desktop; espaçamento e link de salto. Não acrescentar uma landing intermediária.
- **Dependências:** 11.2; textos/ativos de marca aprovados. Sem foto externa como dependência.
- **Riscos:** mudar ordem de leitura/foco, bloquear navegação, CTA fora de tela ou sticky cobrindo controles.
- **Testes:** navegação `/`/`/admin`/fallback, cinco larguras, nomes longos, teclado, reflow e smoke real de agendamento/login.
- **Aceite:** zero overflow horizontal; marca reconhecível; primeira opção de serviço visível cedo na fixture mobile; mesmas rotas e etapas, sem nova requisição CSRF por mudança visual.

### PR 11.4 — seleção de serviço, data e horário

- **Objetivo:** escolhas legíveis e estados de seleção consistentes.
- **Arquivos:** apresentação dos passos 0–2 em `PublicPage.tsx`, CSS e, se necessário, pequenos componentes controlados em `components/booking/`.
- **Visual:** serviço/preço alinhados, radio/label amplo, stepper compacto, grade de horários responsiva, ajuda de data e mensagens de indisponibilidade.
- **Dependências:** 11.2/11.3; manter `usePublicBooking`/política existentes.
- **Riscos:** liberar etapa sem seleção, confundir duração de serviço/bloco, gerar horários locais sem API, perder cancelamento de requests antigos.
- **Testes:** horizonte recebido, dia fechado, lista vazia, serviço alterado, troca rápida de data, 409/422/429/503, navegação por radio/teclado e E2E público.
- **Aceite:** somente horários reais, nenhuma regra temporal duplicada, disabled/loading distinguíveis, mesma validação do backend e zero submissões extras.

### PR 11.5 — dados, revisão, confirmação e feedback público

- **Objetivo:** melhorar a decisão final sem simplificar indevidamente os estados seguros.
- **Arquivos:** passos 3–4/resultados em `PublicPage`, `BookingSummary`, componentes de feedback e respectivos testes.
- **Visual:** labels/hints/erros, resumo editorial, ação final inequívoca e confirmação/estado incerto com hierarquia clara.
- **Dependências:** 11.4 e fundação; nenhuma mudança de payload.
- **Riscos:** exibir sucesso antes de 201, repetir POST, apagar contexto de conflito, expor telefone em URL/storage, apresentar preço recalculado.
- **Testes:** revisão de todos os campos; pendência e duplicidade; confirmação real; erros de política e quota; falha de rede após despacho, sem reenvio; 320 px, zoom/texto e anúncio de status.
- **Aceite:** confirmação identifica reserva real; resultado incerto permanece sem botão de nova tentativa automática; contrato, privacidade e back/next preservados.

### PR 11.6 — login e estrutura administrativa

- **Objetivo:** reduzir ruído antes da rotina diária e unificar o acesso da gestão.
- **Arquivos:** `AdminPage.tsx`, shell administrativo/CSS, testes de sessão/rotas; hook de sessão sem mudança funcional.
- **Visual:** login legível, logout de baixa ênfase porém acessível, header compacto e navegação clara entre Agenda/Serviços/Horários. Sem novas rotas obrigatórias.
- **Dependências:** 11.2 e aprovação da navegação; manter a seção Agenda inicial.
- **Riscos:** mostrar dados antes da sessão, esquecer limpeza ao negar/logout, esconder avisos ou confundir foco e seção ativa.
- **Testes:** sessão checking/unavailable/authenticated, 401/403/CSRF, logout, refresh direto em /admin, seções mobile e teclado; E2E de autenticação/revogação.
- **Aceite:** nenhum dado privado pré-autenticação; seção atual identificável sem depender só da cor; logout/cookies/CSRF intactos.

### PR 11.7 — reservas e cancelamento

- **Objetivo:** tornar a agenda a principal superfície de trabalho diária.
- **Arquivos:** `BookingDashboard`, `CancelBookingDialog`, CSS e testes correspondentes.
- **Visual:** horário, cliente, serviço e status com hierarquia; filtros compactos; cards legíveis no mobile; diálogo e histórico harmonizados.
- **Dependências:** 11.6; contratos/paginação atuais.
- **Riscos:** ocultar telefone/motivo, oferecer ação inválida por aparência, perder auditoria ou filtrar localmente toda a lista.
- **Testes:** dias/intervalos até 31 dias, paginação, histórico/preço snapshot, cancelamento futuro, 409/422/429/503, resposta perdida/reconciliação e teclado do diálogo; E2E de reservas.
- **Aceite:** ordenação/metadados reais, histórico acessível, primeira auditoria preservada, ação pendente única, nenhum cálculo financeiro inventado.

### PR 11.8 — serviços administrativos

- **Objetivo:** padronizar catálogo, edição e ativação sem mudar regras.
- **Arquivos:** `ServicesDashboard`, `ServiceEditor`, `ServiceChangeDialog`, CSS e testes.
- **Visual:** lista com preço/status, editor organizado e confirmação de alterações; evitar superfícies aninhadas sem função.
- **Dependências:** 11.6/fundação, sem endpoint novo.
- **Riscos:** confundir serviço inativo com excluído, mostrar mudança antes da resposta ou afetar visualmente o histórico de reservas.
- **Testes:** cadastro, preço em centavos, campos inválidos, editar/ativar/desativar, falha incerta e reconciliação; E2E de snapshots.
- **Aceite:** preço histórico nunca recalculado, duração de serviço distinta do bloco de agenda, operações atuais preservadas, editor utilizável a 320 px.

### PR 11.9 — horários e bloqueios

- **Objetivo:** reduzir carga visual de uma tela extensa sem esconder efeitos das regras.
- **Arquivos:** `ScheduleDashboard`, `ScheduleForms`, `ScheduleConfirmDialog`, CSS e testes.
- **Visual:** seções claras para semana/intervalos/bloqueios por data, estado fechado/bloqueado legível e resumo de confirmação; divulgação progressiva só com foco/estado bem definidos.
- **Dependências:** 11.6 e validação da nova organização com o barbeiro; sem reescrever useAdminSchedule.
- **Riscos:** perder formulário não salvo sem aviso, selecionar horas inválidas, interpretar liberação como abertura, deixar conflito/precondição invisível.
- **Testes:** múltiplos intervalos, datas, dia inteiro, horas cheias, motivos privados, If-Match/conflitos, rollback observado via API/E2E, sessões/CSRF e resposta perdida; cinco larguras.
- **Aceite:** regras/payloads idênticos, avisos de descarte e impacto preservados, reservas confirmadas protegidas pelo servidor, sem rolagem horizontal e com foco correto na confirmação.

### PR 11.10 — consolidação visual, acessibilidade e performance

- **Objetivo:** fechar diferenças entre áreas com evidências e corrigir regressões medidas.
- **Arquivos:** estilos/componentes estritamente afetados, testes visuais existentes e documentação. Divisão de rotas por lazy, se demonstrada necessária, fica em commit/PR separável.
- **Visual:** consistência final de espaçamento/estados, reflow, conteúdo longo e preferência de movimento; sem features novas.
- **Dependências:** áreas anteriores aprovadas; material de marca e critérios de browser definidos.
- **Riscos:** refatoração abrangente para “limpar CSS”, hidratação/loading diferente ao dividir rotas, falsas garantias de acessibilidade/performance.
- **Testes:** suite completa, 44 E2E reais, teclado/leitores de tela, Safari/Android quando disponíveis, contraste e capturas nas cinco larguras; comparar assets com esta linha de base.
- **Aceite:** orçamento justificado e nenhum crescimento gratuito do bundle, mesmos contratos/segurança, pendências de navegador explicitadas. Web Vitals de produção exigem medição apropriada, não o tempo de um build local.

## 9. Linha de base executada e guardas das próximas PRs

| Verificação nesta etapa | Resultado |
| --- | --- |
| `npm run typecheck` | Exit 0: TypeScript do app e configuração/E2E, zero diagnósticos |
| `npm run lint` | Exit 0, oxlint |
| `npm run build` | Exit 0; tsc + Vite, 153 módulos transformados |
| `npm test` | **253 testes, 13 arquivos, todos aprovados**; 7 arquivos em lib (utilitários/API) e 6 de componentes/páginas/rotas, no mesmo runner Vitest/jsdom |
| `npm run test:e2e` com backend main pós-PR21 | **44 E2E reais aprovados**, projetos desktop e mobile, sem mocks, novos timeouts ou modificação de testes |
| Inspeção real complementar | 5 percursos, um por largura, passando por 14 estados cada; sem erros JS de página ou overflow horizontal medidos |
| Inspeção de feedback complementar | 1 percurso em 390 px; foco real, atraso controlado e respostas simuladas 429/503/vazio/rede; resultado separado da suite real |

Não foram encontradas falhas preexistentes nos comandos executados. Isso não invalida os problemas visuais detectados: os testes funcionais atuais não garantem cor computada ou foco desenhado. A mensagem do Vitest sobre custo de criação de ambientes jsdom é uma sugestão de performance do runner, não falha; não mudamos isolamento para ganhar tempo.

A linha de base de build é JS gzip 116,05 kB + CSS gzip 8,91 kB, sem contar fontes. Inicialmente exigir que PRs de tokens/layout não excedam aproximadamente 120 kB JS gzip e 10 kB CSS gzip, ou tragam justificativa/revisão explícita. Não somar todo arquivo de fonte emitido como download obrigatório; avaliar waterfall ao medir uma página de produção. Imagem futura exige dimensões/reserva de espaço, formato adequado, orçamento e teste de rede. Nesta etapa não há evidência para prometer LCP/INP/CLS específicos.

### Reprodução segura da inspeção

1. Usar os SHAs acima em diretórios isolados, dependências compatíveis existentes, sem copiar `.env` ou banco local. Registrar estado/hashes dos workspaces antes/depois.
2. No frontend isolado: executar os quatro comandos oficiais da tabela. Build/typecheck produzem artefatos ignorados; não incluí-los no commit.
3. Executar `E2E_BACKEND_PATH=<cópia backend main> E2E_BROWSER_CHANNEL=chrome npm run test:e2e`; usar `TMPDIR=/dev/shm` quando adequado. O runner existente cria cópias adicionais, portas dinâmicas, credenciais sintéticas, migrations somente no SQLite descartável e limpa os processos/arquivos ao terminar.
4. Em uma cópia adicional, a instrumentação visual percorreu manualmente via Playwright as cinco etapas públicas e confirmação; login, agenda vazia/do período, cancelamento aberto/fechado por Escape, catálogo, editor e calendário/diálogo. Nenhum script exploratório foi incorporado ao produto ou aos testes de regressão nesta PR.
5. Comparar imagens, dimensões e estilos computados. Identificar simulações separadamente; um 503 interceptado não comprova erro real do backend. Não publicar capturas de dados reais de clientes.

## 10. Critérios gerais de aceite e decisões pendentes

Antes de iniciar 11.2, a revisão deve aprovar direção de cor/tipografia, ordem das PRs e o foco mobile. Marca vetorial/fotografia não fornecidas; manter o monograma e fontes existentes é a proposta sem dependência externa. Os hex e exemplos desta seção são propostas, não novas regras de negócio.

Cada PR deve conter diff limitado, capturas antes/depois com dados sintéticos, descrição dos estados afetados, testes relevantes e risco residual. Sem falha em typecheck/lint/build/suite e sem regressão de cookies, sessão, CSRF, erros, política pública, cancelamento ou concorrência. Quando uma área mudar, reexecutar seus E2E reais; para componentes compartilhados e antes de integrar o conjunto, executar os 44.

Critérios visuais comuns: contraste/foco aprovados nos estados reais; zero overflow nos cinco tamanhos e textos longos; informações essenciais sem truncamento; loading/erro/sucesso/incerto claramente distintos; teclado e reduced motion respeitados; identidade consistente sem novos efeitos/dependências desnecessários. Sem alteração silenciosa de contratos, nenhuma informação pessoal em storage/URLs/logs ou screenshots públicas de produção.

A auditoria está pronta para revisão **como documentação**. O redesign continua não implementado; nenhuma etapa visual deve começar antes da aprovação técnica e visual desta proposta. Não houve merge ou deploy.

## 11. Revisão complementar com skills disponíveis

A instrução de verificar skills chegou **após** a publicação inicial desta auditoria (`ebeed1c`). Não houve uso de skills especializadas na execução inicial; os testes e capturas anteriores foram realizados diretamente com as ferramentas e scripts existentes. Esta seção registra apenas a revisão complementar, sem atribuição retroativa.

O [inventário de skills e sua aplicabilidade](premium-redesign-skills.md) distingue 15 skills anunciadas na sessão de 37 arquivos SKILL.md encontrados localmente. Não foi encontrada skill dedicada a frontend-design, React, WCAG/acessibilidade, responsividade, performance ou Playwright. A existência de um template no cache não demonstra que seu fluxo ou ferramenta estejam habilitados.

**Referência efetivamente aplicada:** orientações de design da skill `sites:sites`, com seu SKILL.md, a referência `presentation-led.md` e o guia de preview local. O fluxo de registro, construção e publicação de Sites não foi executado: esta tarefa é auditoria documental de um repositório existente, sem redesign ou deploy. As partes aplicadas priorizam a tarefa do visitante, identidade existente, legibilidade, layout responsivo, ausência de conteúdo inventado e limites de escopo.

Essa checagem refinou a proposta: canvas neutro `#F5F6F8` já existente no produto, em vez de introduzir um fundo bege genérico; recomendação de implementar a escala em rem com corpo equivalente a 16 px e labels a 14 px; controles sem setas decorativas e select nativo preservado; conteúdo editorial sem repetição de pitches ou capacidades fictícias. O contraste texto/canvas foi recalculado. Não cria uma landing extra antes do agendamento nem converte o produto em um Site hospedado por plugin.

`visualize` e `artifact-template-design-report` foram lidas para avaliar aplicabilidade, mas não utilizadas: o pedido exige Markdown versionado com evidências, não um visual interativo em conversa nem um documento baseado naquele template. A revisão não gerou imagens artificiais nem instalou novas skills. Playwright, React e as referências W3C são ferramentas/fontes, não skills locais especializadas.

A checagem é documental: não há nova execução atribuída de navegador, medição de UI ou suite de testes nesta revisão. Os 253 testes e 44 E2E aprovados continuam sendo evidência da linha de base original, cujo código permanece inalterado.
