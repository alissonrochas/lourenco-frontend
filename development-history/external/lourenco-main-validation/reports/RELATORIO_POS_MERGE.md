# Validação integrada pós-merge — Lourenço Barbearia

Data: 11/12/2026. **Conclusão: sim, a base integrada está pronta para iniciar o desenvolvimento da edição de horários pelo painel administrativo.** Não foi encontrado bloqueador concreto nas verificações executadas. Nenhuma funcionalidade nova foi implementada; esta conclusão é sobre a base de desenvolvimento validada, não sobre autorização de implantação.

## Sincronização e worktrees

Foi executado git fetch origin nos dois repositórios. As branches remotas main foram confirmadas exatamente nos merges informados. Antes de atualizar qualquer main local, foi verificada a ancestralidade com git merge-base --is-ancestor. A atualização ocorreu somente por fast-forward em worktrees novos, usando a main já existente; não houve criação de branch de funcionalidade ou commit de merge.

| Projeto | Worktree novo, branch main | Commit local = origin/main = main remota |
| --- | --- | --- |
| Backend | /home/sid/.local/share/lourenco-main-validation/backend | 8ec82e3f98d27f2253beb8bca0d2aabf2a791285 |
| Frontend | /home/sid/.local/share/lourenco-main-validation/frontend | 08b859fa0d2740851dcd5056b23cfa97f53dfede |

Ambos estão limpos, com zero commits à frente/atrás de origin/main. A consulta final ao remoto confirmou que as mains continuam nesses SHAs. As árvores dos merges também são idênticas às dos HEADs finais já auditados/publicados: backend 1f037150f90446d3a24c2fb3f43d94d459670607 e frontend ee73a292d73e19035f57c6c6d128a1d450c5e8d9.

As mains locais anteriores eram a17494c91fcab7f215dafe6f96bd919e210dfa45 e 0af252f9191b625cdfbbc3500305604b20008d86. Somente suas referências compartilhadas avançaram para os commits existentes no GitHub.

## Preservação

As pastas principais continuam nas branches e HEADs anteriores:

| Pasta original | Branch preservada | Estado preservado |
| --- | --- | --- |
| backend | fix/booking-abuse-policy, HEAD f823e60e745ba36932eea4eced5b5ce9032601ff | package-lock.json modificado e types/better_sqlite3.d.ts não rastreado |
| frontend | fix/public-booking-policy-ui, HEAD ab9742edcb3960e75a08d95012e1964736362ec0 | Limpo |

Os dois worktrees de estabilização permanecem nas branches fix/pr22-stabilization e fix/pr14-stabilization, nos commits 1f03715 e ee73a29, limpos. As duas demonstrações antigas, em lourenco-pr14-pr22-demo e lourenco-manual, conservam seus HEADs destacados e seus arquivos locais, incluindo arquivos gerados e scripts não rastreados. Registros antigos de worktrees ausentes em /tmp não foram excluídos.

Foram comparados hashes de todos os arquivos rastreados/não rastreados encontrados nesses oito worktrees, mais ambientes e bancos SQLite. HEAD, branch, estado do Git e conteúdo permaneceram iguais ao snapshot inicial. As referências main compartilhadas mudaram somente pelo avanço autorizado. Nenhum arquivo original foi descartado, restaurado ou sobrescrito.

Não houve stash, reset, clean, rebase, force push, commit, push, PR, merge no GitHub ou deploy. Não foram executadas migrations em bancos existentes. Os processos das demonstrações antigas não foram iniciados nem encerrados.

Evidências: [snapshot inicial](preservation-before.json), [conferência final](preservation-after.json) e [estado final das mains](synchronization-final.json). Esses arquivos guardam hashes, não o conteúdo dos segredos.

## Ambiente isolado

- Node 24.19.0 e npm 11.17.0. Google Chrome existente foi utilizado sem instalação global adicional.
- npm ci executado separadamente nos dois worktrees, conforme os lockfiles: backend 671 pacotes; frontend 338. Cache de instalação em /home/sid/.local/share/lourenco-main-validation/.npm-cache. Lockfiles e fontes permaneceram inalterados.
- Backend unitário/funcional com variáveis sintéticas por processo, NODE_ENV=test, sessão em memória e guarda que recusa migrations se o SQLite não for :memory:. Testes de persistência/migration/concorrência criam arquivos temporários próprios.
- APP_KEY de teste aleatória, host loopback, porta livre e configuração explícita de CORS/TRUST_PROXY. Nenhum .env foi criado ou alterado para executar as suítes.
- E2E cria cópias sob /dev/shm/lourenco-real-e2e-*, com variáveis próprias, APP_KEY aleatória, usuários sintéticos, hashing de senha real, store de sessão database, cookies/CSRF reais e portas dinâmicas em 127.0.0.1. VITE_API_URL aponta somente para o backend temporário do cenário.
- Cada cenário utiliza migrations Lucid reais e SQLite descartável em sua própria cópia backend/tmp/db.sqlite3. A fixture valida caminho físico, marcador/token e configuração antes de gravar.
- O runner confirmou preservação e removeu seus próprios processos/bancos/cópias ao final. Os relatórios registram os SHAs integrados, não os worktrees históricos como executáveis da validação.

**Não foi deixada uma demonstração persistente em execução.** Não há URL local permanente nova para informar; os servidores de teste usaram portas dinâmicas e foram encerrados. Os worktrees, dependências e relatórios permanecem disponíveis para repetir a validação.

## Resultados reais

| Verificação | Resultado |
| --- | --- |
| Backend: node ace test unit | 151 aprovados |
| Backend: node ace test functional | 244 aprovados |
| Frontend: Vitest, --maxWorkers=2 | 375 aprovados em 21 arquivos |
| Typecheck backend, incluindo Inertia | Aprovado |
| Typecheck frontend e infraestrutura E2E | Aprovado |
| Lint backend | Aprovado |
| Lint frontend | Aprovado, dois avisos Fast Refresh preexistentes |
| Build backend/frontend | Ambos aprovados |
| Playwright desktop | 38 aprovados, zero retries |
| Playwright viewport mobile | 38 aprovados, zero retries |
| Reflow administrativo R1 | 50/50 combinações por projeto; 100 verificações entre os dois projetos |

São 846 execuções de testes nas suítes listadas, sem falhas. Não foi necessário alterar código-fonte, lockfiles ou testes para obter esses resultados.

A matriz combina Início, Agenda, Serviços, Clientes e Config. com 320, 360, 390, 768 e 1440 px, fontes raiz 100%/200%, nomes/telefone longos, teclado, foco, área dos controles e verificações de overflow/sobreposição. [Medições desktop](reflow-desktop.json), [medições mobile](reflow-mobile.json).

Capturas de 320 px a 200%: [Serviços](evidence/admin-services-320-200.png), [Agenda](evidence/admin-agenda-320-200.png), [Clientes](evidence/admin-customers-320-200.png), [Configurações](evidence/admin-settings-320-200.png).

## Cobertura dos fluxos integrados

| Fluxo solicitado | Evidência |
| --- | --- |
| Login e autorização | Login real, visitante/usuário comum negados, revogação de papel, expiração de sessão, logout e proteção CSRF |
| Configuração inicial | Wizard, serviços inline, dias/intervalos personalizados e conclusão preservada |
| Clientes | Cadastro administrativo, foco após transição e ausência de descoberta pública de nome por telefone |
| Serviços | Criação, edição, ativação/inativação, exclusão condicionada e preservação dos snapshots históricos |
| Agenda e ações | Consulta/paginação, detalhes, conclusão/reabertura, cancelamento, primeira auditoria e histórico |
| Reserva pública múltipla | API real, duração total em blocos de 30 minutos, preço de servidor e persistência SQLite |
| reviewedServices e 409 | Mudança de preço/nome/duração, serviço desativado/removido, alteração entre preflight e POST; nova revisão explícita e contato preservado |
| Erros 422 monetários | Soma no limite seguro aceita; excesso recusado nos caminhos público/admin sem gravação parcial; precedência do erro de oferta preservada |
| Concorrência/resultado incerto | Dois contextos disputando a mesma vaga; resposta descartada após commit real, sem reenvio automático |
| Privacidade | Consulta pública de nome desabilitada, respostas públicas mínimas, dados administrativos somente após sessão/autorização |
| Calendário | T1–T6: configuração semanal/exceções, conflitos com reservas, rollback, ETag/If-Match, CSRF e reconciliação |
| Responsividade | R1, fundação visual e agendamento público em cinco larguras, texto ampliado, foco e teclado |

T1–T6 abrem o editor retido por fixture autenticada de teste, sem acrescentar uma rota de produção. Eles comprovam integração do editor/API, não que a opção já esteja disponível em Configurações.

## Problemas e limitações

Não houve falha de instalação, migration, teste, typecheck, lint ou build. O npm emitiu aviso sobre a opção de cache nativo devdir e atualização de versão disponível; as instalações concluíram com código zero e sem mudanças nos projetos. Não foi feita atualização global do npm.

Permanecem os avisos Fast Refresh de button.tsx e DesignFoundationPreview.tsx. Alguns documentos históricos ainda têm contagens e limitações antigas; este relatório registra os resultados atuais sem alterar tais documentos.

A validação utilizou Chrome/Linux headless, locale pt-BR e timezone America/Sao_Paulo. O projeto mobile é viewport; não substitui aparelho físico, Safari/Firefox ou leitor de tela. Não é certificação WCAG nem ensaio de carga/recuperação após queda de energia. Certos cenários visuais/de erro usam interceptações declaradas, enquanto os fluxos centrais usam API e banco reais.

As limitações anteriores do produto permanecem: configurações/notificações como placeholders, editor de calendário fora da navegação de produção, rate limiting em memória, ausência de recuperação pública/idempotência de confirmação e WhatsApp/Maps sem configuração real. Nenhuma delas foi ampliada ou implementada nesta etapa.

## Próxima funcionalidade

**Podemos iniciar a edição de horários no painel administrativo a partir destas mains validadas.** As APIs administrativas e a proteção transacional de reservas já existem; também existem ScheduleDashboard e useAdminSchedule no frontend. A entrada “Horário de funcionamento” em SettingsDashboard ainda mostra “Em desenvolvimento”.

A próxima etapa deve definir o escopo de edição recorrente/exceções e planejar a integração do editor à navegação, preservando sessão, CSRF, ETag/If-Match, conflitos 409, validações 422, bloqueios e reservas confirmadas. O backend permite legado sem If-Match; o painel deve continuar enviando a revisão para evitar sobrescritas silenciosas. Não há justificativa identificada para iniciar essa etapa com uma refatoração ampla ou migrations sobre o banco habitual.

Nenhuma implementação ou branch de funcionalidade foi iniciada. Deploy, configuração de ambientes reais e migrations de bancos existentes continuam fora desta autorização.

## Repetir a integração isolada

As dependências próprias já estão instaladas nos worktrees novos. O runner prepara as variáveis, usuários, banco e servidores por cenário; não é necessário iniciar aplicações manualmente.

```bash
cd /home/sid/.local/share/lourenco-main-validation/frontend
TMPDIR=/dev/shm E2E_BACKEND_PATH=../backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop
TMPDIR=/dev/shm E2E_BACKEND_PATH=../backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=mobile
```

Logs individuais, checks.json, setup.json, e2e-results.json e relatórios HTML desktop/mobile estão nesta pasta. Preservar esta distinção entre ambiente de teste descartável e os bancos habituais.
