# Estabilização da consulta de bloqueios, foco e reflow

## Causas reproduzidas antes da implementação

A investigação foi feita em worktrees, servidores e SQLite temporários próprios, sem acessar a demonstração em uso pelo proprietário.

| Problema | Causa e evidência |
| --- | --- |
| Consulta de data leva a página ao topo | `consult()` chamava a recarga completa. `useAdminSchedule.load()` executava `setData(null)` antes do GET, desmontando a semana e os resultados. Desktop: altura caiu de 2.004 para 1.000 px e scrollY de 939 para 0. Mobile: de 3.095 para 855 px, com scrollY de 1.799 para 11 durante a leitura. Scroll anchoring podia restaurar a posição no fim, mas não evitava o salto intermediário. |
| A01 — Clientes a 200% | Os cartões `.home-stat` são itens diretos do flex-wrap em Clientes. `height:100%` fazia cartões ultrapassarem o contêiner em linhas múltiplas, cobrindo busca/lista. |
| A03 — Foco sob a navegação | O scroll nativo por Tab considera o viewport, mas não a área ocupada pela barra inferior fixa. Outline visível e ausência de overflow não garantiam campo desobstruído. |
| A04 — Revisão pública estreita | Linhas flex de rótulo/valor continuavam em duas colunas mesmo com pouco espaço de texto, fragmentando valores, datas e contatos. |

Os testes U2/U5/U6 também foram executados contra a main de referência, sem estas correções: os três reprovaram, conforme esperado. A reprodução de consulta com resposta lenta capturou montagem, altura e posição antes/durante/depois. Não foi atribuída a causa simplesmente à ausência de scrollIntoView.

## Alterações de comportamento

### Consulta e recarga

- **Consultar data:** GET apenas de `/api/admin/calendar-exceptions`, com `from=to=data`. Mantém o formulário semanal montado e seu rascunho. O rascunho excepcional exige consentimento antes de descarte.
- A data digitada é separada da data confirmada. Registros e formulário de alteração não passam a representar a nova data antes de resposta válida e ETag. Escrita fica bloqueada durante a leitura ou quando a seleção ainda não foi consultada.
- Carregamento, sucesso e erro são apresentados na própria seção de datas. Resultado recebe foco sem rolagem nativa desnecessária; somente quando está fora da área útil há reposicionamento para revelar o resultado ou o erro.
- **Recarregar calendário:** lê semana e data já confirmada. Pode recuperar uma revisão desatualizada ou resultado incerto; não serve para consultar a data ainda não confirmada do campo.
- Campos anteriores não somem durante uma leitura. Após falha de escrita/conflito, continuam visíveis e desabilitados, com aviso de que podem estar desatualizados. **Atualizar dados e conferir** oferece reconciliação completa no próprio contexto das datas.
- Leituras têm prazo de 20 segundos; abort e geração descartam respostas antigas. A leitura irmã de Promise.all é cancelada se a outra falhar. A data/ETag são atualizados juntos somente após validação.
- 401/403 de autorização removem dados privados; 403 CSRF/419 não se tornam logout indevido. 422 permite correção; 429 respeita Retry-After. Falha de rede em leitura permite nova consulta; uma escrita de resultado incerto nunca é reenviada automaticamente.

### Reflow e foco

- A01: `height:auto` somente nos cartões que são itens diretos do resumo de Clientes. Não há altura fixa maior, corte por overflow ou redução de fonte.
- A03: `useAdminFocusVisibility` considera o retângulo do controle, a barra fixa e, quando disponível, o visualViewport. Após o foco nativo, revela o controle apenas se necessário. Ignora a própria navegação e diálogos no top layer, cancela o frame anterior e limpa o frame ao desmontar. O diálogo de calendário transfere/devolve foco com preventScroll; seu fundo não é rolado desnecessariamente.
- A04: container query de 24rem troca a revisão por uma coluna quando o espaço de texto é restrito, inclusive com fonte ampliada. Valores e contratos não mudam. Espaço amplo mantém a apresentação em duas colunas.

## Regras preservadas

Nenhum endpoint, schema, migration, autenticação ou regra de calendário foi alterado. `apiFetch`, cookies, CSRF, ETag/If-Match, proteção transacional de reservas, snapshots, timezone America/Sao_Paulo e política pública continuam sendo os existentes. Datas continuam strings locais; a correção não as converte para UTC. A consulta é leitura, não aplica bloqueio nem cancela reserva.

O hook mantém trava síncrona contra duplicação de escrita. A reconciliação completa precisa ser bem-sucedida para liberar outra alteração após resultado incerto. Os testes que antes esperavam campos desmontados passaram a exigir campos **visíveis mas efetivamente desabilitados**, inclusive por fieldset, mantendo as verificações de rollback e de uma única escrita. T3 agora aceita explicitamente a confirmação de descarte antes de recarregar um rascunho preservado.

O guard de navegação anterior e sua dependência de history.state.idx/ordem do BrowserRouter não foram alterados nesta correção. Sua regressão R3 permanece na suíte.

## Regressões e reprodução

| Suíte | Cobertura adicionada |
| --- | --- |
| Componentes | Semana montada e rascunho preservado em leitura lenta; data confirmada versus digitada; registros existentes/vazios; consentimento de descarte; 401/403, rede/503, 419 e 429; timeout; respostas antigas; data inválida; ETag ausente; reconciliação contextual sem nova escrita. |
| U1 | GET real de data com atraso controlado, sem GET da semana nem escrita; altura/scroll estáveis, foco e registros reais, consulta vazia subsequente. |
| U2 | Interseção vertical dos cartões de Clientes, busca e lista em cinco larguras e duas fontes. |
| U3 | Falhas de transporte e respostas 503/429 injetadas, com erro contextual e recuperação por Consultar data. Os headers de CORS/Retry-After da interceptação são explícitos. |
| U4 | Expiração e revogação reais da sessão/papel no banco temporário; a próxima consulta de data recebe 401/403 e limpa a UI. |
| U5 | Coordenadas reais de 60 focos por projeto, comparadas ao viewport/barra, em 320/360/390/768/1440 e 100%/200%; modal com fundo estável e retorno de foco. |
| U6 | Revisão pública legível/empilhada em espaço restrito e preservação dos textos/valores, sem criar reserva. |

T1–T6 continuam exercitando bloqueio de dia/hora, liberação, preservação de reservas, conflitos e concorrência com banco real descartável. A suíte completa mantém os demais fluxos administrativos/públicos e concordância da oferta.

```bash
npm test
npm run typecheck
npm run lint
npm run build
TMPDIR=/dev/shm E2E_BACKEND_PATH=/caminho/do/backend-isolado E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop
TMPDIR=/dev/shm E2E_BACKEND_PATH=/caminho/do/backend-isolado E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=mobile
```

Rodar os projetos sequencialmente e preservar test-results/playwright-report entre execuções se ambos forem necessários. O runner cria cópias e bancos novos; não apontar a execução para a demonstração protegida. Capturas e medições estão nos anexos JSON/PNG do relatório Playwright local, não em arquivos do banco ou no commit. Testes de componentes usam mocks; U3 injeta falhas; os demais cenários reais usam HTTP/Lucid/SQLite descartáveis. Atrasar uma resposta em U1 não substitui seu conteúdo.

A retomada em 14/12 também identificou duas falhas na instrumentação, sem novo defeito de produção: o clique automatizado revelava o botão sob a barra antes do submit (374 px); a consulta manteve scroll/altura estáveis a partir do envio. U1 registra a posição no submit nativo e continua exigindo estabilidade durante a leitura, identidade do formulário e resultado visível. R2 somava uma reserva de seta ao espaço de texto já calculado, mesmo com `appearance:none` e sem imagem de fundo efetivamente renderizada. A medição agora usa os estilos computados e o texto completo de Segunda-feira, independentemente do dia da fixture; a mesma medição passou no seletor original. Nenhum ajuste CSS de seletor foi mantido. Essas correções de medição não removem verificações de overflow, texto, campos, ações ou foco.

## Resultados locais — 14/12/2026

395 testes frontend em 21 arquivos; 151 testes unitários e 244 funcionais backend; 94 E2E (47 desktop + 47 mobile), todos aprovados, sem cenários pulados ou flaky na rodada final. Typecheck, lint e build de ambos passaram; o lint frontend mantém dois avisos Fast Refresh preexistentes. R1 mede 50 combinações administrativas por projeto; U2/U5/U6 e R2 acrescentam as verificações específicas. Foram medidos 60 focos por projeto de navegador.

Desktop durante a consulta: altura 2.107 px e scrollY 540 px, sem alteração entre envio e carregamento; nenhum GET semanal, escrita ou prompt foi disparado. A consulta preservou o nó DOM e o rascunho semanal. No mobile, a posição é comparada ao submit nativo, distinguindo a revelação prévia do botão pelo navegador da estabilidade durante o GET. Evidências PNG/JSON antes/depois foram preservadas fora do repositório, nos relatórios locais desta execução; capturas foram inspecionadas além das asserções automáticas.

## Auditoria de dependências — sem atualização nesta PR

Triagem de 14/12/2026, usando npm audit, npm audit --omit=dev, npm explain e o lockfile. Pacotes/lockfiles não foram alterados e não foi usado npm audit fix.

| Projeto | Versões e cadeias observadas | Classificação |
| --- | --- | --- |
| Ambos | cross-spawn 7.0.6 | Alerta crítico transitivo. Também aparece com --omit=dev; não pode ser descartado como pacote exclusivamente dev. |
| Backend | @adonisjs/core → assembler → execa 9.6.1 → cross-spawn; também ESLint → cross-spawn | Há caminho por dependência declarada de produção e ferramentas de desenvolvimento. |
| Frontend | shadcn 4.23.0 → execa 9.6.1; shadcn → dotenvx → execa 5.1.1 → cross-spawn | shadcn está em dependencies. O frontend importa seu CSS para o build; não foi encontrado import do CLI/cross-spawn no código React de runtime. |
| Backend | minimatch 11.0.9; também há 3.1.5 no lockfile | Alerta baixo no audit; relacionar a instância afetada ao uso, sem tratar todas as versões como vulneráveis ao mesmo aviso. |
| Frontend | minimatch 10.2.6, ts-morph 26.0.0, @ts-morph/common 0.27.0, shadcn 4.23.0 | Quatro alertas moderados, incluindo propagação pela cadeia. Não equivalem a quatro falhas independentes demonstradas no navegador. |

Contagem: backend um crítico e um baixo; frontend um crítico e quatro moderados, também no filtro de produção.

Os avisos críticos de cross-spawn descrevem injeção de comandos/argumentos em Windows, incluindo arquivos batch/shims e argumentos com caracteres especiais. O parser instalado tem ramo específico para win32/cmd.exe; esta validação é Linux. Não foi demonstrada exploração HTTP nem envio de parâmetros públicos a spawn nos endpoints examinados. Isso **não** elimina o risco em Windows, ferramentas de CI ou outros consumidores da biblioteca. Referências: [batch files](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [argument injection](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [command/path](https://github.com/advisories/GHSA-w3gc-668g-rf8f).

Os avisos de minimatch diferem entre os projetos: no frontend incluem amplificação de globparts (negação de serviço) e correspondência incorreta de literais escapados; no backend, evasão da ponderação de chaves no cache compartilhado. A busca no código React/scripts e em app/start/config do backend não encontrou imports diretos dessas bibliotecas. Não foi demonstrado que uma entrada HTTP controle padrões glob nesses caminhos; é preciso revisar também os consumidores transitivos e as ferramentas antes de descartar aplicabilidade. Os avisos propagados por ts-morph/shadcn acompanham essa cadeia.

### Estratégia para uma PR separada

1. Confirmar ambientes-alvo e os caminhos que iniciam subprocessos com entradas não confiáveis; distinguir pacote instalado, código realmente executado e artefato do navegador.
2. Preferir atualização compatível dos pacotes que introduzem as versões afetadas; conferir a correção publicada e os ranges antes de escolher a versão. Evitar override global sem análise de compatibilidade.
3. Avaliar mover ferramentas CLI para devDependencies somente se a cadeia de build/produção permitir; o filtro --omit=dev, sozinho, não comprova essa separação.
4. Rever minimatch e as cadeias Adonis/shadcn/ts-morph com testes de generators/build e cenários de entrada aplicáveis, incluindo Windows onde pertinente.
5. Atualizar lockfiles apenas nessa PR autorizada e executar npm ci limpo, audit normal/produção, typecheck, lint, build e suítes completas. Registrar riscos residuais e não prometer segurança apenas por zerar a contagem.

## Limitações

Validação de navegador em Chrome, inclusive viewport mobile; dispositivos físicos, leitores de tela e outros motores são complementares. O histórico ainda depende do BrowserRouter instalado, como antes. Não houve correção de dependências, novos recursos de negócio, backend ou mudança de API. A demonstração em localhost:5195 e localhost:3355 ficou fora de qualquer requisição, execução de teste, alteração de arquivo/banco ou comando de gerenciamento desta etapa.
