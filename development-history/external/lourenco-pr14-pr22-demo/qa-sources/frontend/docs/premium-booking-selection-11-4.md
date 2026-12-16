# Etapa 11.4 — Refinamento de serviço, data e horário

## Base, escopo e diagnóstico

Base conferida: `origin/main` exatamente em `6ebb9a5bce5a0b5960baf1c335608f36f8cfbfaf`, merge da PR #12. Implementação na branch `feat/premium-booking-selection-11-4`, em worktree novo e isolado. Os worktrees preexistentes permaneceram preservados.

A base já tinha radios nativos, estados de feedback, tokens e um shell compacto. Em 320 px, porém, o nome e a descrição do serviço dividiam espaço com o preço na lateral, estreitando a leitura. Os cinco passos ocupavam uma linha com labels densos; os horários tinham altura de 50 px; o input de data dependia do locale do browser para apresentar o valor, sem um contexto brasileiro explícito associado ao controle. A seleção usava somente a borda dourada e o fundo suave.

Esta entrega limita a produção a `src/pages/PublicPage.tsx` e `src/index.css`. Acrescenta `src/pages/BookingSelection.test.tsx`, `e2e/booking-selection.e2e.ts`, este documento e evidências em `docs/evidence/selection-11-4/`. Nenhuma dependência, imagem ou fonte de runtime foi adicionada.

## Decisões de apresentação

### Serviço

Nome e preço compõem uma mesma linha editorial em telas amplas e ficam empilhados nas estreitas; a descrição vem abaixo, com line-height confortável e quebra de textos extensos. O preço utiliza os dados da API e o formatador existente, com números tabulares. O catálogo continua em coluna única, evitando comprimir serviços extensos em uma grade de cards.

A seleção combina o radio marcado, fundo suave existente e borda/inset marinho. O hover usa o token secondary, apenas quando não selecionado/desabilitado. O foco por teclado evidencia o label inteiro e mantém o outline do radio; não há botões, ações ou elementos interativos dentro do label além do próprio input. Os radios continuam nativos, com o mesmo name, seleção única e `flow.chooseService`. Não se implementou estado paralelo.

Não se inventaram serviços indisponíveis, categorias ou durações. O catálogo público real já retorna serviços disponíveis. A regra CSS de input desabilitado respeita o estado nativo existente, sem introduzir nova regra de negócio.

### Data

Mantém-se o `FormField type="date"`, com value, min, max, required, loading e callback originais. Reutiliza-se a API hint do componente para associar o período recebido; `aria-describedby` inclui também contexto da data escolhida e timezone. Um texto separado exibe DD/MM/AAAA usando exclusivamente `formatDate` existente, sem converter a data para UTC. Sem valor, mostra uma instrução curta.

O controle tem altura mínima de 56 px e largura confortável; seu estilo usa o ID já existente dentro do wrapper específico para prevalecer sobre a regra global de inputs sem alterá-la. Não se implementou calendário próprio, disponibilidade local ou janela fixa de dias. A política continua sendo descoberta/revalidada pelo hook e pelo backend.

### Horários

A grade usa auto-fit e largura mínima em rem, com fallback para a largura total. Nas fixtures de seis horários: duas colunas em 320/360/390 px e quatro em 768/1440 px. Um único horário ocupa a linha; uma lista longa continua na ordem retornada, sem categorias, grupos temporais ou opções inventadas.

Cada label tem ao menos 56 px de altura. O radio, a identidade `startsAtMinute`, `flow.setSlot`, formatação e aviso de confirmação permanecem. Seleção e foco seguem o mesmo padrão do serviço. O estado vazio recebe uma superfície discreta para destacar a orientação de escolher outro dia, preservando seu texto e role status. Loading, erros e bloqueio de atualização continuam controlados pelos mesmos estados.

### Progresso

Até 480 px, uma composição flexível exibe três etapas na primeira linha e duas na segunda, com todos os nomes por extenso. Em fonte ampliada, a base em rem permite reduzir o número de colunas sem cortar nomes ou impor rolagem horizontal. Em telas maiores, permanece a composição de cinco colunas.

Isso troca densidade por legibilidade: nas três larguras mobile de teste, o indicador passa de 77,2 para 104 px, acréscimo de 26,8 px. Não se apresenta essa mudança como redução de altura. A primeira opção e o CTA do serviço ainda cabem no viewport de 900 px da fixture. Os controles medem pelo menos 48 px de altura no mobile; ordem DOM, cinco nomes, etapa atual, marca de concluída, disabled e `flow.back` não mudam. Etapas futuras continuam sem acesso.

## Preservação funcional

Hooks, cliente HTTP, utilitários de negócio, App/rotas, shell 11.3, Button, FormField, Feedback, BookingSummary e componentes administrativos permanecem iguais à base. Na página, não mudaram as chamadas chooseService/chooseDate/setSlot, guardas de submit/avanço, handlers, efeitos ou renderização dos passos 4 e 5. Apenas o indicador compartilhado também se aplica a esses passos.

Não há login de clientes, autenticação nova, alterações em cookies/CSRF, API, política, cálculo de preço, disponibilidade, telefone, Retry-After, concorrência, proteção de duplicação ou resultado incerto. Não se modificaram backend, migrations, `.env`, bancos, lockfile ou configurações locais. A tabela de preservação do runner usa somente os ambientes descartáveis; uma comparação adicional de hashes e Git confere também os repositórios originais.

## Auditoria real e comparação

Protocolo antes/depois idêntico: Chrome do sistema, timezone America/Sao_Paulo, viewport de cada largura com 900 px de altura, fixture real do runner, aguardar fonts.ready, scroll instantâneo ao topo, getBoundingClientRect e computed styles, screenshots full-page sem retoque. Estados: serviço sem seleção, serviço selecionado, data, horários, horário selecionado, sem horários, 429 e 503. Foram capturados 40 estados antes e 40 depois.

Catálogo, política e horários dos estados normais vêm do backend descartável. O vazio de horários é um GET real interceptado, conservando o contrato e substituindo slots por lista vazia. 429/503 nas capturas são respostas de catálogo interceptadas. Os testes permanentes complementam com loading e falhas de horários. Tudo usa nomes, telefones e serviços sintéticos. Capturas não usam contas ou credenciais reais.

[Dados completos das medições](evidence/selection-11-4/measurements.json), incluindo retângulos, cores, contagem de opções e erros por estado. Nos 80 estados, scrollWidth coincide com a largura e não foram registrados erros JavaScript. Os PNGs selecionados são 25 arquivos, aproximadamente 1,61 MB; não se versionam banco, logs, cookies, tokens, credenciais ou traces.

### Layout e alvos

| Viewport | Progresso antes → depois | Y do CTA serviço antes → depois | Altura do input de data antes → depois | Menor largura × altura dos horários depois |
| --- | ---: | ---: | ---: | ---: |
| 320 × 900 | 77,2 → 104 px | 657,5 → 674,6 px | 50 → 56 px | 123 × 56 px |
| 360 × 900 | 77,2 → 104 px | 615,5 → 674,6 px | 50 → 56 px | 143 × 56 px |
| 390 × 900 | 77,2 → 104 px | 615,5 → 652,2 px | 50 → 56 px | 158 × 56 px |
| 768 × 900 | 64 → 64 px | 575,7 → 576,1 px | 50 → 56 px | 140,5 × 56 px |
| 1440 × 900 | 64 → 64 px | 592,3 → 592,7 px | 50 → 56 px | 142,5 × 56 px |

Em 320 px, o primeiro serviço começa em Y=430,3 e mede 258 × 137,3 px. CTA da data em Y=843,6; CTA de horários em Y=860,2 (48 px de altura, requer pequena rolagem nesse viewport). Não se promete ausência de rolagem vertical: catálogo extenso, dados reais e fonte ampliada naturalmente aumentam a página. O alvo de toque dos radios é o label completo, não apenas o disco nativo de 20 px.

Estas são medidas de layout, **não Core Web Vitals**. Sem medição de LCP, INP ou CLS.

### Contraste

Razões calculadas pela luminância relativa sRGB dos tokens efetivamente aplicados e verificadas no navegador para os estados selecionados:

| Par de cores | Razão |
| --- | ---: |
| Texto principal / branco | 14,97:1 |
| Descrição / branco | 6,22:1 |
| Texto principal / fundo selecionado | 14,12:1 |
| Descrição / fundo selecionado | 5,87:1 |
| Borda marinho / fundo selecionado | 15,17:1 |
| Borda input / branco | 3,57:1 |
| Foco ring / branco | 5,35:1 |

A borda cinza suave dos labels não selecionados tem 1,61:1 sobre branco; é uma delimitação complementar ao radio nativo, não o único indicador de controle. A seleção não depende apenas da cor: inclui radio marcado, contorno e destaque de peso no horário. O contraste interno do desenho nativo do radio depende do navegador e não foi certificado por essa medição. Não se declara conformidade WCAG integral.

### Evidências antes/depois

Oito estados em 320 px:

| Estado | Antes | Depois |
| --- | --- | --- |
| Serviço | [Antes](evidence/selection-11-4/320-service-before.png) | [Depois](evidence/selection-11-4/320-service-after.png) |
| Serviço selecionado | [Antes](evidence/selection-11-4/320-service-selected-before.png) | [Depois](evidence/selection-11-4/320-service-selected-after.png) |
| Data | [Antes](evidence/selection-11-4/320-date-before.png) | [Depois](evidence/selection-11-4/320-date-after.png) |
| Horários disponíveis | [Antes](evidence/selection-11-4/320-slots-before.png) | [Depois](evidence/selection-11-4/320-slots-after.png) |
| Horário selecionado | [Antes](evidence/selection-11-4/320-slot-selected-before.png) | [Depois](evidence/selection-11-4/320-slot-selected-after.png) |
| Sem horários | [Antes](evidence/selection-11-4/320-no-slots-before.png) | [Depois](evidence/selection-11-4/320-no-slots-after.png) |
| HTTP 429 | [Antes](evidence/selection-11-4/320-error-429-before.png) | [Depois](evidence/selection-11-4/320-error-429-after.png) |
| HTTP 503 | [Antes](evidence/selection-11-4/320-error-503-before.png) | [Depois](evidence/selection-11-4/320-error-503-after.png) |

Comparações desktop:

| Estado | Antes, 1440 px | Depois, 1440 px |
| --- | --- | --- |
| Serviço selecionado | [Antes](evidence/selection-11-4/1440-service-selected-before.png) | [Depois](evidence/selection-11-4/1440-service-selected-after.png) |
| Data | [Antes](evidence/selection-11-4/1440-date-before.png) | [Depois](evidence/selection-11-4/1440-date-after.png) |
| Horário selecionado | [Antes](evidence/selection-11-4/1440-slot-selected-before.png) | [Depois](evidence/selection-11-4/1440-slot-selected-after.png) |

Outras larguras: [360 px](evidence/selection-11-4/360-slot-selected-after.png), [390 px](evidence/selection-11-4/390-slot-selected-after.png), [768 px](evidence/selection-11-4/768-slot-selected-after.png).

![Serviço selecionado em 320 px](evidence/selection-11-4/320-service-selected-after.png)

![Data contextualizada em 320 px](evidence/selection-11-4/320-date-after.png)

![Horários selecionáveis em desktop](evidence/selection-11-4/1440-slot-selected-after.png)

## Testes e estados exercitados

Novos testes de componente (12 casos): seleção única e sem ações aninhadas nos labels; preços/descrições; associação do período, timezone e data brasileira ao input; loading sem período inventado; atualização de limites sem apagar a data; lista de um/dois/dez horários; guardas do progresso e retorno; invalidação por troca de data ou serviço; vazio sem opções inventadas; 429/503 de horários e Retry-After.

Novos cenários de navegador (dois casos em cada projeto):

- Cinco larguras, catálogo sintético com mais de um serviço e texto longo (incluindo trecho sem espaços), hover, ArrowDown/ArrowUp em serviços, foco no label, seleção de horários com Space/ArrowRight, contraste computado, alvos, ausência de overflow, fonte raiz a 200% nos três passos, nomes do progresso sem clipping, retorno e invalidação. Só o GET do catálogo é ampliado; o serviço fictício não é enviado em POST. Não se passa a aceitar IDs fictícios em produção.
- Contexto com hasTouch e taps reais nos labels; política e horários com atraso controlado; limites associados; lista com um horário e vazia; falha de rede e 429, sem liberar avanço indevido.

A suíte anterior permanece intacta: catálogo vazio/loading/429/503, datas inválidas/fora da política, troca rápida de data e respostas antigas, revisão e confirmação real com SQLite, resultado incerto após commit sem reenvio, cookies/CSRF, autenticação e autorização administrativas, serviços, calendário, cancelamento e concorrência.

A virada de dia em São Paulo continua coberta por `PublicBookingPolicy.test.tsx`, com relógio controlado e evento de retomada/foco; não se esperou meia-noite real. Textos e interações de calendário nativo continuam sujeitos ao locale do navegador; por isso o contexto textual em DD/MM/AAAA é independente da representação interna do input.

### Checks da entrega inicial (`65bffb2`)

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Aprovado, incluindo testes E2E |
| `npm run lint` | Aprovado |
| `npm run test` | 292 testes aprovados em 16 arquivos: 280 anteriores + 12 novos |
| `npm run build` | Aprovado |
| `npm run test:e2e` | 54 execuções aprovadas (27 desktop + 27 mobile), em 3,9 minutos; isolamento preservado |

As execuções temporárias da auditoria (cinco casos antes e cinco depois, oito estados cada) são evidência adicional, não somadas à suíte permanente. Os dois novos cenários desktop também passaram isoladamente antes da regressão completa. Não foram removidas assertions ou aumentados timeouts.

As verificações encontraram e resolveram: relógio da nova fixture incompatível com sua política; reflow do indicador com fonte a 200%; prioridade CSS da altura do campo de data. As medições de contraste aguardam explicitamente o estilo selecionado renderizado, em vez de medir fundo transparente durante a atualização visual. Uma execução completa já falhada foi interrompida e descartada, com limpeza confirmada, antes de repetir do início. Esses problemas não foram classificados como falhas preexistentes nem ocultados por alteração de regra de negócio.

Execução local com a infraestrutura existente:

```sh
npm run typecheck
npm run lint
npm run test
npm run build
TMPDIR=/dev/shm E2E_BACKEND_PATH=/tmp/lourenco-premium-backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e
```

O caminho do exemplo aponta à cópia descartável preparada neste ambiente, HEAD `de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9`; não é caminho obrigatório para outros ambientes. O runner copia frontend/backend, usa SQLite exclusivo, credenciais sintéticas e encerra os processos. Nenhuma migration foi executada no banco original. Ver [instruções de integração real](real-e2e-integration.md).

## Bundle

Builds da base e da implementação com as mesmas dependências:

| Asset | Antes | Depois | Delta |
| --- | ---: | ---: | ---: |
| JS | 366,12 kB | 366,48 kB | +0,36 kB |
| JS gzip | 115,74 kB | 115,80 kB | +0,06 kB |
| CSS | 39,28 kB | 40,81 kB | +1,53 kB |
| CSS gzip | 8,75 kB | 9,02 kB | +0,27 kB |

Valores arredondados do Vite. Fontes e HTML mantêm os tamanhos; evidências de documentação não integram runtime. Nenhuma conclusão de performance é inferida dessas posições/tamanhos.

## Revisão da apresentação da data nativa — PR #13

Investigação iniciada com branch `feat/premium-booking-selection-11-4` limpa, HEAD e ref remota exatamente em `65bffb22962693d2fe75520ede7c90520273622b`. Nenhum arquivo de produção foi alterado nesta revisão.

**Diagnóstico: apresentação dependente do idioma do navegador, sem troca de dia e mês nos dados.** A captura original `320-date-after.png` mostrava 12/06/2026 porque o controle nativo era desenhado em mês/dia. Seu valor ISO era `2026-12-06`, e o texto auxiliar usava corretamente `06/12/2026`. O HTML já declarava `lang="pt-BR"`; a configuração Playwright fixava o timezone, mas não o locale nem o idioma de UI do processo Chrome.

A reprodução controlada comparou `en-US` e `pt-BR`, sempre com America/Sao_Paulo. Neste Chrome/Linux, só `locale: 'pt-BR'` alterou navigator.language e Intl, mas o widget nativo continuou MM/DD/YYYY. `--lang=pt-BR` sozinho também não mudou sua apresentação. O ajuste mínimo comprovado foi `LANGUAGE=pt_BR` no ambiente **do processo de navegador lançado pelo Playwright**, combinado ao locale pt-BR do contexto. Não se altera idioma do sistema operacional, servidor, ambiente de produção ou `.env`.

Em ambos os idiomas de contexto, as duas datas verificadas mantiveram o mesmo valor e query:

| Caso | UI nativa original / contexto pt-BR sem idioma do processo | UI após ajuste do Chrome | Input value / query GET / POST localDate / SQLite local_date | Texto auxiliar |
| --- | --- | --- | --- | --- |
| 6 de dezembro | 12/06/2026 | 06/12/2026 | `2026-12-06` | Data escolhida: 06/12/2026 |
| 16 de dezembro | 12/16/2026 | 16/12/2026 | `2026-12-16` | Data escolhida: 16/12/2026 |

Os valores de input/query e os metadados dos contextos estão em [date-locale-diagnosis.json](evidence/selection-11-4/date-locale-diagnosis.json). As capturas foram inspecionadas visualmente, pois o desenho interno do input date não é texto DOM comum. Não se inferiu sua apresentação a partir de input.value ou navigator.language.

### Ajuste e regressão

- `playwright.config.ts`: locale pt-BR e LANGUAGE pt_BR no lançamento, preservando o timezone America/Sao_Paulo. É somente configuração de testes/capturas.
- `e2e/booking-selection.e2e.ts`: contexto manual de toque também explicita pt-BR. Novo caso compara input ISO, texto DD/MM/AAAA, query GET, payload POST real, resposta 201 e data persistida em SQLite isolado. Confere navigator.language, Intl locale/timezone e document.documentElement.lang. Usa dois dias dentro da política real da API: prioriza 6 e 16; quando não disponíveis no horizonte, escolhe outro dia ambíguo e outro maior que 12. Não fixa datas que tornarão o teste inválido com o tempo.
- Documento e duas novas capturas pt-BR, mantendo as evidências originais como histórico da auditoria. Nenhuma mudança em PublicPage, CSS, hooks, API, contratos, input nativo, regra de datas ou conversão para UTC.

No contexto corrigido: navigator.language=`pt-BR`, Intl locale=`pt-BR`, timezone=`America/Sao_Paulo` e document lang=`pt-BR`. Ambos os POSTs foram confirmados pelo backend e conferidos em SQLite descartável. Isso comprova que a diferença visual original não representava seleção de junho em vez de dezembro.

Capturas atualizadas, 320 × 900, com somente dados sintéticos:

![6 de dezembro com navegador pt-BR](evidence/selection-11-4/320-date-pt-BR-2026-12-06.png)

![16 de dezembro com navegador pt-BR](evidence/selection-11-4/320-date-pt-BR-2026-12-16.png)

A aparência do controle nativo ainda pode variar conforme navegador, sistema e preferências do usuário. O HTML lang e o texto brasileiro ajudam a leitura, mas não são uma garantia universal do formato da UI nativa. Não se introduz calendário customizado nem máscara que substitua o controle.

### Validações desta revisão

- Reprodução isolada: três experimentos de locale/idioma aprovados; diferenças de apresentação verificadas nas imagens, valor e query sem alteração.
- Novo caso pt-BR executado isoladamente com sucesso, incluindo dois POSTs reais e persistência.
- Typecheck e lint aprovados; lint mantém os dois avisos de Fast Refresh preexistentes em button.tsx e DesignFoundationPreview.tsx, sem alterações nesses arquivos.
- 292 testes de componentes aprovados em 16 arquivos.
- Build aprovado e bundle idêntico ao da entrega inicial: JS 366,48 kB / gzip 115,80 kB; CSS 40,81 kB / gzip 9,02 kB.
- Regressão E2E completa: 56 execuções aprovadas (28 desktop + 28 mobile), em 4,1 minutos. O caso final de datas também passou separadamente nos dois projetos (2 execuções), sem somá-las às 56 da suíte.
- Runner e verificação adicional de hashes/Git preservam backend, `.env`, bancos, lockfiles, arquivos locais e worktrees anteriores. Sem migrations em banco real, merge ou deploy.

## Skills, limites e próximos passos

A descoberta local com `rg --files --hidden --no-ignore` encontrou 37 SKILL.md nos diretórios de skills e cache de plugins, além das 15 skills anunciadas na sessão; inventário de referência em [premium-redesign-skills.md](premium-redesign-skills.md). Não se encontrou skill específica de React, frontend-design, acessibilidade ou Playwright, nem se instalou qualquer skill.

**Sites** foi efetivamente utilizada: leitura do SKILL.md e referência de preview local; orientou hierarquia da tarefa, texto legível, consistência com a marca, layout responsivo, escopo contido e acabamento verificado em navegador. Sem workflow de hosting/publicação. As outras skills não eram necessárias. Playwright é a ferramenta existente do projeto, não uma skill alegada.

Limitações e riscos restantes:

- Chrome real com viewport mobile e toque emulado, não aparelho físico; sem validação Safari/iOS, Firefox ou WebKit neste ambiente. Fonte raiz a 200% não equivale a zoom nativo nem cobertura de 400%.
- Sem auditoria integral com leitor de tela ou avaliação WCAG completa. Forçar cores/alto contraste do sistema não recebeu uma nova auditoria nesta etapa; as regras da fundação permanecem preservadas.
- O controle date continua nativo: o locale pode mostrar mês/dia; o novo contexto brasileiro explícito não modifica seu formato interno ISO ou timezone.
- Maior legibilidade aumenta a altura do progresso em mobile e exige rolagem em listas extensas; não se oculta informação para obter uma página artificialmente curta.
- Os dados da API e suas rejeições continuam sendo a autoridade. A UI não confirma disponibilidade futura antes do POST.
- Etapa 11.5 recomendada: refinar visualmente dados do cliente, revisão e confirmação, mantendo privacidade, mensagens de incerteza, foco e proteção contra reenvio. Administração e autenticação permanecem fora desse refinamento.

Entrega destinada à revisão técnica e visual independente, sem merge, deploy ou declaração de prontidão para produção.
