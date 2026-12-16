# Prontidão para produção — Lourenço Barbearia

Data: 15/12/2026. **PRONTO PARA HOMOLOGAÇÃO — NÃO LIBERADO PARA CLIENTES REAIS.**

Não foi demonstrado bloqueador P0 explorável nos ensaios executados. Persistem cinco gates P1 de liberação: persistência configurada no provedor, backup externo/recuperação integral, domínio/transporte/borda públicos, decisão sobre abuso sem posse do telefone e contato/privacidade reais. Os avisos npm incluem severidade crítica, mas sua aplicabilidade é condicional; não foram descartados nem corrigidos automaticamente.

## Entrega concreta

- Plano completo de auditoria, arquitetura, comparação de hospedagem, implantação, primeiro admin, configuração comercial, backup/restauração, rollback, checklist e responsabilidades: [plano operacional](../backend/docs/production-launch-plan.md).
- Configuração e CI frontend: [produção frontend](../frontend/docs/production.md).
- Backend: caminho SQLite absoluto obrigatório em produção, defaults dev/test preservados, geração de schema restrita a dev, health sem sessão e sem dados internos, backup online consistente/restore sem sobrescrita, job/timer locais, proxy/serviço/ambientes de exemplo e CI.
- Frontend: CI de qualidade e E2E manual, orientação de mesma origem, proteção de variantes de ambiente. Não houve mudança visual, de regras de agendamento, dependências/locks, migrations ou contratos existentes; foi acrescentado somente o endpoint operacional GET /healthz e a exigência de configuração de produção explicada.

## Bases e isolamento

- Backend main remota: `8ec82e3f98d27f2253beb8bca0d2aabf2a791285`.
- Frontend main remota: `f9997d97b410015bf914f2305bbe6879c9ab5cf3`.
- Worktrees: `/home/sid/.local/share/lourenco-production-readiness/backend` e `/home/sid/.local/share/lourenco-production-readiness/frontend`.
- Branch local nos dois: `chore/production-readiness`. HEADs permanecem nas bases; alterações locais não commitadas. Mains locais e branches previamente abertas não foram movidas; fetch atualizou somente referências remotas.
- Demonstrações, .env e bancos preexistentes não foram acessados/alterados. Em especial /home/sid/.local/share/lourenco-product-demo e portas 5195/3355 não receberam requisições ou comandos de gerenciamento.
- Backend de produção foi executado em loopback; Nginx Docker escutou somente 127.0.0.1 com certificado sintético. Os processos/containers próprios foram encerrados ao final. Nenhum endereço público foi aberto, nenhum serviço contratado e nenhuma mensagem enviada.

## Resultados

| Suíte | Resultado |
| --- | --- |
| Backend unitários | 153 aprovados |
| Backend funcionais | 247 aprovados |
| Frontend Vitest | 395 aprovados, 21 arquivos |
| E2E desktop | 47 aprovados |
| E2E mobile | 47 aprovados |
| Typecheck, lint, build dos dois | Aprovados; dois avisos Fast Refresh preexistentes frontend |
| npm ci do build backend --omit=dev | Aprovado; avisos de audit permanecem |
| Build + HTTPS Nginx + SQLite persistente | 10 grupos de provas adicionais aprovados |
| Caminho SQLite / YAML / timer | 4 probes de startup; YAML e expressão de calendário conferidos localmente |

Os 94 E2E usam HTTP/Lucid/SQLite reais em cópias de desenvolvimento isoladas; alguns cenários de erro usam interceptações declaradas. O ensaio HTTPS adicional usa SPA dist, API NODE_ENV=production e somente dependências de produção. Não é um teste num provedor público nem aprovação de certificado autoassinado para uso real. CI foi preparada mas não publicada/executada no GitHub. A sintaxe YAML não substitui a primeira execução dos workflows.

Foi comprovado no build: login em navegador com cookies Secure/HttpOnly; configuração inicial e serviços/semana; agendamento público com dois serviços totalizando R$70 em snapshots; recusa sem CSRF; autorização; ETag antigo; oferta alterada 409 sem nova reserva; validação 422; proteção de reserva contra bloqueio; reinício preservando reserva e sessão; indisponibilidade upstream 502; backup online e restore para arquivo NOVO com integridade/FKs; proxy recusando Host não permitido e sobrescrevendo IP encaminhado do cliente antes de aplicar limite. A agenda compilada com reserva visível passou em 5 larguras × 2 fontes; a matriz completa de cinco seções está nos E2E.

Achado operacional concreto: cinco GETs anônimos do catálogo criaram cinco sessões. A exceção stateless de availability foi preservada, não generalizada. O proxy limita antes da aplicação; isso não constitui proteção absoluta contra abuso distribuído. Limiter da aplicação é em memória por processo, portanto não usar cluster/autoscaling sem projeto novo. O store possui GC probabilístico, não uma quota global de sessões.

Falhas iniciais foram investigadas e preservadas em logs: duas fixtures novas tinham SQL/API de schema incorretos; corrigidas sem reduzir as verificações. O harness usava flag --force inexistente no seeder e aguardava mudança do botão antes da confirmação de login; passou a aguardar a resposta real e sessão válida. Capturas iniciais estavam no início de animação/carregamento; as finais aguardaram opacidade completa e reserva renderizada. Nenhuma dessas ocorrências foi tratada como validação aprovada sem nova execução.

## Recomendação e decisões necessárias

Recomendação: uma VPS Linux 2 GiB, Node 24 LTS (um processo), Nginx com origem única e SQLite em /var/lib/lourenco fora dos releases. Não há motivo demonstrado para migrar automaticamente para PostgreSQL nesta agenda pequena. Isso não oferece alta disponibilidade; expansão exige novo projeto de banco/limitador.

Referência verificada: [DigitalOcean 2 GiB US$12/mês](https://www.digitalocean.com/pricing/droplets), mais backup externo, domínio, impostos/câmbio e manutenção. Reserva de orçamento sugerida de US$12–17/mês não é proposta contratual; depende do armazenamento escolhido. Domínio .br tem referência oficial de R$40/ano. Comparação com Render/Pages/PG e fontes está no plano operacional. Não houve contratação ou criação de billing.

Antes da próxima execução, o proprietário precisa decidir: provedor/região/domínio/orçamento; operador responsável; contato, serviços/preços/horários reais; política de privacidade/cancelamento/retenção; aceitação ou mitigação do abuso; destino/chave/alertas de backup externo; tratamento/exceção fundamentada dos avisos de dependências. Recomendação de ordem: revisar patch de persistência/health e operação, habilitar CI, corrigir dependências em PR separada, configurar homologação real autorizada, executar gates e então pedir go/no-go do proprietário.

A proposta não entrega notificações, pagamentos, recuperação de senha por email ou cancelamento público. Configurações Sobre ainda têm placeholder, e contato público está vazio: não confundir o visual aprovado com operação comercial finalizada. Nenhum texto jurídico, contato real ou integração foi inventado.

## Evidências e reprodução

- `production-stage.json`, `stage-final.log`, `production-api.log`, `production-migrations.log`: provas de produção sintética; sem dados reais.
- [Confirmação pública HTTPS](https-public-confirmation.png) e [agenda HTTPS](https-admin-agenda.png): capturas finais inspecionadas.
- `desktop/` e `mobile/`: HTML Playwright, capturas, medidas e provas de preservação dos próprios worktrees de teste.
- `backend-checks.json`, `frontend-checks.json`, logs individuais e `database-path-probes.json`: resultados locais.
- `backend-audit*.json`, `frontend-audit*.json`: audit atualizado normal/produção, sem npm audit fix. Backend 1 crítico/1 baixo; frontend 1 crítico/4 moderados.
- `candidate-inventory.json` lista arquivos; `candidate-manifest.json` fixa seus hashes. Estes testes validam as bases mais as alterações locais, não apenas os SHAs de main.
- Runtimes e bancos sintéticos estão em `../runtime/stage-*`; credenciais/chaves sintéticas são privadas nesses diretórios, fora de Git. Não são contas de lançamento.

Para reproduzir: instalar npm ci nos worktrees; `python3 /home/sid/.local/share/lourenco-production-readiness/scripts/checks.py backend` e o mesmo comando com `frontend`. Depois `cd backend/build && npm ci --omit=dev`. O harness completo é `node /home/sid/.local/share/lourenco-production-readiness/scripts/stage.mjs`; requer Docker/OpenSSL/Chrome locais, gera runtime NOVO e encerra apenas seus processos. E2E: no frontend, `TMPDIR=/dev/shm E2E_BACKEND_PATH=/home/sid/.local/share/lourenco-production-readiness/backend E2E_BROWSER_CHANNEL=chrome npm run test:e2e -- --project=desktop` e depois mobile; arquivar relatórios entre rodadas. Não apontar nada à demonstração existente.

Limites: não se verificaram domínio/CA pública/renovação/firewall/backup remoto/alertas reais, carga sustentada, dispositivos físicos ou leitores de tela. Não houve scanner de histórico completo de segredos ou scanner CVE de SO/imagem. Os ensaios não substituem esses gates. Retenção, RPO/RTO e responsabilidades propostos ainda precisam aprovação e prova no provedor escolhido.

## Arquivos locais para revisão

### backend (19 arquivos)

- `.github/workflows/ci.yml`
- `.gitignore`
- `adonisrc.ts`
- `app/middleware/health_middleware.ts`
- `config/database.ts`
- `deploy/backup-run.mjs`
- `deploy/lourenco-api.service`
- `deploy/lourenco-backup.service`
- `deploy/lourenco-backup.timer`
- `deploy/nginx.conf.example`
- `deploy/production.env.example`
- `deploy/sqlite-copy.mjs`
- `deploy/staging.env.example`
- `docs/production-launch-plan.md`
- `docs/production-readiness-audit.md`
- `start/env.ts`
- `start/kernel.ts`
- `tests/functional/health.spec.ts`
- `tests/unit/sqlite_copy.spec.ts`

### frontend (5 arquivos)

- `.github/workflows/ci.yml`
- `.github/workflows/real-e2e.yml`
- `.gitignore`
- `README.md`
- `docs/production.md`

**Sem commits, pushes, PRs, merge, deploy público ou alterações em bancos reais.** Encerrada a preparação; aguardar revisão e autorização da próxima etapa.
