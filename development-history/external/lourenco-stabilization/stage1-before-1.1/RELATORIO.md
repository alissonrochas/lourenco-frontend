# Estabilização das PRs frontend #14 e backend #22

Data: 03/12/2026. Relatório de engenharia; correções locais, sem commit, push, merge ou deploy.

## 1. Origem e preservação

| Repositório | PR / branch de origem | SHA inicial e HEAD final (sem commits) |
| --- | --- | --- |
| alissonrochas/lourenco-frontend | #14 / feat/admin-panel | `41bf8764da11703216b2e5dd19f16bb785218dbf` |
| alissonrochas/lourenco-backend | #22 / feat/admin-panel | `34171462fda2834104678d82b12a159ec2c95bc9` |

Os metadados das PRs foram consultados no GitHub e os HEADs foram buscados. As bases informadas pelas PRs são `e007882ab9c50d70de385dc7f0f5bd809f6ec708` (frontend) e `de1c8c8d11718cd7d295a2dbd827dcdceaf3b7b9` (backend). Não houve atualização de main.

Worktrees de correção:

- Frontend: `/home/sid/.local/share/lourenco-stabilization/frontend`, branch `fix/pr14-stabilization`.
- Backend: `/home/sid/.local/share/lourenco-stabilization/backend`, branch `fix/pr22-stabilization`.

A demonstração em `/home/sid/.local/share/lourenco-pr14-pr22-demo` e seus processos foram mantidos. Os repositórios principais em `/home/sid/Área de trabalho/Lourenço Barbearia` não receberam alterações de código, checkout ou descarte. O backend principal continua com seu lockfile modificado e `types/` não rastreado. Branches antigas foram preservadas. Dependências foram instaladas com `npm ci --no-audit --no-fund` em cada worktree de correção; nenhum lockfile foi editado.

`preservation-before.json` e `preservation-after.json`, neste diretório, registram HEAD/status/refs e hashes de ambientes, lockfiles, declaração local de tipos e bancos. A comparação preservou todos esses hashes, inclusive o banco da demonstração, e todos os refs locais anteriores. O runner E2E verifica novamente os arquivos-fonte protegidos antes/depois de cada execução.

## 2. Diagnóstico, classificação e correções

| Problema | Causa verificada | Classificação / gravidade | Correção |
| --- | --- | --- | --- |
| Consulta pública de nome por telefone | POST `/api/customers/lookup` consultava registros normalizados/legados e retornava `customer.name`. Telefone completo não comprova posse; CSRF e 20/IP/10min não legitimam divulgação. IPs diferentes contornam orçamento individual. | Produção / alta, bloqueador de privacidade | Nenhuma consulta a clientes; resposta constante `data.name: null` para telefones válidos. Formulário não chama mais o endpoint nem tenta preencher nomes. |
| Cadastro de cliente intermitente | O registro era concluído; a falha relatada era foco. A lista já podia estar montada enquanto o efeito passivo responsável por focar o título ainda não havia executado. A asserção encontrava `body` após desmontar o formulário. | Falha de sincronização de teste / média; não foi comprovada falha de gravação em produção | `useLayoutEffect` apenas na transição de foco. Asserção original mantida, sem espera adicional, force ou retry. |
| Menu de perfil intermitente | Durante a suíte completa reproduziu-se fechamento externo sem efeito: listener era instalado em efeito passivo, havendo intervalo entre montagem visível e instalação. Escape já era tratado no próprio elemento. | Falha de teste/interação antes do efeito / média; sem reprodução anterior em navegador real | Instalação/remoção do listener em `useLayoutEffect`, antes da primeira pintura. Sem mudança visual ou de logout. |
| Duas falhas da fundação visual | Checkbox/radio invisível usa `position:absolute; inset:0`, mas `.service-option` só recebia contêiner posicionado dentro de `.service-options`. A fixture do componente compartilhado não tinha esse ancestral; o input cobria outros controles e interceptava hover/cliques. | Falha da fixture decorrente de contenção CSS incompleta no componente compartilhado / média; não observada nos cards públicos que já tinham contêiner | `position:relative` na classe base `.service-option`. Sem clique forçado nem mudança das asserções de ponteiro/teclado. |
| Overflow de ~8 px em 320 px / fonte 200% | Largura intrínseca da marca em flex não podia diminuir, excedendo a área interna do cabeçalho. Troca da fonte local altera largura: medição controlada anterior chegou a 323 px, E2E real a 328 px. | Produção / média, responsividade/acessibilidade | Marca limitada à largura disponível, quebra entre elementos e texto ajustável sem esconder overflow. E2E espera `document.fonts.ready` antes de medir. |
| 12 calendários desativados | `test.skip(true)` em `schedule()` desativava T1–T6 nos dois projetos Playwright. A navegação aprovada trocou o acesso ao editor por Config. “Em desenvolvimento”. Não era falta de SQLite ou backend. | Lacuna de cobertura e limitação funcional documentada / média | Fixture HTML/React apenas de desenvolvimento monta o editor existente após sessão real. Reativados os mesmos cenários, preservando suas asserções, HTTP, CSRF, ETags e SQL. Nenhum novo item na navegação de produção. |
| Timeouts em validação paralela | Dois testes backend excederam 2 s com SQLite temporário no disco; outra execução frontend teve quatro timeouts de 5 s durante concorrência entre browser, backend e workers Vitest. Não houve divergência de valor nesses quatro casos. | Limitação de recursos/I/O observada; não apresentada como falha funcional corrigida | Execuções finais serializadas; temporários SQLite em `/dev/shm`, Vitest com dois workers. Não alterados timeouts, asserções ou testes de concorrência da aplicação. |

Uma primeira execução frontend neste ambiente passou 371/371; isso não foi usado para descartar a falha de foco anterior. Depois da correção, os testes de foco/menu foram repetidos em processos independentes. A estabilidade final está registrada na seção 5.

## 3. Segurança e compatibilidade

A resposta de compatibilidade mantém o envelope e o tipo nullable existentes: `{ "data": { "name": null } }`. Consumidores antigos que já tratavam “não encontrado” continuam permitindo digitar o nome. Consumidores que dependiam de nome preenchido precisam deixar de depender desse comportamento. Não há 404 diferente para cadastrado, flag de existência ou leitura de cliente para produzir a resposta. Validação de telefone continua gerando 422 apenas por formato. CSRF ausente continua 403; limite permanece 20/IP/10min com 429/Retry-After. Respostas 200/422/403/429 têm no-store nos testes pertinentes.

Nome/telefone continuam informados pelo visitante, sem conta. A vinculação de uma reserva a telefone já cadastrado não sobrescreve nome/telefone desse cadastro e o transformer público não devolve esses dados. A interface mantém disposição telefone/nome, autocomplete nativo, revisão, seleção múltipla e confirmação exclusivamente após 201 real. Foram substituídos quatro testes específicos do antigo autofill por uma regressão que comprova ausência de consulta mesmo após debounce, nome vazio, validação obrigatória e preservação do nome digitado. Os outros testes de erro/concorrência não foram removidos. A2 foi atualizado para esperar campo vazio numa segunda reserva, mantendo preço, duração, snapshots e rejeição de sobreposição.

Revisão das novas rotas:

- Rotas de gestão continuam no grupo `adminAuth`; sessão administrativa e papel são conferidos no backend. Usuários comuns, sessão expirada e papel revogado permanecem recusados nos testes.
- Escritas continuam protegidas pelo Shield/CSRF global e enviam cookies e `X-XSRF-TOKEN` pelo cliente existente. Sem exceção nova em métodos de escrita.
- Validadores VineJS, listas explícitas de campos e saída pública restrita permanecem. Reservas públicas não retornam cliente, telefone, sessão ou auditoria administrativa.
- GET de disponibilidade mantém seu pipeline sem sessão e o orçamento antes de trabalhos de estado; 200/422/429/503 com store instrumentado permanecem cobertos no backend.
- Limites, sessões, autenticação, regras de reservas, preço calculado no servidor e motor de disponibilidade não foram alterados.
- Não foi criado storage de contatos/tokens no navegador nem log/URL com dados pessoais. Erros públicos continuam JSON controlado; erros SQLite não são expostos.

Limites reais: sem verificação de posse, terceiros ainda podem tentar reservar usando telefone alheio. A cota por telefone e o rate limiting mitigam parte do abuso, mas não autenticam uma pessoa. Não foi implementado OTP, provedor, credencial, consentimento fictício ou integração externa. Reintroduzir consulta cadastral exige decisão de produto e autenticação/verificação adequada.

## 4. Banco de dados e concorrência

Todos os testes usaram SQLite em memória ou arquivo temporário sob diretório gerado pelo teste/runner. Não foram copiadas informações reais para fixtures nem executadas migrations em bancos habituais ou da demonstração.

A nova regressão usa o MigrationRunner real sobre as nove migrations anteriores, popula clientes, administrador, sessão, serviços, horários/intervalos/bloqueios e reservas antigas. Expõe as cinco migrations da PR22, aplica as cinco juntas e compara cada coluna original de cada registro, além de verificar backfill de `booking_services`, preço de 4500 e nome históricos. Valida chaves estrangeiras, reverte uma migration por vez, compara novamente os dados/esquema de origem e reaplica as cinco para testar recuperação.

Testes existentes mantidos verificam índices/sequence/foreign keys/triggers, rejeição de horários/preços/durações inválidos, múltiplos serviços com posição e snapshots, reversão recusada quando perderia duração nova ou vários serviços, rollback atômico e restauração da integridade. A criação adquire o writer lock antes das leituras decisivas; conflitos de ocupação e cota são transacionais e há barreira de unicidade/trigger. Foram executados testes de conexões SQLite independentes e dois contextos reais de navegador disputando o mesmo horário. Alterações do catálogo preservam os snapshots de reservas antigas.

Rollback não é restauração de backup: reverter colunas novas pode remover dados exclusivos delas (marcador de setup, ícone, conclusão), e reverter múltiplos serviços/durações incompatíveis é explicitamente recusado. Antes de rollback real, seria necessário backup consistente, parada/coordenação dos writers e plano de recuperação. Nenhuma operação desse tipo foi feita aqui. Não se certifica uma base real desconhecida com estes testes sintéticos.

## 5. Validações reais

| Verificação | Antes / intermediários preservados | Final |
| --- | --- | --- |
| Frontend Vitest | 371/371 nesta linha de base; demonstração anterior 370/371 com foco; intermediário reproduziu menu de perfil. Sob suítes concorrentes houve quatro timeouts, sem alterar seus limites. | **368/368**, 21 arquivos, dois workers, sem outras suítes concorrentes. |
| Foco e perfil | Intermitência descrita acima. | **10 execuções independentes × 3 casos = 30 aprovações**, sem retry, mantendo a asserção original de foco. Os 27 testes fora do filtro aparecem como skipped somente nessas execuções focadas. |
| Backend unitários + funcionais | **379/379** na linha de base. Depois, duas expirações de 2 s em testes SQLite temporários no disco. | **380/380 = 146 unitários + 234 funcionais**, incluindo a nova migration integrada, com tmpfs e sem aumentar timeouts. Duas execuções completas com tmpfs passaram. |
| Migrations direcionadas | Quatro testes existentes. | **5/5**, incluindo aplicação/reversão/reaplicação das cinco migrations. |
| Privacidade HTTP direcionada | Endpoint retornava nomes. | **23/23** na suíte de clientes/autenticação; suíte completa final inclui novos asserts no-store. |
| E2E baseline real | **45 aprovados, 3 falhas, 12 desativados**, 60 execuções. Duas falhas da fundação e uma de overflow (320 → 328). | **62/62 aprovados, zero falhas e zero desativados**. Rodada longa retornou 143 na ferramenta após sucesso/limpeza; ver observação abaixo. |
| E2E intermediário real | **60 aprovados, 2 falhas, 0 desativados**, 62 execuções. As duas falhas eram A2 exigindo o autofill removido por segurança. Todos os T1–T6 passaram nos dois viewports. | A2 atualizado para nome vazio, mantendo integridade de duração/preço/itens/ocupação. |
| Typecheck, lint, build backend | — | **Aprovados**, sem novos erros TypeScript. |
| Typecheck, lint, build frontend | — | **Aprovados**. Lint mantém dois avisos preexistentes de Fast Refresh (`button.tsx`, `DesignFoundationPreview.tsx`); nenhum aviso novo. |
| Diff e preservação | Snapshots antes de editar. | `git diff --check` sem problemas em ambos; hashes protegidos, HEAD/status dos principais/demonstração e branches antigas preservados. |

O número Vitest caiu de 371 para 368 porque quatro testes de um comportamento inseguro foram substituídos por uma regressão do novo contrato; não foram removidas asserções de integridade/concorrência para obter aprovação. O E2E ganhou N1 em cada viewport, totalizando 62 execuções. Os 12 casos de calendário fazem parte da execução completa, sem skip.

Os testes reais incluem login/setup, reservas de um/vários serviços, disponibilidade, cadastro administrativo, confirmação, cancelamento/conclusão/reabertura, históricos, concorrência, autorização/CSRF, erros 409/422/429/503 e resultados incertos. A cobertura responsiva/teclado percorre 320, 360, 390, 768 e 1440 px; inclui fonte 200%, foco, controles nativos e movimento reduzido. Não equivale a validação com leitor de tela ou dispositivo físico.

A rodada agregada registrou `62 passed`, `.last-run.json: passed`, nenhum teste com falha e `preserved: true`; a ferramenta de execução, porém, reportou **143** ao encerrar a sessão longa. Não se afirma que esse comando encerrou com zero nem se atribui o sinal a um defeito da aplicação sem evidência. A execução isolada de desktop repetiu **31/31 com código 0**. Mobile também repetiu **31/31 com código 0**, concluindo as 62 execuções em dois processos com encerramento normal. A causa externa exata do sinal da rodada longa não foi determinada; nenhum teste/timeout/runner foi modificado para escondê-lo.

Logs integrais ficam em `/home/sid/.local/share/lourenco-stabilization`, separados por execução para preservar falhas. O relatório HTML e anexos das 62 execuções completas estão preservados em `evidence-full-final-playwright-report` e `evidence-full-final-test-results`; os do desktop separado em `evidence-desktop-final-*`. Os artefatos da execução mais recente também ficam em `frontend/playwright-report` e `frontend/test-results`. A captura `layout-after.png` e a medição `layout-after-measurements.json` são Chrome real com API simulada, complementares aos E2E com backend real.

## 6. Arquivos alterados e justificativas

Backend:

- `app/controllers/customers_controller.ts`: resposta pública constante, sem consulta a nomes.
- `app/middleware/customer_lookup_rate_limit_middleware.ts`: somente comentário, removendo justificativa obsoleta de divulgação.
- `tests/functional/customer_and_admin_auth.spec.ts`: privacidade para telefone normalizado, legado e desconhecido; preservação de registros; no-store em erros.
- `tests/unit/migration_ten_minute_hours.spec.ts`: esquema anterior completo e teste integrado das cinco migrations, rollback e recuperação.
- `docs/rate-limiter.md`: documenta endpoint legado anônimo, sem mudar limite.

Frontend:

- `src/hooks/usePublicBooking.ts`: elimina requisições/estado de autofill; preserva demais estados e confirmação.
- `src/lib/api.ts`: remove cliente da consulta pública de nomes; mantém API comum/CSRF.
- `src/pages/PublicPage.tsx`: remove anúncio de nome obtido do cadastro; mantém formulário.
- `src/pages/PublicPage.test.tsx`: regressão de privacidade do formulário.
- `src/components/admin/CustomersDashboard.tsx`: sincronização do foco antes de pintar a tela substituta.
- `src/components/admin/ProfileMenu.tsx`: listener de fechamento disponível antes de pintar.
- `src/index.css`: contenção do input invisível e reflow da marca.
- `e2e/booking-selection.e2e.ts`: medição com fontes carregadas, sem relaxar limites.
- `e2e/real-integration.e2e.ts`: reativa T1–T6, atualiza A2 para privacidade e acrescenta N1 (cadastro/foco/privacidade reais).
- `e2e/fixtures/calendar-integration.html` e `src/test/CalendarIntegrationPreview.tsx`: harness autenticado de desenvolvimento para editor existente. Não são entrada de build de produção.
- `docs/public-booking-flow.md`: contrato seguro e ausência de autofill cadastral.
- `docs/admin-schedule-management.md`: alcance real dos testes reativados e ausência de acesso pela navegação aprovada.

Nenhuma migration, lockfile, dependência declarada, backend de demonstração ou TODO foi modificado. `CustomersDashboard.test.tsx` preserva a asserção original.

## 7. Riscos e decisões do proprietário

- Aprovar a remoção do autofill público. Para recuperar dados por telefone no futuro, decidir se haverá prova de posse e seus custos/impacto; esta estabilização não a exige.
- Decidir separadamente se e quando disponibilizar o editor completo de horários em Config. Os testes do harness não entregam esse acesso.
- Risco de negócio já existente: o POST calcula preço/nome do catálogo dentro da transação, mas não recebe uma versão da revisão feita pelo cliente. Portanto, preservação histórica está comprovada; proteção contra preço/nome mudar entre revisão e confirmação **não está implementada nestes HEADs**. A leitura prévia de disponibilidade confere ocupação/duração, não concordância sobre preço. Evidência estática: `backend/app/services/booking_creation_service.ts:106–125` e `frontend/src/hooks/usePublicBooking.ts:379–405`. Esta garantia exige contrato conjunto versionado/assinado e regressões próprias; não é suprida por estes testes. Registrar decisão de prioridade antes de liberar para uso real.
- Rate limiter continua em memória por processo, sem coordenação entre instâncias e reiniciado com o processo. `TRUST_PROXY`, TLS, origens e cookies de produção dependem da implantação.
- Sem idempotência pública, resposta perdida pode significar reserva salva. Fluxo existente bloqueia reenvio automático e orienta contato. Isso não foi ampliado nesta etapa.
- Em ampliação dinâmica, o carrossel de dias pode exigir nova rolagem/foco para trazer o dia escolhido à vista; a seleção não é perdida. A captura com fonte 200% explicita esse limite, sem esconder overflow. Recentrar automaticamente ao redimensionar é melhoria futura.
- Não houve auditoria com leitor de tela, dispositivo físico ou outros motores de navegador. Viewports não equivalem a esses testes. Não se afirma conformidade WCAG completa nem ausência de toda vulnerabilidade.

## 8. Parecer e próximos passos

**Não recomendo integrar os HEADs remotos atuais.** Eles ainda contêm os problemas aqui corrigidos; a consulta final ao GitHub confirmou ambas as PRs abertas, nas branches e SHAs iniciais. Estas alterações estão somente nos worktrees locais e dependem da revisão solicitada e de autorização para qualquer publicação.

As correções locais de privacidade, contenção CSS, reflow e sincronização estão prontas para revisão técnica no escopo testado, com os 12 calendários reativados e preservação do ambiente demonstrada. Não é certificação irrestrita de produção: a proteção de concordância sobre alteração de preço/nome ainda exige decisão e contrato conjunto. Recomendo tratá-la antes do uso público real, além das configurações de implantação e limites documentados. Não implementei uma falsa solução por consulta prévia nem ampliei a estabilização para criar contrato novo de cotação sem seu planejamento específico.

Aguardar revisão do proprietário. Nenhum commit/push está autorizado nesta etapa. As PRs remotas permanecem com seus HEADs iniciais; as correções locais não foram enviadas.

## 9. Como testar sem tocar na demonstração

Frontend, no worktree de correção:

```bash
cd /home/sid/.local/share/lourenco-stabilization/frontend
npm test -- --maxWorkers=2
npm run typecheck
npm run lint
npm run build
```

Backend, com chave exclusivamente fictícia e SQLite de teste isolado:

```bash
cd /home/sid/.local/share/lourenco-stabilization/backend
TMPDIR=/dev/shm NODE_ENV=test HOST=127.0.0.1 PORT=34237 \
APP_URL=http://127.0.0.1:34237 LOG_LEVEL=error \
APP_KEY=stabilization-test-only-key-123456 node ace test
npm run typecheck
npm run lint
```

Para build do backend, repetir as mesmas variáveis fictícias acima substituindo `node ace test` por `npm run build`. Não usar `migration:run` nestes worktrees para ensaio manual. O bootstrap dos testes recusa banco diferente de `:memory:`; helpers criam/limpam seus próprios SQLite temporários.

Integração real, após concluir as suítes anteriores:

```bash
cd /home/sid/.local/share/lourenco-stabilization/frontend
TMPDIR=/dev/shm \
E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-stabilization/backend \
E2E_BROWSER_CHANNEL=chrome npm run test:e2e
```

O runner cria cópias, chaves e credenciais sintéticas, portas livres e bancos descartáveis; aplica migrations apenas nesses bancos, encerra seus próprios processos e elimina suas cópias ao fim. Chrome do sistema é necessário neste ambiente. Não roda sobre o banco da demonstração. Não executar dois runners simultâneos no mesmo worktree (artefatos Playwright são compartilhados).

Para conferir códigos de saída em execuções menores, sem rodar duas ao mesmo tempo:

```bash
# Mesmo comando/variáveis E2E acima, acrescentando uma seleção por execução:
npm run test:e2e -- --project=desktop
npm run test:e2e -- --project=mobile
```

Esses comandos requerem as mesmas variáveis `TMPDIR`, `E2E_BACKEND_PATH` e `E2E_BROWSER_CHANNEL` do exemplo completo, prefixadas ou exportadas no shell de teste. Juntos executam todos os 62 casos, sem skips ou redução das asserções.
