# Fechamento funcional e lançamento — 15/12/2026

**Ainda NÃO PRONTO para lançamento completo. Base técnica PRONTA PARA HOMOLOGAÇÃO isolada.** Há recursos visíveis sem função real e integrações que exigem decisão/configuração/validação do proprietário. Não foi demonstrado novo P0 explorável; isso não equivale a garantia de ausência de risco.

## Atualização de escopo — WhatsApp manual

O proprietário retirou Cloud API, disparos automáticos, webhooks, filas e serviços pagos do lançamento. O canal escolhido é contato manual via wa.me; manter também o botão administrativo para cliente. Formulário/automação históricos não são bloqueadores obrigatórios desse escopo. Endereço expressamente confirmado. Consulte [adendo atual](RELATORIO_WHATSAPP_MANUAL.md) e [contrato do contato](../frontend/docs/whatsapp-contact.md) para implementação e testes mais recentes. As contagens abaixo registram a rodada anterior; não implicam nova execução do backend neste adendo.

## Entregas concretas

- [Inventário e plano completo de PRs](../frontend/docs/full-functional-inventory.md).
- [65 funcionalidades com estado, existência, lacuna, dependência, custos, riscos, implementação e testes](../frontend/docs/functional-inventory/features.md).
- [257 controles/handlers e localização de código](../frontend/docs/functional-inventory/controls.csv); [96 módulos e alcance](../frontend/docs/functional-inventory/source-files.json); [31 rotas backend](../frontend/docs/functional-inventory/backend-routes.json); [assets/legado](../frontend/docs/functional-inventory/entrypoints-and-assets.md).
- [Preparação operacional anterior preservada](../../lourenco-production-readiness/reports/RELATORIO_PRONTIDAO.md): arquitetura, hospedagem, custos, persistência, backup/restore, health/CI, segurança, rollback e responsáveis. Seus 24 arquivos continuam com os hashes aprovados nesta etapa. Nenhum desses patches foi publicado ou integrado.

## Classificação e bloqueadores

29 FUNCIONAL, 18 PARCIAL, 2 SIMULADA, 11 NÃO IMPLEMENTADA, 5 BLOQUEADA POR CONFIGURAÇÃO EXTERNA. Todos os templates catalogados foram classificados; não se alega 100% de cobertura de estados runtime, aparelhos físicos ou integrações. Recursos futuros/legados não alcançáveis são separados das promessas visíveis.

| Prioridade | Evidência e efeito | Fechamento |
| --- | --- | --- |
| P1 funcional | Sino abre apenas planos; sem eventos/push. Avaliação média é travessão, sem coleta. Segurança não edita conta; recuperação self-service ausente. | PRs pequenas F5/F7 e decisão de avaliações; não declarar esses recursos completos nem esconder função aprovada para passar |
| P1 integração | WhatsApp/Maps têm valores do proprietário, mas conta e pin não foram comprovados. Sem e-mail/formulário/provedor. Nenhuma mensagem automática enviada. | Proprietário validar número/local/recebimento e escolher canal. Implementação de formulário/outbox só após dados/contrato/provider |
| P1 operação | Domínio, TLS público, volume persistente, backup externo/restore e alertas não provisionados; patches operacionais ainda locais. | Revisar plano anterior, aprovar infraestrutura e repetir homologação no provedor; não expor agora |
| P1 segurança/abuso | npm audit confirma backend 1 crítico/1 baixo e frontend 1 crítico/4 moderados; contador por telefone não prova posse; com/sem país são identidades distintas. | Triagem/patch de dependências em PR própria e plano de identidade/legado/abuso aprovado; nenhuma normalização ou fusão automática |
| P2 manutenção/produto | history.state.idx; UI diária sem intervalo; multi-serviço admin não exposto; valor de concluídos não é pagamento. Imagem public/ideia-desktop.png é referência servível, não painel real; Inertia / e /dashboard são starters. | Decisões e limpeza de superfície F8/F9, sem criar contas de clientes ou pagamentos para preencher template |

## Implementado com segurança agora

Na branch frontend feat/functional-contact-foundation: configuração pública validada sem fallbacks fictícios; contato em todas as etapas públicas; links reais quando configurados, estados honestos quando ausentes; WhatsApp admin com país explicitamente confirmado e sem nome/reserva no destino; Sobre/Segurança com informação real, versão configurável e links legais seguros; gate sintático, testes e correções locais de reflow/contraste do novo diálogo. Sem mudança de backend, API, auth/CSRF, preço, regra de reserva, migration, dependência ou lockfile.

O número recebido +55 38 9983-9463 foi preservado exatamente, sem adicionar 9. O proprietário repetiu o endereço em resposta à pergunta de confirmação; a conta WhatsApp segue sem confirmação expressa. Endereço: Rua Quatro Vintens, 320, Serra Dos Cristais, Diamantina MG, 39100-000, Brasil. Maps é busca textual, não pin oficial validado. Criado apenas .env.local novo e ignorado neste worktree com esses dados públicos; não há e-mail inventado nem segredo. Nenhum contato externo foi realizado.

Abrir WhatsApp/mailto não significa envio/entrega. A proteção contra abuso da API não impede spam em um número público. Formulário com feedback confiável exige destinatário/remetente reais, provedor, quotas, validação e recibos; o contrato proposto está no plano. Avaliações nunca foram inventadas. Automação de confirmação, lembrete e cancelamento é decisão separada, com opt-in/política de posse do número, outbox/restart/idempotência, rechecagem de estado e webhooks seguros. Não é obrigatória por mera presença de um link manual, mas não pode ser prometida sem entrega real.

## Testes reais e limites

| Verificação | Resultado | Evidência |
| --- | --- | --- |
| Frontend Vitest | 408/408, 24 arquivos, rodada final com --maxWorkers=2 | frontend-tests-final.log |
| Backend unitários | 151/151 | backend-unit.log |
| Backend funcionais | 244/244 | backend-functional.log |
| Tipos, lint e build dos dois | Aprovados; dois avisos Fast Refresh preexistentes | logs *-typecheck/lint/build.log e backend-checks.json |
| E2E desktop e mobile | 50/50 em cada; zero retries/skips na rodada final | e2e-desktop-final.log, e2e-mobile.log |
| Rechecagem final do contato | 6/6 após o ajuste exclusivo de contraste; F1/F2/F3 nos dois projetos | e2e-contact-final.log |
| Configuração de contato | Ausente recusa 1; válida sintaticamente 0; insegura recusa 1 | public-contact-probes.json |
| Bundle com dados públicos recebidos | 10 combinações largura/fonte, lang/locale pt-BR; API 503 simulada, zero acesso externo | configured-public/result.json |
| Preservação E2E | True nas três execuções finais; temporários e processos próprios limpos | desktop-final-full/mobile/contact-final, preservation.json |

Os 50+50 cenários completos antecedem somente o último ajuste local de cor do CTA; as seis regressões finais incluem a medição de contraste e cobrem os três novos fluxos nos dois projetos. Vitest/tipos/lint/build foram revalidados conforme as alterações; não se apresentam as execuções intermediárias como se todas tivessem passado. Backend sem patches novos aqui tem 151+244; os 153+247 do relatório operacional anterior incluem testes adicionais daquele worktree.

F1 usa API/banco reais e intercepta a navegação wa.me para página sintética, sem enviar. F2 valida estados não configurados e configurações verdadeiras. F3 usa 320/360/390/768/1440 px a 100/200%, limites geométricos, foco/teclado e contraste. A revisão de capturas detectou herança de link dourado em botão escuro: tokens davam 2,40:1; o override usa foreground primário branco, com 16,08:1 medidos no navegador final. O teste de reflow falhou antes do campo/ações locais (490 px de scroll para 248 px de largura) e passou após reutilizar panel-input e empilhar ações. Não foi utilizado overflow hidden global nem reduzida a fonte.

Falhas intermediárias do harness, com causa registrada: primeiro backend faltava env sintético; flag --suite foi interpretada sem o filtro desejado e um teste excedeu timeout em temporário de disco; comandos corrigidos para test unit/functional e TMPDIR=/dev/shm. LOG_LEVEL=silent impossibilitava o teste real de logs, corrigido para error. Três testes novos usavam fireEvent.cancel inexistente, substituído pelo evento nativo. F2 usava nome Configurações quando o botão real é Config. Em uma rodada, criar nosso novo .env.local durante o runner alterou seu fingerprint: diferença comprovada exclusivamente nessa criação; rodadas finais congelaram a configuração e preservaram os arquivos.

Uma repetição de npm test com 24 workers enquanto Chrome executava teve seis timeouts de 5000 ms, sem divergência de valor; com dois workers a mesma suíte passou sem mudar limites/asserções. Seu log integral foi sobrescrito na repetição; o registro extraído permanece em frontend-tests-24-workers-timeouts.txt, além das saídas da ferramenta. O primeiro ensaio do bundle configurado usou dist antigo porque a cadeia de build havia parado num erro TypeScript da chave width duplicada no JSON de medição; corrigida a chave e refeito o build, passou. Não houve mudança de testes para ocultar defeito de aplicação.

Chrome com viewports simulados, não aparelhos físicos. Outros motores, leitores de tela, métricas Web Vitals em aparelhos lentos e apps WhatsApp/Maps/e-mail/telefone reais não foram validados. Não houve publicação de review fictícia, mensagem, ligação, contratação, domínio público ou recurso pago. Backups/restore/restart/HTTPS do ensaio de produção anterior continuam documentados, não foram repetidos contra banco real nesta etapa.

## Próximas decisões e execução

1. Revisar F0/F1: inventário e patch de contatos/informação verdadeira; separar os commits/PRs de documentação e código quando for publicar.
2. Proprietário confirma conta WhatsApp e pin; fornece e-mail/links oficiais; escolhe formulário ou canal manual, fonte de avaliações, tipos/canais de alertas e responsável pela recuperação. Não enviar chaves/senhas na conversa.
3. Implementar contato entregue e central interna conforme contrato aprovado; depois integrações automáticas aprovadas. Cada recurso precisa evidência real de resultado, incluindo falha, replay, reinício, autorização e minimização.
4. Resolver dependências/abuso e concluir configuração comercial/legal; revisar/integrar preparação operacional anterior em PRs separadas; infraestrutura somente após autorização específica.
5. Homologar no provedor com dados sintéticos e aparelhos reais, restore externo e lista de aceite por item. Liberação controlada somente sem promessa visível quebrada/simulada e com responsável operacional.

Roteiro detalhado por PR, componente, dependência, risco, testes e aceite: docs/full-functional-inventory.md.

## Worktrees e preservação

- Frontend: /home/sid/.local/share/lourenco-functional-closure/frontend; branch feat/functional-contact-foundation; HEAD f9997d97b410015bf914f2305bbe6879c9ab5cf3.
- Backend: /home/sid/.local/share/lourenco-functional-closure/backend; branch audit/full-functional-inventory; HEAD 8ec82e3f98d27f2253beb8bca0d2aabf2a791285; Git limpo.
- Mains remotas consultadas novamente e inalteradas; pastas principais mantêm branches/HEADs anteriores e main local anterior. Backend principal mantém package-lock.json modificado e types/ não rastreado. Nenhum checkout/stash/reset/clean foi usado.
- Demonstração protegida lourenco-product-demo e portas 5195/3355 não receberam leitura de arquivo, SQL, HTTP nem gestão de processos. Nenhum checksum de banco ativo foi feito. Env/bancos/locks antigos não foram alterados.
- Nenhum commit/push/PR/merge/deploy nesta etapa. São alterações locais e plano de PRs para revisão; não há SHA novo para apresentar.

## Arquivos candidatos frontend (29)

- `.env.example`
- `README.md`
- `docs/full-functional-inventory.md`
- `docs/functional-inventory/backend-routes.json`
- `docs/functional-inventory/controls.csv`
- `docs/functional-inventory/controls.json`
- `docs/functional-inventory/coverage.json`
- `docs/functional-inventory/entrypoints-and-assets.md`
- `docs/functional-inventory/features.json`
- `docs/functional-inventory/features.md`
- `docs/functional-inventory/source-files.json`
- `e2e/real-integration.e2e.ts`
- `package.json`
- `scripts/check-public-contact.mjs`
- `src/components/admin/CustomerWhatsApp.test.tsx`
- `src/components/admin/CustomerWhatsApp.tsx`
- `src/components/admin/CustomersDashboard.test.tsx`
- `src/components/admin/CustomersDashboard.tsx`
- `src/components/admin/SettingsDashboard.test.tsx`
- `src/components/admin/SettingsDashboard.tsx`
- `src/components/booking/BookingConfirmed.tsx`
- `src/components/booking/PublicContactLinks.test.tsx`
- `src/components/booking/PublicContactLinks.tsx`
- `src/index.css`
- `src/lib/contact.ts`
- `src/lib/contactConfig.test.ts`
- `src/lib/contactConfig.ts`
- `src/pages/PublicPage.test.tsx`
- `src/pages/PublicPage.tsx`

Manifesto SHA-256: candidate-manifest.json. Não inclui .env.local, bancos, caches, screenshots ou relatórios temporários. Os JSON/CSV sob docs/functional-inventory são documentação intencional de rastreabilidade, sem credenciais, e não dumps de dados de clientes.

## Comandos

Frontend: npm test -- --maxWorkers=2; npm run typecheck; npm run lint; npm run build; npm run check:public-contact. Backend: python3 ../scripts/backend-checks.py (gera env sintético e exige SQLite isolado pelo bootstrap). E2E sequenciais conforme documentação. Relatórios e capturas permanecem fora do Git.

