# Comandos para incorporar as correções — somente após autorização

Não executados nesta verificação. Executar backend e depois frontend. Os comandos acrescentam um commit sobre o HEAD original do colaborador e fazem push normal para a branch das PRs existentes. Não criam PR, não alteram main, não usam force, reset, stash, rebase ou checkout.

Cada bloco é uma execução isolada de Bash com parada em erro. Se o SHA local/remoto divergir, se existir algo staged ou se o push for recusado, interromper e revisar as mudanças concorrentes; não insistir com force. Os arquivos listados são exatamente os do manifesto revisado. Antes de executar, conferir que continuam iguais a `final-review-manifest.json`; mudanças posteriores exigem nova revisão.

## Backend

```bash
bash <<'BASH'
set -euo pipefail
cd /home/sid/.local/share/lourenco-stabilization/backend
test "$(git remote get-url origin)" = "https://github.com/alissonrochas/lourenco-backend.git"
test "$(git branch --show-current)" = "fix/pr22-stabilization"
test "$(git rev-parse HEAD)" = "34171462fda2834104678d82b12a159ec2c95bc9"
git diff --cached --quiet
git fetch origin refs/heads/feat/admin-panel
test "$(git rev-parse FETCH_HEAD)" = "34171462fda2834104678d82b12a159ec2c95bc9"
git diff --check
git add -- \
  app/controllers/bookings_controller.ts \
  app/controllers/customers_controller.ts \
  app/middleware/customer_lookup_rate_limit_middleware.ts \
  app/services/booking_creation_service.ts \
  app/services/booking_offer.ts \
  app/validators/booking.ts \
  docs/public-booking-creation-api.md \
  docs/rate-limiter.md \
  tests/functional/admin_booking_management.spec.ts \
  tests/functional/admin_customers_booking.spec.ts \
  tests/functional/csrf_session_amplification.spec.ts \
  tests/functional/customer_and_admin_auth.spec.ts \
  tests/functional/public_booking_creation.spec.ts \
  tests/functional/public_booking_policy.spec.ts \
  tests/functional/stateless_availability.spec.ts \
  tests/unit/admin_booking_management.spec.ts \
  tests/unit/booking_creation.spec.ts \
  tests/unit/migration_ten_minute_hours.spec.ts \
  tests/unit/public_booking_policy.spec.ts
git diff --cached --check
git diff --cached --stat
git commit -m "fix: protect customer privacy and validate reviewed booking offers"
git merge-base --is-ancestor "34171462fda2834104678d82b12a159ec2c95bc9" HEAD
git push origin HEAD:refs/heads/feat/admin-panel
BASH
```

## Frontend

```bash
bash <<'BASH'
set -euo pipefail
cd /home/sid/.local/share/lourenco-stabilization/frontend
test "$(git remote get-url origin)" = "https://github.com/alissonrochas/lourenco-frontend.git"
test "$(git branch --show-current)" = "fix/pr14-stabilization"
test "$(git rev-parse HEAD)" = "41bf8764da11703216b2e5dd19f16bb785218dbf"
git diff --cached --quiet
git fetch origin refs/heads/feat/admin-panel
test "$(git rev-parse FETCH_HEAD)" = "41bf8764da11703216b2e5dd19f16bb785218dbf"
git diff --check
git add -- \
  docs/admin-schedule-management.md \
  docs/public-booking-flow.md \
  e2e/backend-fixture.stub \
  e2e/booking-selection.e2e.ts \
  e2e/fixtures/calendar-integration.html \
  e2e/real-integration.e2e.ts \
  src/components/admin/CustomersDashboard.tsx \
  src/components/admin/ProfileMenu.tsx \
  src/hooks/usePublicBooking.ts \
  src/index.css \
  src/lib/api.test.ts \
  src/lib/api.ts \
  src/lib/booking.ts \
  src/lib/bookingOffer.ts \
  src/lib/bookingPolicy.test.ts \
  src/pages/PublicPage.test.tsx \
  src/pages/PublicPage.tsx \
  src/test/CalendarIntegrationPreview.tsx \
  src/test/bookingFixtures.ts
git diff --cached --check
git diff --cached --stat
git commit -m "fix: stabilize booking UI and require renewed offer confirmation"
git merge-base --is-ancestor "41bf8764da11703216b2e5dd19f16bb785218dbf" HEAD
git push origin HEAD:refs/heads/feat/admin-panel
BASH
```

O segundo teste de SHA usa o FETCH_HEAD recém-buscado, não uma referência remota possivelmente antiga. O push sem force será recusado se houver avanço incompatível entre o fetch e o push; o commit local e o trabalho remoto ficam preservados. Nesse caso, o plano de integração deve ser revisto antes de qualquer rebase/merge. Esses comandos publicam nas PRs #22 e #14, não fazem deploy nem merge. Integrações externas/webhooks do GitHub devem ser confirmados pelo proprietário; não há workflows .github nestes HEADs.
