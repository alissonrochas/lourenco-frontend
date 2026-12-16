# Edição de horários no painel administrativo

Data: 11/12/2026. Implementação local, ainda sem commit, push ou PR. Não houve merge ou deploy.

## Base e isolamento

- Backend: `8ec82e3f98d27f2253beb8bca0d2aabf2a791285`.
- Frontend: `08b859fa0d2740851dcd5056b23cfa97f53dfede`.
- Consulta read-only aos remotos confirmou as duas mains exatamente nesses commits.
- Novos worktrees exclusivos: `/home/sid/.local/share/lourenco-schedule-settings/backend` e `/home/sid/.local/share/lourenco-schedule-settings/frontend`, ambos na branch `feat/admin-schedule-settings` de seus respectivos repositórios.
- Backend permanece limpo. Apenas o frontend contém alterações da funcionalidade.
- `npm ci` em cada worktree, com seus próprios node_modules e cache separado. Sem dependências novas ou mudanças em lockfiles. Nenhum `.env` de origem foi carregado para configurar a integração.
- Testes backend em SQLite de teste; persistência/migrations/concorrência usam bancos temporários próprios. E2E cria cópias descartáveis, SQLite novo, chaves e contas sintéticas, portas dinâmicas, e encerra somente os processos que criou.
- Comparação dos dez worktrees anteriores: HEAD, branch, main, status, arquivos rastreados/não rastreados, ambientes e bancos preservados. Evidências em `preservation-before.json`, `preservation-after.json` e `preservation-result.json`.

## Arquitetura encontrada e reutilizada

`AdminPage` confirma a sessão antes de montar `AdminPanel`. O painel já possui navegação interna entre Início, Agenda, Serviços, Clientes e Config. `SettingsDashboard` mantinha três acessos de funcionalidades planejadas; somente o acesso a horários foi habilitado nesta etapa.

Reutilizados integralmente: `useAdminSession`, `useAdminSchedule`, cliente HTTP `src/lib/api.ts`, regras e parsers `src/lib/adminSchedule.ts`, `ScheduleConfirmDialog`, formulários semanais/excepcionais e as APIs existentes. Não foi criado outro mecanismo de autenticação, CSRF, persistência ou disponibilidade. Não houve mudança de contrato.

| Operação existente | Uso |
| --- | --- |
| GET `/api/admin/booking-settings` | Semana e revisão forte ETag |
| PATCH `/api/admin/booking-settings` | Alteração do dia selecionado com If-Match |
| GET `/api/admin/calendar-exceptions?from=...&to=...` | Leitura de uma data e sua revisão |
| POST `/api/admin/calendar-exceptions` | Bloqueio/liberação idempotente com If-Match |

No backend, os serviços de calendário adquirem a trava de escrita SQLite antes da leitura/validação de precondições. A proteção de reservas e a escrita participam da mesma transação. Conflitos retornam 409, sem alteração parcial ou cancelamento automático. Não foi identificada lacuna que exigisse modificar o backend.

Os cenários T1–T6 antes acessavam o editor retido por `e2e/fixtures/calendar-integration.html`, que confirmava a sessão real antes de montar o componente. Agora usam `/admin` → Config. → Horário de funcionamento. A fixture antiga permanece para diagnóstico, sem mudanças e fora do build de produção.

## Funcionalidade implementada

- Acesso de produção ao editor após autenticação, dentro de Configurações, com botão de retorno e transferência de foco ao entrar/sair.
- Dias ativos/inativos, abertura/encerramento, múltiplos intervalos e bloqueios semanais existentes.
- Consulta, bloqueio e liberação de dia inteiro ou uma/várias horas de uma data, sem excluir histórico.
- Estados existentes de carregamento, erro, sucesso, revisão/confirmação e reconciliação reutilizados.
- Rascunhos semanais e excepcionais identificados separadamente. Confirmação antes de trocar dia, recarregar, consultar outra data, sair da seção, efetuar logout ou seguir um link interno que saia do painel. Salvar um formulário com rascunho no outro também solicita consentimento antes do descarte.
- Histórico do navegador protegido com confirmação; recarregar/fechar a página usa beforeunload. Durante uma escrita, navegação e logout ficam bloqueados.
- Estilos limitados ao editor: quebra de linhas, grades flexíveis e espaçamentos internos com limites em pixels para acomodar texto ampliado. A opção de abrangência usa o rótulo curto “Horários”, mantendo a seleção múltipla e o mesmo valor `slots` no contrato.

### Segurança e concorrência preservadas

Todas as chamadas usam o cliente HTTP existente: cookies `credentials: include`, bootstrap CSRF compartilhado e `X-XSRF-TOKEN` em escritas. ETag/If-Match continuam obrigatórios no painel; não existe fallback de escrita sem revisão.

401/403 de autorização desmontam os dados privados. Erro CSRF permanece distinguível. 422 conserva a revisão para correção; 409 exige releitura; 429 respeita espera. Falha de rede ou resultado incerto exige reconciliação e não reenvia a escrita. Motivos administrativos não passam a endpoints públicos, URLs ou storage.

As novas confirmações de descarte não interferem na sessão, nos contratos `reviewedServices`/`BOOKING_OFFER_CHANGED`, no cálculo monetário ou no motor público. Não foram criadas migrations.

## Arquivos alterados — somente frontend

| Arquivo | Justificativa |
| --- | --- |
| `src/components/admin/AdminPanel.tsx` | Montar editor pela navegação de produção, foco, retorno e proteção da saída/logout |
| `src/components/admin/SettingsDashboard.tsx` | Substituir somente o placeholder de horários por acesso funcional |
| `src/components/admin/ProfileMenu.tsx` | Permitir bloquear logout durante a escrita do calendário |
| `src/components/admin/ScheduleDashboard.tsx` | Retorno, rastreamento dos dois rascunhos e confirmação de descarte |
| `src/components/admin/ScheduleForms.tsx` | Informar alterações locais; rótulo curto da abrangência para fonte ampliada |
| `src/hooks/useScheduleNavigationGuard.ts` | Proteção restrita à edição de calendário para links, histórico e beforeunload |
| `src/index.css` | Reflow do editor, sem esconder overflow nem reduzir a fonte do usuário |
| `src/components/admin/ScheduleDashboard.test.tsx` | Navegação real, foco, descartes, reversão de rascunho e escrita pendente |
| `src/components/admin/SettingsDashboard.test.tsx` | Acesso funcional a horários e preservação dos outros placeholders |
| `e2e/real-integration.e2e.ts` | T1–T6 pela navegação real; R2 reflow/controles nativos; R3 rascunhos/histórico |
| `README.md` | Acesso atual e pré-requisitos já integrados |
| `docs/admin-schedule-management.md` | Contratos existentes, navegação, proteção de rascunhos, testes e limitações |

## Verificações

| Suíte | Resultado confirmado |
| --- | --- |
| Backend unitários | 151 aprovados |
| Backend funcionais | 244 aprovados |
| Frontend Vitest | 381 aprovados, 21 arquivos |
| Typecheck backend e frontend | Aprovados |
| Lint backend | Aprovado |
| Lint frontend | Aprovado, com dois avisos Fast Refresh preexistentes |
| Build backend e frontend | Aprovados |
| E2E desktop final | 40 aprovados, zero falhas, zero pulados (versão final) |
| E2E mobile final | 40 aprovados, zero falhas, zero pulados (versão final) |
| git diff --check | Aprovado |

Os avisos existentes estão em `src/components/ui/button.tsx` e `src/test/DesignFoundationPreview.tsx`; não foram alterados para esta tarefa. Logs completos ficam nesta pasta. Suítes de componentes usam mocks. `real-integration.e2e.ts`, incluindo T1–T6 e R1–R3, usa API/SQLite reais descartáveis; os testes de fundação visual usam uma fixture de desenvolvimento, e estados visuais de falha/loading também utilizam interceptações explicitamente controladas. A matriz de reflow não substitui auditoria completa WCAG ou testes em dispositivos físicos.

T1 verifica persistência após recarga e impacto no motor público; T2 exceções/precedência/histórico; T3 conflitos e rollback com preservação dos campos da reserva; T4 dois editores concorrentes; T5 sessão/autorização/CSRF/privacidade; T6 perda de resposta real e reconciliação sem repetição. As demais suítes verificam configuração inicial, serviços, clientes, agenda, concorrência de reservas, múltiplos serviços e concordância de oferta.

R1 cobre cinco seções × cinco larguras × duas fontes (50 combinações por projeto). R2 cobre o editor em 320, 360, 390, 768 e 1440 px, com fonte raiz 100% e 200%, overflow, campos, ações, espaço para data/opções nativas e foco por Tab (10 combinações por projeto). R3 comprova que recusar saídas mantém o rascunho e consentir permite a navegação pelo histórico.

### Problemas encontrados durante o desenvolvimento

1. O primeiro guard registrado somente ao editar era chamado tarde demais em uma navegação por histórico: o roteador desmontava o editor antes da confirmação. Reprodução instrumentada demonstrou a ordem dos callbacks. O listener restrito agora é registrado na carga do módulo, antes do BrowserRouter, e fica inativo fora do editor com rascunho/escrita. Não adiciona ou substitui entradas no histórico, nem troca o roteador. R3 passou depois da correção. Logs diagnósticos não ficaram no código.
2. A primeira geometria de reflow passava, mas inspeção visual em 320 px/200% revelou ano truncado no input date nativo. Novo teste reproduziu: 176 px disponíveis para cerca de 202 px necessários. O ajuste local dos espaçamentos passou no mesmo teste, preservando a fonte e o input nativo. Também foi encurtado o rótulo de abrangência que não cabia nessa condição. Evidências anteriores em `date-reflow-before` e `desktop-before-date-polish`.
3. As primeiras execuções dos testes novos encontraram duas asserções com matcher não instalado e uma opção de tipagem não suportada por Testing Library. Foram substituídas por verificações equivalentes da propriedade DOM e pelo nome acessível exato; não foram removidas verificações de comportamento. Uma navegação do teste também foi corrigida para usar o nome acessível completo do botão.
4. Uma rodada mobile intermediária foi interrompida somente pelo runner pertencente a esta tarefa para adicionar a regressão visual acima; houve cleanup com preservação confirmada. Não é contada como suíte aprovada.

## Capturas e evidências

As capturas são de navegador real com API e dados sintéticos; desktop e mobile representam viewports do Chrome instalado. Nenhum cliente real aparece nelas. Capturas desktop inspecionadas:

- [Editor desktop com intervalos salvos](captures/desktop-editor.png).
- [320 px, fonte 100%](captures/desktop-schedule-320-100percent.png).
- [320 px, fonte 200% — versão final](captures/desktop-schedule-320-200percent.png).
- [320 px, fonte 200% — antes do ajuste de espaçamento](captures/before-320-font-200.png).
- [1440 px, fonte 200%](captures/desktop-schedule-1440-200percent.png).

Medições finais desktop: [editor, dez combinações](desktop/schedule-editor-reflow.json) e [cinco seções, cinquenta combinações](desktop/administrative-reflow-50.json). Em 320 px/200%, a data passou a ter 220 px disponíveis para aproximadamente 202 px necessários. A conferência visual também confirmou o ano completo e o rótulo de abrangência legível. Capturas mobile também inspecionadas: [editor em 390 px](captures/mobile-editor.png) e [320 px/200%](captures/mobile-schedule-320-200percent.png). Medições mobile: [editor](mobile/schedule-editor-reflow.json) e [cinco seções](mobile/administrative-reflow-50.json). Os relatórios HTML completos foram preservados em `desktop/playwright-report` e `mobile/playwright-report`. As capturas de página inteira incluem a barra fixa na posição do viewport; sua posição na imagem completa não representa uma barra repetida durante a rolagem.

## Limitações e parecer

- A edição semanal é recorrente, de um dia por vez; não configura semanas independentes. Exceções são consultadas por uma data, conforme o editor existente.
- Mantidos os limites suportados pelo backend: intervalos de 10 minutos, bloqueios em horas cheias e ocupação de reservas em blocos de 30 minutos. Liberar uma exceção não abre um dia fechado nem ignora reservas.
- Motivo vazio preserva o anterior; não foi acrescentada limpeza de motivo. Datas passadas são somente leitura na interface existente.
- O navegador controla a aparência dos selects/date e a exibição do beforeunload. Testes executados em Chrome; outros navegadores e aparelhos físicos continuam como validação complementar.
- O guard de histórico depende dos índices `idx` do BrowserRouter instalado e da carga anterior ao roteador. Essa dependência está documentada e tem regressão de navegador; deve ser revalidada ao atualizar React Router. Não é uma mudança global de roteamento.
- Escritores legados sem If-Match continuam com a limitação já existente de não receber proteção otimista; as reservas permanecem protegidas pelo servidor para todos os escritores.
- Nenhum servidor permanente novo ou demonstração anterior foi alterado. Os runners encerram somente as aplicações temporárias que criam.

**Parecer final: pronto para revisão técnica/visual e, após autorização, para preparação de commit e publicação do frontend.** Nenhum bloqueador concreto foi encontrado nas verificações executadas. O backend não precisa de commit ou alteração para esta funcionalidade. Total E2E: 80 aprovados, sem falhas, retries, testes instáveis ou pulados; matrizes finais somam 100 combinações das seções administrativas e 20 do editor. Nenhuma publicação foi executada; aguardar revisão do proprietário.

O manifesto `implementation-manifest.json` registra os 12 arquivos frontend e seus hashes, sem dados de ambiente, bancos ou evidências de navegador. Nenhum arquivo está staged. Não foi iniciado servidor permanente; os processos descartáveis foram encerrados pelos runners. As mains e os worktrees históricos continuam preservados.

## Repetir as verificações isoladas

```bash
cd /home/sid/.local/share/lourenco-schedule-settings/frontend
npm test -- --maxWorkers=2
npm run typecheck
npm run lint
npm run build
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-schedule-settings/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop
TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-schedule-settings/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=mobile
```

Executar os dois projetos E2E sequencialmente e copiar `test-results`/`playwright-report` entre rodadas se for necessário preservar ambas as evidências. Não apontar os runners para um banco existente.
