# Verificação final antes dos commits — 07/12/2026

**Parecer: favorável à autorização de um commit por repositório e push para as PRs existentes, após sua autorização explícita. Nada foi staged, commitado ou publicado. Não é autorização de merge/deploy.**

## 1. Demonstração: cronologia e limites da investigação

Consulta SQLite exclusivamente com `mode=ro` e `PRAGMA query_only=ON`, sem iniciar servidores ou fazer requisições à demonstração. Nenhum dado foi alterado, restaurado ou apagado.

| Evidência de 03/12 | Horário em America/Bahia (UTC−03) |
| --- | --- |
| Registro pós-QA da demonstração: 8 reservas | 14:17:48 |
| `created_at` da reserva 9 | **15:06:27** |
| `created_at` da reserva 10 | **15:10:37** |
| Snapshot inicial da estabilização (`preservation-before.json`) | **15:16:07** |
| mtime do SQLite observado na investigação anterior | 16:22:32 |

**Correção da interpretação anterior:** pelos timestamps persistidos, as duas reservas antecedem o snapshot inicial da estabilização e também a Etapa 1.1. O mtime/hash posterior não identifica a criação dessas reservas: qualquer escrita de sessão ou checkpoint pode modificar o arquivo. Não existe cópia do banco no snapshot inicial para demonstrar conteúdo histórico além desses metadados, nem trilha imutável de auditoria; não atribuo autoria com base apenas neles.

Os logs da demonstração não contêm access log dos POSTs bem-sucedidos nesse intervalo; `backend.log` termina às 14:18:34 de 03/12. O model usa timestamps automáticos, e o esquema não guarda endpoint/IP/ator da criação. **Não foi possível comprovar quem criou as reservas nem distinguir navegador manual de chamada direta à API.** Não há fundamento para atribuí-las aos testes de estabilização.

A configuração da demonstração aponta intencionalmente para 127.0.0.1:3344/5184. Scripts antigos `qa-*.mjs` na pasta da demonstração usam essas URLs, fora dos worktrees de correção. Já os testes de estabilização não contêm esses destinos: backend usa `:memory:` com guard antes de migrations e helpers temporários; E2E usa cópias `lourenco-real-e2e-*`, exclui `.env`/`tmp`, define portas aleatórias e valida o caminho real do SQLite e um token de isolamento. O probe visual usa APIs simuladas. Configuração, código e evidências não indicam direcionamento dos testes ao banco da demonstração.

Na inspeção atual não há processos da demonstração nos PIDs históricos 58330/58331; não os reiniciei. O hash atual do SQLite coincide com o da revalidação de 07/12, preservando a divergência histórica em vez de sobrescrevê-la.

## 2. Remotos, escopo e arquivos

Consulta ao GitHub confirmou PRs abertas, com head no próprio repositório e **sem avanço desde os SHAs originais**:

- Backend #22, `feat/admin-panel`: `34171462fda2834104678d82b12a159ec2c95bc9`.
- Frontend #14, `feat/admin-panel`: `41bf8764da11703216b2e5dd19f16bb785218dbf`.

Worktrees locais continuam em `fix/pr22-stabilization` e `fix/pr14-stabilization`, nos mesmos HEADs. `git status`, `git diff --stat` e `git diff --check` conferidos; não há exclusões ou staging. O stat contempla 18 arquivos rastreados no backend e 16 no frontend; com 1 e 3 novos, são **19 em cada um**.

Todos os 38 arquivos coincidem por SHA-256 com a revalidação aprovada de 07/12: backend 149 unitários + 241 funcionais, frontend 375, E2E 37 desktop + 37 mobile, typecheck/lint/build aprovados. Esta verificação não alterou código nem precisou repetir as suítes. A lista não inclui `.env`, lockfiles, bancos, logs, traces, capturas, dependências ou builds. A inspeção e varredura básica de assinaturas não indicaram credenciais reais; os dados de teste são sintéticos. Relatórios/evidências locais ficam fora dos commits. A lista exata e hashes estão em `final-review-manifest.json`.

### Backend — 19 arquivos

```text
app/controllers/bookings_controller.ts
app/controllers/customers_controller.ts
app/middleware/customer_lookup_rate_limit_middleware.ts
app/services/booking_creation_service.ts
app/services/booking_offer.ts
app/validators/booking.ts
docs/public-booking-creation-api.md
docs/rate-limiter.md
tests/functional/admin_booking_management.spec.ts
tests/functional/admin_customers_booking.spec.ts
tests/functional/csrf_session_amplification.spec.ts
tests/functional/customer_and_admin_auth.spec.ts
tests/functional/public_booking_creation.spec.ts
tests/functional/public_booking_policy.spec.ts
tests/functional/stateless_availability.spec.ts
tests/unit/admin_booking_management.spec.ts
tests/unit/booking_creation.spec.ts
tests/unit/migration_ten_minute_hours.spec.ts
tests/unit/public_booking_policy.spec.ts
```

### Frontend — 19 arquivos

```text
docs/admin-schedule-management.md
docs/public-booking-flow.md
e2e/backend-fixture.stub
e2e/booking-selection.e2e.ts
e2e/fixtures/calendar-integration.html
e2e/real-integration.e2e.ts
src/components/admin/CustomersDashboard.tsx
src/components/admin/ProfileMenu.tsx
src/hooks/usePublicBooking.ts
src/index.css
src/lib/api.test.ts
src/lib/api.ts
src/lib/booking.ts
src/lib/bookingOffer.ts
src/lib/bookingPolicy.test.ts
src/pages/PublicPage.test.tsx
src/pages/PublicPage.tsx
src/test/CalendarIntegrationPreview.tsx
src/test/bookingFixtures.ts
```

## 3. Alterações potencialmente desnecessárias

Não identifiquei funcionalidades do TODO, refatoração ampla ou mudanças visuais além dos reparos aprovados. Os efeitos de layout de Clientes/Perfil corrigem as falhas de foco/interação da Etapa 1. O CSS limita contenção/reflow; comentários e quebras de linha de payload acompanham as correções. Nenhum deles exige retirada para publicar.

`CalendarIntegrationPreview.tsx` e seu HTML são fixtures reprodutíveis de desenvolvimento, com sessão real, para os 12 cenários de calendário. **São testes intencionais, não evidências temporárias nem nova navegação de produção.** A ausência de editor em Config. continua explícita. Nenhuma migration ou dependência foi alterada pelas correções.

## 4. Integração e ordem segura futura

Contrato confirmado: `reviewedServices` obrigatório com ID/nome/preço/duração, mesma composição/ordem de `serviceIds`; tipos estritos e campos extras recusados. A comparação acontece depois do writer lock e antes de cliente/reserva, dentro da transação. O servidor calcula preços/snapshots dos models, não do payload. Oferta alterada/removida/inativa retorna **409 BOOKING_OFFER_CHANGED**, distinto do conflito de vaga. O frontend invalida revisão/horário, atualiza catálogo, explica diferenças e exige novas etapas/reconfirmação, preservando os contatos. Falha de catálogo impede uso da revisão antiga; resposta perdida/201 incompatível vira resultado incerto sem retry automático.

Não há caminho legado para confirmar termos obsoletos: corpo ausente/malformado recebe 422; termos divergentes recebem 409. O cliente normal não avança sem nova revisão. Uma API pública não pode comprovar leitura humana: cliente customizado pode declarar os termos atuais sem mostrar tela, mas não consegue impor preço diferente do catálogo. Comparação por valores permite retorno aos mesmos termos; não é promessa de preço antigo nem assinatura jurídica.

**Ordem de implantação posterior à revisão/merge, não executada:**

1. Preparar entrega conjunta e impedir temporariamente novas confirmações públicas durante a troca; manter a proteção até não haver instância antiga atendendo POSTs.
2. Atualizar **backend primeiro**, com validação obrigatória em todas as instâncias. Avaliar backup e as cinco migrations originais da PR #22 segundo o procedimento testado; as correções não acrescentam migrations. Não usar bancos de demonstração/habituais para esse procedimento.
3. Atualizar frontend, conferir API_URL/origem corretas, atualizar cache de HTML e orientar recarga de abas antigas. Cliente antigo contra backend novo recebe 422 e não cria reserva.
4. Validar o par de versões e os casos de oferta alterada antes de reabrir confirmações. Se rollback for necessário, fechar confirmações antes e não remover a validação para “compatibilizar” clientes antigos.

Publicar commits nas branches não é essa implantação. Não há workflows `.github` nestes HEADs; webhooks/integrações externas de deploy não são verificáveis por esta inspeção e devem ser confirmados pelo proprietário antes do push.

## 5. Riscos e autorização

Restam a autoria não comprovada das reservas históricas, ausência de verificação de posse do telefone/idempotência pública, rate limiting em memória por processo e configuração futura de TLS/CORS/TRUST_PROXY. A cobertura é Chrome headless, sem certificação de outros motores/dispositivos/leitor de tela. Não surgiram novos bloqueadores de código no escopo revisado. O contrato exige atualização conjunta; páginas antigas não continuam agendando até recarregar.

**Recomendo autorizar os commits/pushes das correções revisadas**, um por repositório, preservando o histórico original como pai. A autorização ainda não foi dada e esta etapa terminou sem commit/push/merge/deploy ou mudança da main. Nenhum problema foi escondido por teste desativado; as correções das Etapas 1 e 1.1 permanecem integrais.

## 6. Comandos exatos, ainda não executados

Ver **[COMANDOS_PUBLICACAO.md](COMANDOS_PUBLICACAO.md)**: blocos separados para backend e frontend, com caminhos explícitos, branch/HEAD/origin esperados, índice inicialmente vazio, fetch do head da PR, comparação de SHA antes de staging, lista fechada de arquivos, commit descritivo e push normal `HEAD:refs/heads/feat/admin-panel`. A sintaxe foi conferida somente com `bash -n`.

Isso acrescenta commits ao trabalho do colaborador, sem reescrever seus commits ou copiar arquivos sobre outra branch. Se o remoto mudar antes do fetch, o guard interrompe; se mudar depois, o push sem force é recusado. Nesse caso, revisar as diferenças e combinar nova integração; não executar reset, rebase ou force push automaticamente.
