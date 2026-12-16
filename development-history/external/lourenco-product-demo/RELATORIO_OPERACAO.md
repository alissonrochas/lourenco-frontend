# Lourenço Barbearia — operação local e auditoria de produto

Data: 11/12/2026. **Demonstração funcional em execução para teste manual.** Os fluxos essenciais funcionam com API e persistência reais. **Ainda não recomendo uso real irrestrito:** a auditoria encontrou sobreposição vertical em Clientes a 200%, foco parcialmente encoberto pela navegação e pendências de segurança/operacionalização que precisam de tratamento autorizado. Nenhuma correção do produto foi feita nesta operação.

## 1. Acesso imediato e processos

| Recurso | Endereço |
| --- | --- |
| Público | http://localhost:5195/ |
| Administrativo | http://localhost:5195/admin |
| API base | http://localhost:3355 |
| Catálogo público | http://localhost:3355/api/services |

Credenciais **exclusivamente fictícias**: `admin@demonstracao.example.test` / `CONFIGURE_PRIVATE_VALUE_EXTERNALLY`.

Status HTTP e PIDs na última conferência: [process-status.txt](reports/process-status.txt). Os servidores usam Node em sessões/grupos de processos próprios, stdin fechado e logs em arquivos. Não dependem de terminal interativo. Ambos foram confirmados por HTTP e pelo navegador, e permaneceram acessíveis após encerrar os scripts de QA. O gerenciamento não encerra serviços de terceiros. Não há túnel, host 0.0.0.0, deploy ou exposição pública.

```bash
python3 /home/sid/.local/share/lourenco-product-demo/manage.py status
python3 /home/sid/.local/share/lourenco-product-demo/manage.py start
python3 /home/sid/.local/share/lourenco-product-demo/manage.py stop
python3 /home/sid/.local/share/lourenco-product-demo/manage.py restart
```

`start` não executa migrations nem seed. `stop` e `restart` preservam os dados. O gerenciador confere PID, cwd, comando e grupo antes de enviar SIGTERM somente a seus processos. Porta ocupada provoca recusa, sem matar a aplicação que a ocupa. Não foi instalado daemon global, PM2, autostart ou watchdog; depois de reiniciar o computador use `start`.

Usar **localhost** nos dois endereços. A API aceita CORS da origem localhost:5195; usar a URL alternativa 127.0.0.1 no frontend muda a origem. Uma janela privativa/perfil próprio evita compartilhar cookies de localhost com outras demonstrações: porta não separa cookies. A automação usou perfis/contextos novos, sem alterar o perfil do usuário.

## 2. Commits, worktrees e preservação

Foi executado `git fetch origin` nos dois repositórios. As referências remotas coincidem exatamente com as versões fornecidas, sem commits posteriores:

- Backend main remota: `8ec82e3f98d27f2253beb8bca0d2aabf2a791285`.
- Frontend main remota: `d5c1dd03da9cf5abe4560b653d363b56d0e75194`, merge da PR #15. Sua árvore é a mesma do commit de implementação revisado.

Novos worktrees, todos em **HEAD destacado**, sem criar branches de funcionalidade:

| Finalidade | Caminho |
| --- | --- |
| Demonstração backend | `/home/sid/.local/share/lourenco-product-demo/backend` |
| Demonstração frontend | `/home/sid/.local/share/lourenco-product-demo/frontend` |
| Fonte exclusiva dos E2E backend | `/home/sid/.local/share/lourenco-product-demo/qa-source/backend` |
| Fonte exclusiva dos E2E frontend | `/home/sid/.local/share/lourenco-product-demo/qa-source/frontend` |

Os worktrees QA usam os mesmos commits. Os runners criam outras cópias e SQLite novos em /dev/shm e encerram somente seus próprios processos. A demonstração persistente não é o banco de testes. node_modules dos dois worktrees QA aponta para as dependências novas instaladas nesta operação, nunca para dependências dos ambientes históricos.

A restrição final de **não alterar mains** e os worktrees históricos foi respeitada: nenhuma main local foi avançada. A frontend main histórica permanece em 08b859f; origin/main foi atualizado pelo fetch para d5c1dd0. O ambiente novo executa d5c1dd0 diretamente. Nenhum checkout foi feito nas pastas principais.

Snapshot e comparação de **12 worktrees anteriores** confirmaram HEAD, branch, main, status e hashes de arquivos rastreados/não rastreados, ambientes e SQLite. `package-lock.json` modificado e `types/better_sqlite3.d.ts` originais permanecem preservados. Evidências: [snapshot](reports/preservation-before.json) e [conferência final](reports/preservation-final.json). Nenhuma branch/worktree antiga foi excluída; entradas antigas prunable também foram mantidas.

Sem diferenças em fontes rastreadas dos quatro worktrees novos. O build gerou `.adonisjs/server/routes.json` não rastreado no backend da demonstração; é artefato local, sem publicação. Não foram usados stash, reset, clean, rebase, force push, commits, pushes, PRs ou merge.

## 3. Configuração e banco exclusivo

Node 24.19.0, npm 11.17.0, dependências instaladas por **npm ci** conforme os dois lockfiles, sem alterá-los: 671 pacotes backend e 338 frontend. Cache de instalação exclusivo em `.npm-cache` deste diretório. Não houve instalação de dependências novas no produto nem npm audit fix.

- Backend AdonisJS, NODE_ENV=development, HOST=127.0.0.1, porta 3355.
- Frontend React/Vite, bind loopback na porta 5195, VITE_API_URL=http://localhost:3355.
- APP_URL próprio, APP_KEY nova aleatória, SESSION_DRIVER=database, CORS limitado ao frontend e TRUST_PROXY=loopback.
- Datas de agenda em America/Sao_Paulo, sem tratar datas locais como instantes UTC.
- Configuração própria em `config.json`, permissão 600; nenhum `.env` anterior foi copiado/lido para obter credenciais. Nenhum segredo real foi utilizado. A chave local não é reproduzida neste relatório.
- Banco `/home/sid/.local/share/lourenco-product-demo/backend/tmp/db.sqlite3`, permissão 600, criado do zero.
- **14 migrations aplicadas somente nesse banco novo**, pelo MigrationRunner real do Lucid.
- Conta criada pelo model User e seu mecanismo de hash; sem inserir senha em SQL nem promover usuário preexistente.
- Setup, serviços, clientes, calendário, reservas e auditorias criados por UI/APIs reais, usando CSRF/If-Match onde aplicável. Para o registro histórico, o BookingCreationService recebeu relógio histórico explícito no script de fixture, preservando suas validações/transação/snapshots; a conclusão usou AdminBookingService. Não foram desativadas constraints nem inseridos registros inválidos por SQL.

Logs separados em `logs/backend.log`, `logs/frontend.log` e logs de cada script. Scripts auxiliares ficam apenas neste diretório exclusivo. Não reexecutar seed/bootstrap em uma demonstração já preparada.

## 4. Dados sintéticos disponíveis

| Serviço | Preço atual | Duração | Estado |
| --- | --- | --- | --- |
| Corte demonstração revisado | R$ 46,00 | 45 min | Ativo |
| Barba demonstração | R$ 30,00 | 20 min | Ativo |
| Acabamento demonstração | R$ 15,00 | 15 min | Ativo |
| Corte e barba demonstração | R$ 70,00 | 60 min | Ativo |
| Serviço inativo demonstração | R$ 25,00 | 30 min | Inativo |

Há **10 clientes e 10 reservas**: seis pendentes, duas concluídas e duas canceladas. No banco, concluídas mantêm status confirmed e completedAtUtc preenchido, conforme o contrato atual; não são um terceiro status. Há 12 vínculos booking_services, incluindo reservas com múltiplos serviços.

- 09/12: uma reserva histórica concluída.
- 11/12: três reservas, incluindo conclusão e cancelamentos.
- 12/12: seis reservas; não há vaga para um corte que ocupe 60 minutos. Esse estado de indisponibilidade foi verificado.
- 13/12 e 14/12: horários livres; usar a API como autoridade porque testes manuais adicionais podem preenchê-los.
- Todos os dias atendem; segunda 08h–18h, demais 09h–18h. Almoço 12h–13h. Bloqueio semanal 10h–11h nos sete dias.
- 18/12: fechamento de dia inteiro.
- 13/12: bloqueio excepcional 15h–16h.
- 23/12: registro de dia liberado preservado, mais bloqueio 14h–15h; liberar o dia não ignora o horário bloqueado.

Telefones sintéticos usam a faixa de exemplos `+1 202 555-01xx`, aceita pelo contrato de 10–15 dígitos; não são contatos de clientes reais. Não foram enviadas mensagens nem realizadas chamadas. Campos de nome contêm Demonstração/Sintético.

A auditoria alterou o corte de R$45 para R$46: reservas anteriores continuam com snapshots de R$45, e a nova confirmação grava R$46. O combo reservado por seleção de corte+barba anterior mantém R$75 e 90 minutos de ocupação. O catálogo também possui um serviço único de combo; são escolhas diferentes, sem promoção automática.

`PRAGMA integrity_check`: ok; `foreign_key_check`: vazio. Um restart real dos dois serviços preservou o hash e as contagens das tabelas de negócio e manteve uma sessão administrativa em SQLite sem novo login. Isso valida reinício local, **não equivale a teste de backup/restauração de produção**. Dados em [database-summary.json](reports/database-summary.json), [restart-verification.json](reports/restart-verification.json) e [sessão após restart](reports/session-after-restart.json).

## 5. Testes executados nesta operação

Todos os resultados abaixo são de novas execuções, não resultados históricos:

| Projeto / verificação | Resultado |
| --- | --- |
| Backend unitários | **151 aprovados** |
| Backend funcionais | **244 aprovados** |
| Backend typecheck | Aprovado |
| Backend lint | Aprovado |
| Backend build | Aprovado |
| Frontend Vitest / componentes | **381 aprovados em 21 arquivos** |
| Frontend typecheck | Aprovado |
| Frontend lint | Aprovado, dois avisos Fast Refresh preexistentes |
| Frontend build | Aprovado |
| E2E desktop | **40 aprovados**, sem falhas/pulados |
| E2E mobile | **40 aprovados**, sem falhas/pulados |
| Integridade SQLite | Aprovada |
| Reinício + persistência da sessão | Aprovados |

Logs: `reports/backend-*.log`, `frontend-*.log`, `e2e-desktop.log`, `e2e-mobile.log`. Códigos de saída: [backend](reports/backend-checks.json) e [frontend](reports/frontend-checks.json). HTMLs em `reports/desktop/playwright-report/index.html` e `reports/mobile/playwright-report/index.html`. Os runners registraram preservação de suas fontes e cleanup de suas cópias/processos.

A suíte inclui concorrência real por horário, múltiplos serviços, snapshots, reviewedServices, 409 BOOKING_OFFER_CHANGED, preços agregados, autorização/CSRF, sessões, erros e resposta perdida. Cenários visuais também usam fixtures/interceptações controladas; não são todos testes end-to-end de infraestrutura. Os testes reais de integração usam Lucid/SQLite e HTTP reais.

Os testes backend usam NODE_ENV=test e bancos próprios, incluindo memória e arquivos temporários. Os E2E usam os worktrees QA e cópias/bancos descartáveis separados da demonstração. Nenhuma migration de teste atingiu banco habitual ou a demonstração persistente.

## 6. Auditoria interativa da demonstração persistente

Executada no Chrome real 155.0.8059.79, locale pt-BR, timezone America/Sao_Paulo, perfis novos:

- Login, boas-vindas e configuração inicial, criação de dois serviços pela UI, horários e almoço nos sete dias, conclusão do setup e recarga com sessão válida.
- Início, Agenda, Clientes, Serviços, Configurações, menu de perfil e logout.
- Cliente cadastrado pela UI, reserva administrativa para cliente existente, conclusão, reabertura e cancelamento pela UI, com retornos 201/200.
- Edição de nome do serviço pela UI; edição de preço em contexto administrativo separado durante revisão pública.
- Reserva pública com dois serviços, revisão do total, confirmação 201 e persistência na agenda/SQLite.
- Oferta antiga recusada com 409 BOOKING_OFFER_CHANGED dentro da transação, sem nova reserva; a interface pediu nova revisão, preservou contato e só gravou R$46 após confirmação explícita.
- Tentativa repetida no mesmo horário recebeu 409 sem duplicação. Payload inválido recebeu 422. API administrativa anônima recebeu 401; escrita autenticada sem CSRF recebeu 403.
- Consulta pública de nome por telefone recebeu 404; nenhum nome foi preenchido a partir do contato existente. Disponibilidade anônima 200/422 não enviou Set-Cookie nem criou sessão, medido na tabela sessions.
- Editor aberto pela navegação real, segunda alterada para 08h, gravação e recarga; motor público ofereceu a nova abertura.
- Bloqueio e liberação de dia inteiro, bloqueio de hora e persistência do histórico; tentativa de fechar data com reservas recebeu 409.
- Verificados snapshots antigos e atuais, sem alteração dos valores históricos.
- Modais de Segurança, Sobre e Notificações inspecionados; fechar por Escape devolveu foco ao botão original.

Resultados detalhados: [setup](reports/setup-result.json), [fluxos principais](reports/visual-results.json), [fluxos adicionais](reports/extended-results.json), [probes finais](reports/final-probes.json). Não foram registrados erros JavaScript nesses fluxos.

### Recuperações de configuração/automação

O limiter contou cinco logins válidos na janela de quinze minutos e respondeu 429 na tentativa seguinte. É o comportamento configurado, não senha inválida ou quebra da aplicação. A rodada visual inicial não chegou a executar medições por esse motivo. Registrado o ocorrido, somente a demonstração foi reiniciada e a auditoria passou a reutilizar uma sessão sintética guardada em arquivo 600. Não houve mudança dos limites ou do código; o reset no restart evidencia a limitação já conhecida do limiter em memória. A demonstração foi reiniciada novamente ao final, mantendo o banco, para ficar disponível ao teste manual.

Outra tentativa de completar a matriz pública presumiu vaga no dia 12; os cenários anteriores já tinham preenchido o dia. O estado “não há horários” era correto. O script foi ajustado para escolher 13/12 pela disponibilidade real, sem alterar reservas nem asserções do produto. As primeiras tentativas ficam registradas separadamente. 429/503 e falhas de transporte são exercitados de forma controlada nas suítes isoladas; a demonstração não ficou deliberadamente saturada para o usuário.

## 7. Responsividade e evidências visuais

Foram capturadas **90 combinações**: seis seções administrativas (incluindo Horários) e três estados públicos, em 320, 360, 390, 768 e 1440 px, com fonte 100% e 200%. Nenhuma medição dessas combinações teve overflow horizontal acima de 1 px. Isso **não implica ausência de sobreposição vertical ou boa legibilidade**.

Também foram feitas 60 verificações de foco por Tab no editor. Quatro encontraram campo parcialmente encoberto pela barra inferior. Uma investigação adicional de Clientes em dez combinações confirmou sobreposição a 200% em 320, 360 e 390 px, mesmo com movimento reduzido. Essas verificações adicionais identificaram problemas que os E2E existentes não detectavam.

A inspeção visual humana do agente abrangeu capturas representativas de revisão/confirmação pública, calendário, serviços, clientes, fonte ampliada, modais e foco. Não foi feita inspeção humana individual de todos os pixels das 90 capturas; elas permanecem disponíveis. Em página inteira, a barra fixa aparece na posição do viewport da captura; o achado de foco usa uma captura normal do viewport e retângulos, não essa particularidade da captura completa.

| Evidência | Arquivo |
| --- | --- |
| Revisão pública com dois serviços | [public-review.png](reports/public-review.png) |
| Confirmação pública | [public-confirmed.png](reports/public-confirmed.png) |
| Oferta alterada | [offer-changed.png](reports/offer-changed.png) |
| Calendário e exceções reais | [calendar-exceptions.png](reports/calendar-exceptions.png) |
| Sobreposição em Clientes confirmada | [customer-reflow-confirmed-320-200.png](reports/customer-reflow-confirmed-320-200.png) |
| Foco encoberto, viewport 320/100% | [focus-overlap-320-100-2.png](reports/responsive/focus-overlap-320-100-2.png) |
| Revisão pública a 320/200% | [public-review-320-200.png](reports/responsive/public-review-320-200.png) |
| Serviços a 768/200% | [Serviços-768-200.png](reports/responsive/Serviços-768-200.png) |
| Placeholder Sobre | [placeholder-Sobre.png](reports/placeholder-Sobre.png) |

Medições em [responsive-results.json](reports/responsive-results.json), [customer-reflow-probe.json](reports/customer-reflow-probe.json); demais capturas em `reports/responsive/`. As execuções mobile representam viewport de Chrome, não aparelhos Android/iOS físicos. Firefox e WebKit não estavam instalados no caminho dos executáveis do Playwright; não foram instalados componentes pesados nem apresentados resultados desses motores.

## 8. Achados classificados

**P0: nenhum problema crítico de perda de dados ou exposição pública foi reproduzido nos fluxos verificados. Isso não é prova de ausência de toda vulnerabilidade.**

| ID / prioridade | Natureza e evidência | Impacto / encaminhamento |
| --- | --- | --- |
| A01 — **P1 alto** | **Produção, reproduzido:** resumo de Clientes ultrapassa seu contêiner a 200%, em 320/360/390. Em 320, o contêiner acaba em y=1136, enquanto cartões chegam a y=2480; busca começa em 1168 e lista em 1296. | Cartões cobrem busca/clientes. Interação de height:100% em `.home-stat` com flex-wrap dos itens diretos; corrigir especificamente e adicionar teste de interseção vertical, sem reduzir fonte. Requer alteração autorizada do produto; não foi corrigido. |
| A02 — **P1 alto para triagem de dependências** | **Alerta verificado, exploração não demonstrada:** npm audit aponta cross-spawn crítico nos dois lockfiles, incluindo `--omit=dev`. Vetores descritos nos avisos são para Windows; esta execução foi Linux. | Não afirmar RCE remoto explorável nesta demonstração. Revisar cadeia/uso real e atualizar de forma controlada antes de distribuição, sobretudo ambientes Windows/CI, com testes e autorização. Não executar audit fix cegamente. |
| A03 — **P2 médio** | **Produção, reproduzido:** quatro focos parcialmente encobertos pela barra fixa; 320/100% e 768/100%. Outline existe, mas parte do campo fica sob a barra. | Ajustar área de rolagem/foco considerando altura real da navegação e testar coordenadas após Tab. Não corrigido nesta operação. |
| A04 — **P2 médio** | **UX, observado:** revisão pública a 320/200% mantém duas colunas, fragmentando nome, preço, data e telefone em várias linhas. | Não há perda comprovada de valor nem overflow, mas a conferência fica difícil. Considerar revisão em coluna única sob espaço restrito, preservando fonte. |
| A05 — **P2 médio, risco por arquitetura** | Limiter em memória perde contagem no restart; conta logins válidos. Telefone sem prova de posse e normalização só de dígitos não representam autenticação de cliente. | Não foi realizado ataque com contatos reais. Definir estratégia de abuso/identidade e topologia de execução antes de público amplo. Não inventar OTP/serviços externos sem decisão do proprietário. |
| A06 — **P2 médio, limitação verificada em código** | Listagem de clientes traz o conjunto completo, sem paginação. O teste manual usou dez clientes. | Não houve benchmark de carga nem lentidão mensurada atribuída a isso. Medir volumes reais e planejar paginação/busca no servidor se necessário. |
| A07 — **P3 baixo, reproduzido** | Segurança e Sobre são placeholders; Sobre contém “pipipopopo”; Notificações mostra tarefas técnicas sobre PWA. WhatsApp está desabilitado e avaliação média não existe. | Não apresentar essas funções como entregues. Revisar texto/promessas e priorizar gestão de conta/privacidade conforme decisões de produto. |
| A08 — **P3 baixo, melhoria aprovada** | Controles e cartões ficam densos/altos em mobile/fonte ampliada; menus e campos básicos mantêm contraste e identidade. | Refinar densidade sem trocar o design nem reduzir a fonte. Não confundir com as sobreposições concretas A01/A03. |
| A09 — **P2 médio, decisão de produto** | Contrato/UI permitem concluir uma reserva antes do início; foi usado para preparar um estado de demonstração. | É comportamento explicitamente suportado, não falha de integridade. Confirmar se corresponde à rotina e ao significado de “concluído”; não tratar como pagamento ou comparecimento comprovado. |

Dependências: backend **1 crítico + 1 baixo**, frontend **1 crítico + 4 moderados**. Alertas adicionais envolvem minimatch e a cadeia shadcn/ts-morph. npm audit é evidência de alerta, não análise de exploitabilidade. JSONs completos em `reports/*-audit.json` e `*-audit-production.json`. Exemplo de aviso crítico: [cross-spawn — Windows batch files](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). Nenhuma dependência foi atualizada.

## 9. Produto entregue e lacunas para uso real

**Funcional:** seleção pública múltipla, disponibilidade real, revisão/confirmação, concordância de oferta, validação, prevenção de duplicidade/sobreposição, integridade dos preços históricos, login e autorização administrativos, setup, clientes, serviços, agenda, conclusão/cancelamento, edição semanal e exceções. Datas e preços vieram do servidor; o frontend não passou a ser autoridade sobre calendário ou cobrança.

**Incompleto/planejado:** gestão de e-mail/senha/sessão no painel, conteúdo de Sobre/privacidade, notificações/PWA, conversa WhatsApp e avaliações. Não foi implementado reagendamento, cancelamento pelo cliente, pagamento, múltiplos barbeiros ou autenticação de cliente. Algumas ausências são decisões de escopo do MVP, não bugs a preencher automaticamente.

**Preparação de produção ainda não demonstrada:** domínio/topologia, HTTPS e cookies Secure em produção, origem CORS/proxy corretos, segredos por ambiente, backup e restauração ensaiados, monitoramento/alertas, retenção e limpeza de dados/sessões, recuperação de acesso administrativo, limitação de abuso apropriada ao número de processos, carga e dispositivos físicos. CSP está desabilitada na configuração atual e merece avaliação compatível com o frontend, sem ativação improvisada. Esta demonstração usa Vite e NODE_ENV=development deliberadamente e não é uma implantação de produção.

Não há benchmark de carga/latência de hardware nem auditoria WCAG completa. O bundle frontend principal observado no build fica em aproximadamente 460 kB (147 kB gzip); não foi atribuído a isso um problema de desempenho sem medição. SQLite com escritor serial foi exercitado pelos testes de concorrência, não por teste de carga prolongado.

### Próximas cinco melhorias recomendadas

1. **Corrigir A01 em Clientes** e acrescentar regressões de sobreposição vertical com fonte 200%, preservando o design aprovado.
2. **Triar e remediar as dependências reportadas**, separando impacto Linux/runtime/Windows/ferramentas; atualizar somente em alteração autorizada com testes completos.
3. **Corrigir foco encoberto e legibilidade da revisão pública** (A03/A04), com testes reais por teclado e posições dos controles, além de overflow.
4. **Revisar os placeholders e o acesso do administrador:** remover texto provisório e definir entregas concretas de conta/privacidade, sem prometer recursos não implementados.
5. **Preparar um plano de piloto/produção separado:** domínio/HTTPS/proxy, segredos, backup/restauração, monitoramento, política de abuso/telefone e testes representativos de carga/dispositivos antes de expor dados reais.

Essas são recomendações; nenhuma foi implementada automaticamente. Em particular, A01 e A03 exigem autorização para modificar o produto. A ordem de preparação operacional não autoriza deploy.

## 10. Conclusão

**A aplicação já oferece uma base funcional e coerente para o cliente agendar e o administrador operar os fluxos principais, e está pronta para seu teste manual imediato. Ainda não oferece uma experiência consistente em todas as condições de acessibilidade verificadas e não deve ser considerada pronta para uso real irrestrito.**

A prioridade concreta é corrigir a sobreposição de Clientes, depois foco/legibilidade e triagem de segurança. Os testes aprovados comprovam os cenários cobertos, não invalidam os problemas adicionais reproduzidos. O ambiente fica rodando com dados fictícios; ambientes anteriores, fontes e bancos originais foram preservados. Nenhum commit, push, PR, merge ou deploy foi realizado.
