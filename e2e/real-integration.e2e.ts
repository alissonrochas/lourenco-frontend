import { test as base, expect, type Page, type BrowserContext } from '@playwright/test'
import { spawn } from 'node:child_process'
import { openSync, closeSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  integrationContext,
  fixture,
  rows,
  waitForPort,
  stop,
  type FixtureInfo,
} from './environment.mjs'
import { pickDay } from './booking-day.ts'

const env = integrationContext()
const password = 'E2eOnly!Password123'
const test = base.extend<{ integration: FixtureInfo; mode: string }>({
  mode: ['base', { option: true }],
  integration: [
    async ({ mode }, provide, testInfo) => {
      // The previous scenario's process is stopped before deleting this disposable file.
      for (const suffix of ['', '-wal', '-shm']) rmSync(env.database + suffix, { force: true })
      const info = await fixture(mode)
      const fd = openSync(join(env.root, 'servers.log'), 'a')
      const backend = spawn(process.execPath, ['--import', '@poppinss/ts-exec', 'bin/server.ts'], {
        cwd: env.backendRoot,
        env: env.backendEnv,
        stdio: ['ignore', fd, fd],
      })
      try {
        await waitForPort(env.backendURL, backend)
        testInfo.annotations.push({
          type: 'isolation',
          description:
            'Fresh SQLite file, real Lucid migrations, database sessions and fresh backend process per scenario.',
        })
        await provide(info)
      } finally {
        await stop(backend)
        closeSync(fd)
      }
    },
    { auto: true },
  ],
})
async function prepareBooking(page: Page, info: FixtureInfo, name = 'Cliente E2E', time = '09:00', checkBounds = false) {
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  const month = page.getByLabel('Mês do atendimento')
  await expect(month).toBeEnabled()
  if (checkBounds) {
    const days = page.getByRole('group', { name: 'Escolher dia' })
    await expect(days.locator('button:has(+ [aria-pressed="true"])')).toBeDisabled()
    const last = await month.locator('option').last().getAttribute('value')
    if ((await month.inputValue()) !== last) await month.selectOption(last)
    await expect(days.locator('button:enabled + button:disabled')).toHaveCount(1)
  }
  await pickDay(page, info.date)
  await expect(page.getByRole('radio', { name: '10:00', exact: true })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: '12:00', exact: true })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: '15:00', exact: true })).toHaveCount(0)
  await page.getByRole('radio', { name: time, exact: true }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await page.getByLabel('Nome completo').fill(name)
  await page.getByLabel('Telefone', { exact: true }).fill('71999999999')
  await page.getByRole('button', { name: 'Revisar agendamento' }).click()
}
async function book(page: Page, info: FixtureInfo, checkBounds = false) {
  await prepareBooking(page, info, 'Cliente E2E', '09:00', checkBounds)
  const response = page.waitForResponse(
    (r) => r.url() === `${env.backendURL}/api/bookings` && r.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  const created = await response
  expect(created.status()).toBe(201)
  expect(created.headers()['access-control-allow-origin']).toBe(env.frontendURL)
  expect(created.headers()['access-control-allow-credentials']).toBe('true')
  expect(await created.request().headerValue('X-XSRF-TOKEN')).toBeTruthy()
  await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeVisible()
  return rows('SELECT * FROM bookings WHERE status = ?', ['confirmed'])[0]
}
async function openAgenda(page: Page) {
  await page.getByRole('button', { name: 'Agenda', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible()
  await expect(page.getByText('Carregando reservas…')).toHaveCount(0)
}
const bookingMenu = (page: Page, id: unknown) =>
  page.getByRole('button', { name: new RegExp(`^Ações da reserva #${id},`) })
async function login(page: Page) {
  await page.goto('/admin')
  await page.getByLabel('E-mail', { exact: true }).fill('admin@e2e.example.test')
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar na gestão' }).click()
  await expect(page.getByRole('heading', { name: 'Olá, Administrador E2E.' })).toBeVisible()
  await openAgenda(page)
}
async function chooseDay(page: Page, date: string) {
  const response = page.waitForResponse(
    (r) =>
      r.url().startsWith(`${env.backendURL}/api/admin/bookings?`) &&
      new URL(r.url()).searchParams.get('from') === date &&
      new URL(r.url()).searchParams.get('to') === date,
  )
  await page.getByLabel('Escolher data', { exact: true }).fill(date)
  expect((await response).status()).toBe(200)
  await expect(page.getByText('Carregando reservas…')).toHaveCount(0)
}
async function csrf(context: BrowserContext) {
  const response = await context.request.get(`${env.backendURL}/api/csrf`)
  expect(response.status()).toBe(200)
  const cookie = (await context.cookies(env.backendURL)).find((item) => item.name === 'XSRF-TOKEN')
  expect(cookie).toBeTruthy()
  return decodeURIComponent(cookie!.value)
}
async function post(context: BrowserContext, path: string, data: unknown) {
  const token = await csrf(context)
  if (path === '/api/bookings') {
    const input = data as { serviceIds: number[]; reviewedServices?: unknown }
    if (!input.reviewedServices) {
      const response = await context.request.get(`${env.backendURL}/api/services`)
      const catalogue = (await response.json()).data as { id: number; name: string; priceCents: number; durationMinutes: number }[]
      data = { ...input, reviewedServices: input.serviceIds.map(id => {
        const item = catalogue.find(service => service.id === id)!
        return { id, name: item.name, priceCents: item.priceCents, durationMinutes: item.durationMinutes }
      }) }
    }
  }
  return context.request.post(`${env.backendURL}${path}`, {
    data,
    headers: { 'X-XSRF-TOKEN': token },
  })
}

// Browser helpers traverse the real React UI. SQL inspection never writes data.
test('A — browser public booking, real calendar, HTTP 201 and SQLite persistence', async ({
  page,
  context,
  integration,
}) => {
  const persisted = await book(page, integration, true)
  expect(persisted.local_date).toBe(integration.date)
  expect(persisted.starts_at_minute).toBe(540)
  expect(Number(persisted.ends_at_utc) - Number(persisted.starts_at_utc)).toBe(3600000)
  expect(persisted.service_name_snapshot).toBe('Corte E2E')
  expect(persisted.service_price_cents_snapshot).toBe(4500)
  expect(rows('SELECT phone_normalized FROM customers')[0].phone_normalized).toBe('71999999999')
  const cookies = await context.cookies(env.backendURL)
  expect(
    cookies.some(
      (c) => c.name === 'adonis-session' && c.httpOnly && c.sameSite === 'Lax' && !c.secure,
    ),
  ).toBe(true)
  expect(cookies.some((c) => c.name === 'XSRF-TOKEN' && !c.httpOnly)).toBe(true)
  expect(rows('SELECT COUNT(*) AS count FROM sessions')[0].count).toBeGreaterThan(0)
  const sessions = rows('SELECT * FROM sessions')
  const closed = await context.request.get(
    `${env.backendURL}/api/availability?date=${integration.closedDate}`,
  )
  expect((await closed.json()).data.slots).toEqual([])
  expect(closed.headers()['set-cookie']).toBeUndefined()
  expect(rows('SELECT * FROM sessions')).toEqual(sessions)
})

test('A2 — several services reserve whole 30-minute slots together', async ({
  page,
  context,
  integration,
}) => {
  await login(page)
  await services(page)
  await page.getByRole('button', { name: 'Novo serviço', exact: true }).click()
  await page.getByLabel('Nome do serviço').fill('Barba E2E')
  await page.getByLabel('Preço', { exact: true }).fill('30,00')
  await page.getByLabel('Duração', { exact: true }).selectOption('30')
  await saveService(page, 'POST')
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('checkbox', { name: /Barba E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await pickDay(page, integration.date)
  // 45 + 30 minutes take three slots, so 09:00 does not fit before the 10:00 block.
  await expect(page.getByRole('radio', { name: '13:00', exact: true })).toBeVisible()
  await expect(page.getByRole('radio', { name: '09:00', exact: true })).toHaveCount(0)
  await page.getByRole('radio', { name: '13:00', exact: true }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await page.getByLabel('Nome completo').fill('Cliente E2E')
  await page.getByLabel('Telefone', { exact: true }).fill('71999999999')
  await page.getByRole('button', { name: 'Revisar agendamento' }).click()
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeVisible()
  // A known phone must not disclose its registered name on a new public booking.
  await page.getByRole('button', { name: 'Voltar ao início' }).click()
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await pickDay(page, integration.date)
  await page.getByRole('radio', { name: '09:00', exact: true }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await page.getByLabel('Telefone', { exact: true }).fill('(71) 99999-9999')
  await expect(page.getByLabel('Nome completo')).toHaveValue('')
  await page.getByLabel('Nome completo').fill('Nome informado novamente')
  const booked = rows('SELECT * FROM bookings')[0]
  expect(Number(booked.ends_at_utc) - Number(booked.starts_at_utc)).toBe(90 * 60000)
  expect(booked.service_price_cents_snapshot).toBe(7500)
  expect(rows('SELECT COUNT(*) AS count FROM booking_services')[0].count).toBe(2)
  const overlap = await post(context, '/api/bookings', {
    serviceIds: [integration.serviceId],
    localDate: integration.date,
    startsAtMinute: 840,
    name: 'Outra pessoa E2E',
    phone: '71988888888',
  })
  expect(overlap.status()).toBe(409)
})

test('B — HTTP duplicate rejection against SQLite after a browser confirmation', async ({
  page,
  context,
  integration,
}) => {
  await book(page, integration)
  const duplicate = await post(context, '/api/bookings', {
    serviceIds: [integration.serviceId],
    localDate: integration.date,
    startsAtMinute: 540,
    name: 'Outra pessoa E2E',
    phone: '71988888888',
  })
  expect(duplicate.status()).toBe(409)
  expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status = 'confirmed'")[0].count).toBe(1)
  expect(rows('SELECT COUNT(*) AS count FROM customers')[0].count).toBe(1)
  const second = await post(context, '/api/bookings', {
    serviceIds: [integration.serviceId], localDate: integration.date, startsAtMinute: 660,
    name: 'Cliente E2E', phone: '71999999999',
  })
  expect(second.status()).toBe(201)
  await prepareBooking(page, integration, 'Cliente E2E', '13:00')
  const refusal = page.waitForResponse(r => r.url() === `${env.backendURL}/api/bookings` && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  const rejected = await refusal
  expect(rejected.status()).toBe(422)
  expect(await rejected.json()).toEqual({ code: 'PUBLIC_BOOKING_NOT_ACCEPTED', message: 'Não foi possível concluir a reserva pelo site. Entre em contato com a barbearia.' })
  await expect(page.getByRole('alert')).toContainText('Entre em contato com a barbearia')
  await expect(page.getByText('Cliente E2E', { exact: true })).toBeVisible()
  await expect(page.getByText('71999999999', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar agendamento' })).toBeDisabled()
  await expect(page.getByText(/Não envie novamente/)).toHaveCount(0)
  expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status = 'confirmed'")[0].count).toBe(2)
})

test.describe('C — seeded pagination with real creation service', () => {
  test.use({ mode: 'pagination' })
  test('browser login, a real day and metadata pagination', async ({
    page,
    context,
    integration,
  }) => {
    await login(page)
    await chooseDay(page, integration.date)
    const inDay = Number(
      rows('SELECT COUNT(*) AS count FROM bookings WHERE local_date = ?', [integration.date])[0]
        .count,
    )
    expect(inDay).toBeGreaterThan(1)
    await expect(page.getByText(`${inDay} reservas`, { exact: true })).toBeVisible()
    await expect(page.locator('.booking-row')).toHaveCount(inDay)
    const firstRow = page.locator('.booking-row').first()
    for (const text of ['Cliente Paginação E2E', 'Corte E2E', 'Pendente'])
      await expect(firstRow).toContainText(text)
    await firstRow.getByRole('button').click()
    await expect(page.getByRole('dialog')).toContainText('71970000000')
    await expect(page.getByRole('dialog')).toContainText('R$ 45,00')
    await page.keyboard.press('Escape')
    const first = rows(
      'SELECT bookings.*, customers.name AS customer_name, customers.phone FROM bookings JOIN customers ON customers.id = bookings.customer_id ORDER BY starts_at_utc, bookings.id LIMIT 1',
    )[0]
    expect(first.customer_name).toBe('Cliente Paginação E2E')
    expect(first.phone).toBe('71970000000')
    expect(first.service_name_snapshot).toBe('Corte E2E')
    expect(first.service_price_cents_snapshot).toBe(4500)
    expect(first.status).toBe('confirmed')
    for (const [number, count] of [
      [1, 50],
      [2, 1],
    ]) {
      const response = await context.request.get(
        `${env.backendURL}/api/admin/bookings?from=${integration.date}&to=${integration.to}&page=${number}&perPage=50`,
      )
      const body = await response.json()
      expect(body.data).toHaveLength(count)
      expect(body.meta).toEqual({ page: number, perPage: 50, total: 51, lastPage: 2 })
    }
    expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status='confirmed'")[0].count).toBe(
      51,
    )
  })
})

test('D — browser cancellation, HTTP 200, real audit/history and released availability', async ({
  page,
  context,
  integration,
}) => {
  const original = await book(page, integration)
  await login(page)
  await chooseDay(page, integration.date)
  await expect(page.getByText('Cliente E2E', { exact: true })).toBeVisible()
  await bookingMenu(page, original.id).click()
  await page.getByRole('button', { name: 'Cancelar reserva', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.getByLabel('Motivo do cancelamento').fill('Solicitado no cenário E2E')
  const response = page.waitForResponse((r) =>
    r.url().endsWith(`/api/admin/bookings/${original.id}/cancel`),
  )
  await page.getByRole('button', { name: 'Confirmar cancelamento', exact: true }).click()
  expect((await response).status()).toBe(200)
  await expect(page.getByText('Cancelada', { exact: true })).toBeVisible()
  await page.reload()
  await openAgenda(page)
  await chooseDay(page, integration.date)
  await bookingMenu(page, original.id).click()
  await expect(page.getByText('Solicitado no cenário E2E', { exact: true })).toBeVisible()
  const saved = rows('SELECT * FROM bookings WHERE id = ?', [original.id])[0]
  expect(saved.status).toBe('cancelled')
  expect(saved.cancelled_by_user_id).toBe(integration.adminId)
  expect(saved.cancelled_at_utc).toBeGreaterThan(0)
  for (const field of [
    'id',
    'customer_id',
    'service_id',
    'starts_at_utc',
    'ends_at_utc',
    'service_name_snapshot',
    'service_price_cents_snapshot',
  ])
    expect(saved[field]).toBe(original[field])
  const availability = await context.request.get(
    `${env.backendURL}/api/availability?date=${integration.date}`,
  )
  const body = await availability.json()
  expect(
    body.data.slots.some((slot: { startsAtMinute: number }) => slot.startsAtMinute === 540),
  ).toBe(true)
  expect(JSON.stringify(body)).not.toContain('Solicitado no cenário E2E')
  expect(JSON.stringify(body)).not.toContain('71999999999')
  const repeated = await post(context, `/api/admin/bookings/${original.id}/cancel`, {
    reason: 'Outro motivo',
  })
  expect(repeated.status()).toBe(200)
  expect(rows('SELECT * FROM bookings WHERE id = ?', [original.id])[0]).toEqual(saved)
})

test('E1 — anonymous HTTP denied and ordinary-user browser login denied', async ({
  page,
  request,
}) => {
  expect(
    (
      await request.get(`${env.backendURL}/api/admin/bookings?from=2026-01-01&to=2026-01-01`)
    ).status(),
  ).toBe(401)
  await page.goto('/admin')
  await page.getByLabel('E-mail', { exact: true }).fill('user@e2e.example.test')
  await page.getByLabel('Senha', { exact: true }).fill(password)
  const response = page.waitForResponse((r) => r.url().endsWith('/api/admin/login'))
  await page.getByRole('button', { name: 'Entrar na gestão' }).click()
  expect((await response).status()).toBe(403)
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toHaveCount(0)
})

test('E2 — authenticated HTTP cancellation without CSRF cannot write audit', async ({
  page,
  context,
  integration,
}) => {
  const original = await book(page, integration)
  await login(page)
  const response = await context.request.post(
    `${env.backendURL}/api/admin/bookings/${original.id}/cancel`,
    { data: { reason: 'Sem CSRF' } },
  )
  expect(response.status()).toBe(403)
  expect((await response.json()).code).toBe('E_BAD_CSRF_TOKEN')
  expect(rows('SELECT * FROM bookings WHERE id = ?', [original.id])[0]).toEqual(original)
})

test('E3 — real role revocation removes private UI after HTTP 403', async ({
  page,
  integration,
}) => {
  await book(page, integration)
  await login(page)
  await chooseDay(page, integration.date)
  await fixture('revoke')
  const response = page.waitForResponse((r) => r.url().includes('/api/admin/bookings?'))
  await page.locator('.day-strip [aria-pressed="true"]').click()
  expect((await response).status()).toBe(403)
  await expect(page.getByRole('heading', { name: 'Login do administrador' })).toBeVisible()
  await expect(page.getByText('Cliente E2E', { exact: true })).toHaveCount(0)
})

test('E4 — real database session expiration returns the browser to login', async ({ page }) => {
  await login(page)
  await fixture('expire')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Login do administrador' })).toBeVisible()
})

test.describe('E5 — persisted historical booking', () => {
  test.use({ mode: 'started' })
  test('swipe completes a started booking, it can be undone, and a no-show can be cancelled', async ({
    page,
    context,
    integration,
  }) => {
    await login(page)
    await chooseDay(page, integration.startedDate!)
    await expect(page.getByText('Cliente histórico E2E', { exact: true })).toBeVisible()
    const id = integration.startedId
    const stored = () => rows('SELECT * FROM bookings WHERE id = ?', [id])[0]
    const box = (await page.locator('.booking-row').boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + 110, y)
    await page.mouse.down()
    await page.mouse.move(box.x + 235, y, { steps: 10 })
    await page.mouse.up()
    await expect(page.getByText('Concluída', { exact: true })).toBeVisible()
    expect(stored().status).toBe('confirmed')
    expect(stored().completed_at_utc).toBeGreaterThan(0)
    const refused = await post(context, `/api/admin/bookings/${id}/cancel`, { reason: 'Falta' })
    expect(refused.status()).toBe(409)
    await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
    await expect(page.getByText('Pendente', { exact: true })).toBeVisible()
    expect(stored().completed_at_utc).toBeNull()
    const cancelled = await post(context, `/api/admin/bookings/${id}/cancel`, { reason: 'Falta' })
    expect(cancelled.status()).toBe(200)
    expect(stored().status).toBe('cancelled')
  })
})

test('E6 — two real browser contexts race for one SQLite slot', async ({
  page,
  browser,
  integration,
}) => {
  const second = await browser.newContext({
    baseURL: env.frontendURL,
    timezoneId: 'America/Sao_Paulo',
    viewport: page.viewportSize()!,
  })
  try {
    const other = await second.newPage()
    await prepareBooking(page, integration, 'Concorrente A E2E')
    await prepareBooking(other, integration, 'Concorrente B E2E')
    // Both real preflight reads must finish before either real write is released.
    // Otherwise the second browser may correctly avoid POST after seeing occupancy.
    let queued = 0
    let release!: () => void
    const bothReady = new Promise<void>(resolve => { release = resolve })
    const rendezvous = async (route: import('@playwright/test').Route) => {
      queued++
      if (queued === 2) release()
      await bothReady
      await route.continue()
    }
    await page.route(`${env.backendURL}/api/bookings`, rendezvous)
    await other.route(`${env.backendURL}/api/bookings`, rendezvous)
    const firstResponse = page.waitForResponse(
      (r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST',
    )
    const secondResponse = other.waitForResponse(
      (r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST',
    )
    await Promise.all([
      page.getByRole('button', { name: 'Confirmar agendamento' }).click(),
      other.getByRole('button', { name: 'Confirmar agendamento' }).click(),
    ])
    const responses = await Promise.all([firstResponse, secondResponse])
    const statuses = responses.map((r) => r.status()).sort()
    expect(statuses[0]).toBe(201)
    expect([409, 503]).toContain(statuses[1])
    expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status='confirmed'")[0].count).toBe(1)
    expect(rows('SELECT COUNT(*) AS count FROM customers')[0].count).toBe(1)
  } finally {
    await second.close()
  }
})

test('E7 — drop only the real HTTP response after server commit; the review blocks another attempt', async ({
  page,
  integration,
}) => {
  await prepareBooking(page, integration)
  let dispatched = 0
  // Fault injection only: endpoint executes for real; no fake payload is returned.
  await page.route(`${env.backendURL}/api/bookings`, async (route) => {
    dispatched++
    const real = await route.fetch()
    expect(real.status()).toBe(201)
    await route.abort('failed')
  })
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  await expect(page.getByRole('alert')).toContainText('Não envie novamente')
  await expect(
    page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!', exact: true }),
  ).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Confirmar agendamento' })).toBeDisabled()
  expect(dispatched).toBe(1)
  expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status='confirmed'")[0].count).toBe(1)
})

test('E8 — real rate limiting and browser CORS visibility of Retry-After', async ({
  page,
  context,
  integration,
}) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await expect(page.getByLabel('Mês do atendimento')).toBeEnabled()
  await expect(page.getByText('Consultando horários…')).toHaveCount(0)
  const statuses = await page.evaluate(
    async ({ api, date }) => {
      const result: number[] = []
      for (let count = 0; count < 58; count++)
        result.push(
          (await fetch(`${api}/api/availability?date=${date}`, { credentials: 'include' })).status,
        )
      return result
    },
    { api: env.backendURL, date: integration.date },
  )
  expect(statuses.every((status) => status === 200)).toBe(true)
  // One discovery, the first day and 58 reads exhaust the unchanged 60/IP/minute budget.
  await pickDay(page, integration.date)
  await expect(page.getByRole('alert')).toContainText('Muitas tentativas')
  await expect(
    page.getByRole('button', { name: /Aguarde .* para atualizar horários/ }),
  ).toBeDisabled()
  const raw = await context.request.get(
    `${env.backendURL}/api/availability?date=${integration.date}`,
  )
  expect(raw.status()).toBe(429)
  expect(Number(raw.headers()['retry-after'])).toBeGreaterThan(0)
  const visible = await page.evaluate(
    async ({ api, date }) =>
      (await fetch(`${api}/api/availability?date=${date}`, { credentials: 'include' })).headers.get(
        'Retry-After',
      ),
    { api: env.backendURL, date: integration.date },
  )
  expect(visible).toBeNull() // Current backend explicitly exposes no response headers.
})

// Stage 7 uses the same real-server fixtures; no service endpoint is mocked.
async function services(page: Page) {
  await page.getByRole('button', { name: 'Serviços', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Editar serviço Corte E2E' })).toBeVisible()
}
async function saveService(page: Page, method: 'POST' | 'PATCH') {
  const response = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.startsWith('/api/admin/services') &&
      r.request().method() === method,
  )
  await page.getByRole('button', { name: 'Salvar serviço' }).click()
  const saved = await response
  expect(saved.status()).toBe(method === 'POST' ? 201 : 200)
  expect(await saved.request().headerValue('X-XSRF-TOKEN')).toBeTruthy()
  await expect(page.getByRole('heading', { name: 'Serviços', exact: true })).toBeFocused()
  return saved
}
test('S1 — browser creates a service with exact cents and public offer, and deletes only unbooked ones', async ({
  page,
  integration,
}, testInfo) => {
  const booked = await book(page, integration)
  await login(page)
  await services(page)
  await page.getByRole('button', { name: 'Novo serviço', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Novo serviço' })).toBeFocused()
  await page.getByLabel('Nome do serviço').fill('Barba E2E')
  await page.getByRole('button', { name: 'Escolher ícone: Barba', exact: true }).click()
  await page.getByRole('button', { name: 'Hidratação', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Escolher ícone: Hidratação' }),
  ).toBeFocused()
  await page.getByLabel('Descrição (opcional)').fill('  Toalha quente  ')
  await page.getByLabel('Preço', { exact: true }).fill('32,999')
  await page.getByLabel('Duração', { exact: true }).selectOption('30')
  await page.getByRole('button', { name: 'Salvar serviço' }).click()
  await expect(page.getByRole('alert')).toContainText('duas casas')
  expect(rows('SELECT COUNT(*) AS total FROM services')[0].total).toBe(1)
  await page.getByLabel('Preço', { exact: true }).fill('32,99')
  await saveService(page, 'POST')
  await expect(page.getByRole('button', { name: 'Editar serviço Barba E2E' })).toBeVisible()
  const saved = rows('SELECT * FROM services WHERE name = ?', ['Barba E2E'])[0]
  expect(saved.price_cents).toBe(3299)
  expect(saved.duration_minutes).toBe(30)
  expect(saved.description).toBe('Toalha quente')
  expect(saved.icon).toBe('hidratacao')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.screenshot({ path: testInfo.outputPath('services-dashboard.png'), fullPage: true })
  await page.goto('/')
  await expect(page.getByRole('checkbox', { name: /Barba E2E/ })).toBeVisible()

  await page.goto('/admin')
  await services(page)
  for (const [name, status] of [
    ['Barba E2E', 204],
    ['Corte E2E', 409],
  ] as const) {
    const trigger = page.getByRole('button', { name: `Excluir serviço ${name}` })
    await trigger.click()
    await expect(page.getByRole('button', { name: 'Manter serviço' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await trigger.click()
    const response = page.waitForResponse((r) => r.request().method() === 'DELETE')
    await page.getByRole('button', { name: 'Excluir serviço', exact: true }).click()
    expect((await response).status()).toBe(status)
    if (status === 204) await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect(page.getByRole('alert')).toContainText('tem reservas no histórico')
  expect(rows('SELECT name FROM services').map(({ name }) => name)).toEqual(['Corte E2E'])
  expect(rows('SELECT * FROM bookings WHERE id = ?', [booked.id])[0]).toEqual(booked)
})
test('S2 — service edits and activation preserve every persisted booking field and historical UI', async ({
  page,
  integration,
}) => {
  const original = await book(page, integration)
  await login(page)
  await services(page)
  await page.getByRole('button', { name: 'Editar serviço Corte E2E' }).click()
  await page.getByLabel('Nome do serviço').fill('Corte Premium E2E')
  await page.getByLabel('Descrição (opcional)').fill('Nova descrição')
  await page.getByLabel('Preço', { exact: true }).fill('65,50')
  await page.getByLabel('Duração', { exact: true }).selectOption('90')
  const response = await saveService(page, 'PATCH')
  expect(response.request().postDataJSON()).toEqual({
    name: 'Corte Premium E2E',
    description: 'Nova descrição',
    priceCents: 6550,
    durationMinutes: 90,
  })
  await expect(page.getByRole('button', { name: 'Editar serviço Corte Premium E2E' })).toBeVisible()
  await page.getByRole('button', { name: 'Editar serviço Corte Premium E2E' }).click()
  await page.getByText('Inativo', { exact: true }).click()
  await saveService(page, 'PATCH')
  await expect(page.getByText('Inativo', { exact: true })).toBeVisible()
  expect(rows('SELECT * FROM bookings WHERE id = ?', [original.id])[0]).toEqual(original)
  await page.getByRole('button', { name: 'Agenda', exact: true }).click()
  await chooseDay(page, integration.date)
  await expect(page.locator('.booking-row')).toContainText('Corte E2E')
  await bookingMenu(page, original.id).click()
  await expect(page.getByRole('dialog')).toContainText('R$ 45,00')
  await expect(page.getByRole('dialog')).not.toContainText('65,50')
  await page.keyboard.press('Escape')
  await page.goto('/')
  await expect(page.getByText(/Nenhum serviço disponível no momento/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Serviços', exact: true }).click()
  await page.getByRole('button', { name: 'Editar serviço Corte Premium E2E' }).click()
  await page.getByText('Ativo', { exact: true }).click()
  await saveService(page, 'PATCH')
  await expect(page.getByText('Inativo', { exact: true })).toHaveCount(0)
  expect(rows('SELECT * FROM bookings WHERE id = ?', [original.id])[0]).toEqual(original)
  await page.goto('/')
  await expect(page.getByRole('checkbox', { name: /Corte Premium E2E/ })).toBeVisible()
})
test('S3 — real service authorization, CSRF and role revocation keep data protected', async ({
  page,
  context,
  request,
  integration,
}) => {
  expect((await request.get(`${env.backendURL}/api/admin/services`)).status()).toBe(401)
  await login(page)
  await services(page)
  const before = rows('SELECT * FROM services')
  const denied = await context.request.patch(
    `${env.backendURL}/api/admin/services/${integration.serviceId}`,
    { data: { isActive: false } },
  )
  expect(denied.status()).toBe(403)
  expect((await denied.json()).code).toBe('E_BAD_CSRF_TOKEN')
  expect(rows('SELECT * FROM services')).toEqual(before)
  await fixture('revoke')
  await page.getByRole('button', { name: 'Clientes', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Login do administrador' })).toBeVisible()
  await expect(page.getByText('Corte E2E', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Novo serviço' })).toHaveCount(0)
})
test('S4 — lost real creation response blocks writes until server reconciliation without duplicate', async ({
  page,
}) => {
  await login(page)
  await services(page)
  await page.getByRole('button', { name: 'Novo serviço', exact: true }).click()
  await page.getByLabel('Nome do serviço').fill('Resultado incerto E2E')
  await page.getByLabel('Preço', { exact: true }).fill('20')
  let sent = 0
  await page.route(`${env.backendURL}/api/admin/services`, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue()
      return
    }
    sent++
    const real = await route.fetch()
    expect(real.status()).toBe(201)
    await route.abort('failed')
  })
  await page.getByRole('button', { name: 'Salvar serviço' }).click()
  await expect(page.getByRole('alert')).toContainText('O serviço pode ter sido salvo')
  await expect(page.getByRole('button', { name: 'Novo serviço', exact: true })).toBeDisabled()
  expect(sent).toBe(1)
  expect(
    rows('SELECT COUNT(*) AS total FROM services WHERE name = ?', ['Resultado incerto E2E'])[0]
      .total,
  ).toBe(1)
  await page.getByRole('button', { name: 'Atualizar serviços' }).click()
  await expect(
    page.getByRole('button', { name: 'Editar serviço Resultado incerto E2E' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Novo serviço', exact: true })).toBeEnabled()
  expect(sent).toBe(1)
})

test('N1 — customer registration returns keyboard focus and public phones never reveal names', async ({ page, integration }) => {
  await login(page)
  await page.getByRole('button', { name: 'Clientes', exact: true }).click()
  await page.getByRole('button', { name: 'Adicionar cliente', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Novo cliente', exact: true })).toBeFocused()
  await page.getByLabel('Nome do cliente', { exact: true }).fill('Cliente Privado E2E')
  await page.getByLabel('Telefone com DDD', { exact: true }).fill('71987654321')
  const saved = page.waitForResponse(r => new URL(r.url()).pathname === '/api/admin/customers' && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Salvar cliente', exact: true }).click()
  expect((await saved).status()).toBe(201)
  await expect(page.getByRole('heading', { name: 'Clientes', exact: true })).toBeFocused()
  await expect(page.getByRole('list', { name: 'Clientes', exact: true })).toContainText('Cliente Privado E2E')
  const customer = rows('SELECT * FROM customers WHERE phone_normalized=?', ['71987654321'])[0]
  const lookups: string[] = []
  page.on('request', r => { if (new URL(r.url()).pathname === '/api/customers/lookup') lookups.push(r.method()) })
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await pickDay(page, integration.date)
  await page.getByRole('radio', { name: '09:00', exact: true }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await page.getByLabel('Telefone', { exact: true }).fill('71987654321')
  await expect(page.getByLabel('Nome completo')).toHaveValue('')
  await expect(page.getByText('Cliente Privado E2E', { exact: true })).toHaveCount(0)
  await page.getByLabel('Nome completo').fill('Nome informado pelo visitante')
  await page.getByRole('button', { name: 'Revisar agendamento' }).click()
  const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api/bookings' && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  const created = await response
  expect(created.status()).toBe(201)
  expect(JSON.stringify(await created.json())).not.toContain('Cliente Privado E2E')
  await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeVisible()
  expect(lookups).toEqual([])
  expect(rows('SELECT * FROM customers WHERE id=?', [customer.id])[0]).toEqual(customer)
})

async function schedule(page: Page, info: FixtureInfo) {
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Config.', exact: true }).click()
  await page.getByRole('button', { name: /^Horário de funcionamento/ }).click()
  await expect(page.getByLabel('Dia da semana')).toBeVisible()
  const response = await page.request.get(`${env.backendURL}/api/availability?date=${info.date}`)
  const body = await response.json()
  await page.getByLabel('Dia da semana').selectOption(String(body.data.weekday))
}
async function confirmCalendar(page: Page, status = 200) {
  const response = page.waitForResponse(
    (r) =>
      ['/api/admin/booking-settings', '/api/admin/calendar-exceptions'].includes(
        new URL(r.url()).pathname,
      ) && ['POST', 'PATCH'].includes(r.request().method()),
  )
  await page.getByRole('button', { name: 'Confirmar calendário', exact: true }).click()
  const result = await response
  expect(result.status()).toBe(status)
  expect(await result.request().headerValue('If-Match')).toMatch(/^"[a-f0-9]{64}"$/)
  expect(await result.request().headerValue('X-XSRF-TOKEN')).toBeTruthy()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  return result
}
async function dateQuery(page: Page, date: string) {
  await page.getByLabel('Data dos bloqueios').fill(date)
  const response = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === '/api/admin/calendar-exceptions' &&
      new URL(r.url()).searchParams.get('from') === date,
  )
  await page.getByRole('button', { name: 'Consultar data', exact: true }).click()
  expect((await response).status()).toBe(200)
  await expect(page.getByRole('status').filter({ hasText: 'Carregando calendário' })).toHaveCount(0)
}
async function available(page: Page, date: string): Promise<number[]> {
  const response = await page.request.get(`${env.backendURL}/api/availability?date=${date}`)
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(JSON.stringify(body)).not.toContain('Motivo privado E2E')
  return body.data.slots.map((s: { startsAtMinute: number }) => s.startsAtMinute)
}
test('T1 — weekly hours, multiple pauses, closed day, persistence and public engine', async ({
  page,
  integration,
}, testInfo) => {
  await login(page)
  await schedule(page, integration)
  await page.getByLabel('Abertura', { exact: true }).selectOption('480')
  await page.getByLabel('Encerramento', { exact: true }).selectOption('1020')
  await page.getByLabel('Fim do intervalo 1', { exact: true }).selectOption('840')
  await page.getByRole('button', { name: 'Adicionar intervalo' }).click()
  await page.getByLabel('Início do intervalo 2', { exact: true }).selectOption('780')
  await page.getByLabel('Fim do intervalo 2', { exact: true }).selectOption('900')
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await expect(page.getByRole('alert')).toContainText('sem sobreposição')
  await page.getByLabel('Início do intervalo 2', { exact: true }).selectOption('840')
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await expect(page.getByRole('button', { name: 'Voltar sem alterar' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Revisar dia semanal' })).toBeFocused()
  await page.keyboard.press('Enter')
  await confirmCalendar(page)
  expect(await available(page, integration.date)).toEqual([480, 510, 540, 570, 660, 690, 960, 990])
  await page.reload()
  await schedule(page, integration)
  await expect(page.getByLabel('Abertura', { exact: true })).toHaveValue('480')
  await expect(page.getByLabel('Encerramento', { exact: true })).toHaveValue('1020')
  await expect(page.getByLabel('Início do intervalo 2', { exact: true })).toHaveValue('840')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('schedule-dashboard.png'), fullPage: true })
  await page.getByLabel('Atendimento ativo neste dia').uncheck()
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await confirmCalendar(page)
  expect(await available(page, integration.date)).toEqual([])
  await page.getByLabel('Atendimento ativo neste dia').check()
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await confirmCalendar(page)
  expect(await available(page, integration.date)).toEqual([480, 510, 540, 570, 660, 690, 960, 990])
})
test('T2 — exceptional full/partial blocks and releases respect all remaining closures', async ({
  page,
  integration,
}) => {
  await login(page)
  await schedule(page, integration)
  await dateQuery(page, integration.date)
  async function change(full: boolean, blocked: boolean, slots: string[] = []) {
    await page.getByLabel('Operação', { exact: true }).selectOption(blocked ? 'block' : 'release')
    await page.getByLabel('Abrangência', { exact: true }).selectOption(full ? 'day' : 'slots')
    for (const hour of slots)
      await page.getByLabel(`Horário excepcional ${hour}`, { exact: true }).check()
    await page.getByLabel('Motivo administrativo (opcional)').fill('Motivo privado E2E')
    await page.getByRole('button', { name: 'Revisar bloqueios da data' }).click()
    await confirmCalendar(page)
  }
  const initial = await available(page, integration.date)
  await change(false, true, ['11:00', '16:00'])
  expect(await available(page, integration.date)).toEqual(
    initial.filter((m) => ![660, 690, 960, 990].includes(m)),
  )
  const ids = rows('SELECT id, created_at FROM date_slot_blocks WHERE local_date=? ORDER BY id', [
    integration.date,
  ])
  await change(true, true)
  expect(await available(page, integration.date)).toEqual([])
  await change(false, false, ['16:00', '10:00', '12:00'])
  expect(await available(page, integration.date)).toEqual([]) // Whole-date closure wins.
  await change(true, false)
  expect(await available(page, integration.date)).toEqual(initial.filter((m) => ![660, 690].includes(m)))
  for (const row of ids)
    expect(rows('SELECT id, created_at FROM date_slot_blocks WHERE id=?', [row.id])[0]).toEqual(row)
  expect(
    rows('SELECT is_blocked FROM date_blocks WHERE local_date=?', [integration.date])[0].is_blocked,
  ).toBe(0)
  await page.getByLabel('Atendimento ativo neste dia').uncheck()
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await confirmCalendar(page)
  await change(true, false)
  expect(await available(page, integration.date)).toEqual([]) // Release never opens a closed weekday.
})
test('T3 — weekly/date conflicts rollback fully and preserve confirmed booking snapshots and audit', async ({
  page,
  integration,
}) => {
  const booking = await book(page, integration)
  const weekly = rows('SELECT * FROM weekly_opening_hours ORDER BY id')
  await login(page)
  await schedule(page, integration)
  await page.getByLabel('Atendimento ativo neste dia').uncheck()
  await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
  await confirmCalendar(page, 409)
  await expect(page.getByRole('alert')).toContainText('reservas confirmadas')
  expect(rows('SELECT * FROM weekly_opening_hours ORDER BY id')).toEqual(weekly)
  page.once('dialog', async dialog => { expect(dialog.message()).toContain('Descartar'); await dialog.accept() })
  await page.getByRole('button', { name: 'Recarregar calendário', exact: true }).click()
  await expect(page.getByLabel('Dia da semana')).toBeVisible()
  await dateQuery(page, integration.date)
  await page.getByRole('button', { name: 'Revisar bloqueios da data' }).click()
  await confirmCalendar(page, 409)
  expect(rows('SELECT * FROM date_blocks WHERE local_date=?', [integration.date])).toEqual([])
  await page.getByRole('button', { name: 'Recarregar calendário', exact: true }).click()
  await expect(page.getByLabel('Abrangência')).toBeVisible()
  await page.getByLabel('Abrangência').selectOption('slots')
  await page.getByLabel('Horário excepcional 09:00', { exact: true }).check()
  await page.getByRole('button', { name: 'Revisar bloqueios da data' }).click()
  await confirmCalendar(page, 409)
  expect(rows('SELECT * FROM bookings WHERE id=?', [booking.id])[0]).toEqual(booking)
  expect(rows("SELECT COUNT(*) AS total FROM bookings WHERE status='confirmed'")[0].total).toBe(1)
  expect(await available(page, integration.date)).not.toContain(540)
})
test('T4 — two browser administrators cannot overwrite a stale weekly revision', async ({
  page,
  browser,
  integration,
}) => {
  await login(page)
  await schedule(page, integration)
  const second = await browser.newContext({
    baseURL: env.frontendURL,
    timezoneId: 'America/Sao_Paulo',
    viewport: page.viewportSize()!,
  })
  try {
    const other = await second.newPage()
    await login(other)
    await schedule(other, integration)
    await page.getByLabel('Encerramento', { exact: true }).selectOption('1020')
    await other.getByLabel('Encerramento', { exact: true }).selectOption('960')
    await page.getByRole('button', { name: 'Revisar dia semanal' }).click()
    await confirmCalendar(page)
    const snapshot = rows('SELECT * FROM weekly_opening_hours ORDER BY id')
    await other.getByRole('button', { name: 'Revisar dia semanal' }).click()
    await confirmCalendar(other, 409)
    await expect(other.getByRole('alert')).toContainText('outra operação')
    expect(rows('SELECT * FROM weekly_opening_hours ORDER BY id')).toEqual(snapshot)
  } finally {
    await second.close()
  }
})
test('T5 — calendar endpoints keep session authorization, CSRF and private reason protection', async ({
  page,
  context,
  request,
  integration,
}) => {
  for (const path of [
    '/api/admin/booking-settings',
    `/api/admin/calendar-exceptions?from=${integration.date}&to=${integration.date}`,
  ])
    expect((await request.get(env.backendURL + path)).status()).toBe(401)
  await login(page)
  await schedule(page, integration)
  const before = rows('SELECT * FROM weekly_opening_hours ORDER BY id')
  const noCsrf = await context.request.patch(`${env.backendURL}/api/admin/booking-settings`, {
    data: { days: [{ weekday: 1, isActive: false }] },
  })
  expect(noCsrf.status()).toBe(403)
  expect((await noCsrf.json()).code).toBe('E_BAD_CSRF_TOKEN')
  const noDateCsrf = await context.request.post(`${env.backendURL}/api/admin/calendar-exceptions`, {
    data: { localDate: integration.date, dayBlock: { isBlocked: true } },
  })
  expect(noDateCsrf.status()).toBe(403)
  expect(rows('SELECT * FROM weekly_opening_hours ORDER BY id')).toEqual(before)
  await fixture('revoke')
  await page.getByRole('button', { name: 'Recarregar calendário', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Login do administrador' })).toBeVisible()
  await expect(page.getByLabel('Dia da semana')).toHaveCount(0)
})
test('T6 — lost calendar write response requires successful real reconciliation without retries', async ({
  page,
  integration,
}) => {
  await login(page)
  await schedule(page, integration)
  await dateQuery(page, integration.date)
  let sent = 0,
    failRead = true
  await page.route(`${env.backendURL}/api/admin/calendar-exceptions**`, async (route) => {
    if (route.request().method() === 'POST') {
      sent++
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.abort('failed')
    } else if (failRead) await route.abort('failed')
    else await route.continue()
  })
  await page.getByRole('button', { name: 'Revisar bloqueios da data' }).click()
  await page.getByRole('button', { name: 'Confirmar calendário', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Resultado não confirmado')
  await expect(page.getByRole('button', { name: 'Revisar dia semanal' })).toBeDisabled()
  await page.getByRole('button', { name: 'Recarregar calendário', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Revisar dia semanal' })).toBeDisabled()
  failRead = false
  await page.getByRole('button', { name: 'Recarregar calendário', exact: true }).click()
  await expect(page.getByText('Dia inteiro · Bloqueado', { exact: true })).toBeVisible()
  expect(sent).toBe(1)
  expect(
    rows('SELECT COUNT(*) AS total FROM date_blocks WHERE local_date=?', [integration.date])[0]
      .total,
  ).toBe(1)
})

test.describe('first-access setup', () => {
  test.use({ mode: 'setup' })
  test('W1 — welcome, inline services and a repeated and customized week finish the setup once', async ({
    page,
  }, testInfo) => {
    const current = page
      .getByRole('navigation', { name: 'Progresso da configuração' })
      .locator('[aria-current="step"]')
    const reflows = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    await page.goto('/admin')
    await page.getByLabel('E-mail', { exact: true }).fill('admin@e2e.example.test')
    await page.getByLabel('Senha', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Entrar na gestão' }).click()
    await expect(page.getByRole('heading', { name: 'Bem-vindo, Barbeiro' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sair da gestão' })).toHaveCount(0)
    await expect(current).toContainText('Bem-vindo')
    await expect(page.getByRole('navigation', { name: 'Seções administrativas' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Começar' }).click()

    await expect(page.getByRole('heading', { name: 'Serviços', exact: true })).toBeFocused()
    await expect(current).toContainText('Serviços')
    const items = page.getByRole('list', { name: 'Serviços cadastrados' }).getByRole('listitem')
    await expect(items).toHaveText([/Corte E2E.*45,00.*45 min/])
    await page.getByLabel('Nome do serviço').fill('Barba E2E')
    await page.getByLabel('Preço (R$)').fill('32,99')
    await page.getByLabel('Duração (min)').fill('30')
    await page.keyboard.press('Enter')
    await expect(items).toHaveCount(2)
    await expect(page.getByLabel('Nome do serviço')).toBeFocused()
    expect(await reflows()).toBe(true)
    await page.getByRole('button', { name: 'Continuar' }).click()

    await expect(page.getByRole('heading', { name: 'Atendimento', exact: true })).toBeFocused()
    await expect(current).toContainText('Atendimento')
    const weekdays = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira']
    for (const day of weekdays)
      await page.getByRole('button', { name: `${day}: Fechado` }).click()
    await page.getByRole('button', { name: 'Aplicar a 5 dias' }).click()
    await page.getByRole('button', { name: 'Sábado: Fechado' }).click()
    // Page Down moves one hour: 18:00 to 14:00.
    for (let hour = 0; hour < 4; hour++)
      await page.getByRole('slider', { name: 'Encerramento' }).press('PageDown')
    await page.getByRole('button', { name: 'Aplicar a sábado' }).click()
    await expect(page.getByRole('button', { name: 'Sábado: 09:00–14:00' })).toBeVisible()
    expect(await reflows()).toBe(true)
    await page.screenshot({ path: testInfo.outputPath('setup-schedule.png'), fullPage: true })
    await page.getByRole('button', { name: 'Continuar' }).click()

    await expect(page.getByRole('heading', { name: 'Intervalos', exact: true })).toBeFocused()
    await expect(current).toContainText('Intervalos')
    for (const day of weekdays)
      await page.getByRole('button', { name: `${day}: 09:00–18:00` }).click()
    await page.getByRole('button', { name: 'Adicionar intervalo' }).click()
    await page.getByRole('button', { name: 'Aplicar a 5 dias' }).click()
    await expect(
      page.getByRole('button', { name: 'Sexta-feira: 09:00–18:00, intervalo 12:00–13:00' }),
    ).toBeVisible()
    expect(await reflows()).toBe(true)
    expect(rows('SELECT COUNT(*) AS total FROM weekly_opening_hours')[0].total).toBe(0)

    await page.getByRole('button', { name: 'Concluir configuração' }).click()
    await expect(page.getByRole('heading', { name: /^Olá/ })).toBeFocused()
    expect(
      rows('SELECT closes_at_minute FROM weekly_opening_hours WHERE is_active = 1 ORDER BY weekday').map(
        (day) => day.closes_at_minute,
      ),
    ).toEqual([1080, 1080, 1080, 1080, 1080, 840])
    expect(rows('SELECT COUNT(*) AS total FROM weekly_breaks')[0].total).toBe(5)
    await page.reload()
    await expect(page.getByRole('heading', { name: /^Olá/ })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Progresso da configuração' })).toHaveCount(0)
  })
})


for (const kind of ['price', 'name', 'duration', 'disabled', 'removed'] as const) {
  test(`O1 — ${kind} changed after review requires a new agreement without losing contacts`, async ({ page, browser, integration }) => {
    await prepareBooking(page, integration)
    const admin = await browser.newContext({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
    try {
      expect((await post(admin, '/api/admin/login', { email: 'admin@e2e.example.test', password })).status()).toBe(200)
      const token = await csrf(admin)
      const url = `${env.backendURL}/api/admin/services/${integration.serviceId}`
      const patch = kind === 'price' ? { priceCents: 5000 } : kind === 'name' ? { name: 'Corte E2E atualizado' } : kind === 'duration' ? { durationMinutes: 75 } : { isActive: false }
      const result = kind === 'removed'
        ? await admin.request.delete(url, { headers: { 'X-XSRF-TOKEN': token } })
        : await admin.request.patch(url, { data: patch, headers: { 'X-XSRF-TOKEN': token } })
      expect(result.status()).toBe(kind === 'removed' ? 204 : 200)
      let writes = 0
      page.on('request', request => { if (new URL(request.url()).pathname === '/api/bookings' && request.method() === 'POST') writes++ })
      await page.getByRole('button', { name: 'Confirmar agendamento', exact: true }).click()
      await expect(page.getByRole('alert')).toContainText('A oferta foi alterada')
      expect(writes).toBe(0)
      expect(rows('SELECT * FROM bookings')).toEqual([])
      expect(rows('SELECT * FROM customers')).toEqual([])
      if (kind === 'removed' || kind === 'disabled') {
        await expect(page.getByRole('alert')).toContainText('não está mais disponível')
        await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
      } else {
        await expect(page.getByRole('alert')).toContainText(kind === 'price' ? 'preço de' : kind === 'name' ? 'nome de' : 'duração de')
        await page.getByRole('button', { name: 'Próximo', exact: true }).click()
        await pickDay(page, integration.date)
        await page.getByRole('radio', { name: '13:00', exact: true }).check()
        await page.getByRole('button', { name: 'Próximo', exact: true }).click()
        await expect(page.getByLabel('Nome completo')).toHaveValue('Cliente E2E')
        await expect(page.getByLabel('Telefone', { exact: true })).toHaveValue('71999999999')
        await page.getByRole('button', { name: 'Revisar agendamento' }).click()
        expect(writes).toBe(0)
        const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api/bookings' && r.request().method() === 'POST')
        await page.getByRole('button', { name: 'Confirmar agendamento', exact: true }).click()
        expect((await response).status()).toBe(201)
        await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeVisible()
        expect(writes).toBe(1)
        const booked = rows('SELECT * FROM bookings')[0]
        expect(booked.service_price_cents_snapshot).toBe(kind === 'price' ? 5000 : 4500)
        expect(Number(booked.ends_at_utc) - Number(booked.starts_at_utc)).toBe((kind === 'duration' ? 90 : 60) * 60000)
      }
    } finally { await admin.close() }
  })
}

test('O2 — a service edit after preflight rejects a multi-service POST atomically and needs explicit reconfirmation', async ({ page, browser, integration }) => {
  const admin = await browser.newContext({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
  try {
    expect((await post(admin, '/api/admin/login', { email: 'admin@e2e.example.test', password })).status()).toBe(200)
    const created = await post(admin, '/api/admin/services', { name: 'Barba oferta E2E', priceCents: 2000, durationMinutes: 15 })
    expect(created.status()).toBe(201)
    const beard = (await created.json()).data as { id: number }
    await page.goto('/')
    await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
    await page.getByRole('checkbox', { name: /Barba oferta E2E/ }).check()
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await pickDay(page, integration.date)
    await page.getByRole('radio', { name: '09:00', exact: true }).check()
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await page.getByLabel('Nome completo').fill('Contato oferta E2E')
    await page.getByLabel('Telefone', { exact: true }).fill('71999999999')
    await page.getByRole('button', { name: 'Revisar agendamento' }).click()
    let writes = 0
    await page.route(`${env.backendURL}/api/bookings`, async route => {
      if (route.request().method() === 'POST' && ++writes === 1) {
        const token = await csrf(admin)
        const edit = await admin.request.patch(`${env.backendURL}/api/admin/services/${beard.id}`, { data: { priceCents: 3000 }, headers: { 'X-XSRF-TOKEN': token } })
        expect(edit.status()).toBe(200)
      }
      await route.continue()
    })
    const rejected = page.waitForResponse(r => new URL(r.url()).pathname === '/api/bookings' && r.request().method() === 'POST')
    await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
    const conflict = await rejected
    expect(conflict.status()).toBe(409)
    const error = await conflict.json()
    expect(error.code).toBe('BOOKING_OFFER_CHANGED')
    expect(JSON.stringify(error)).not.toMatch(/71999999999|Contato oferta|customerId|sqlite/i)
    await expect(page.getByRole('alert')).toContainText('Barba oferta E2E: preço de')
    expect(writes).toBe(1)
    expect(rows('SELECT * FROM bookings')).toEqual([])
    expect(rows('SELECT * FROM booking_services')).toEqual([])
    expect(rows('SELECT * FROM customers')).toEqual([])
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await pickDay(page, integration.date)
    await page.getByRole('radio', { name: '13:00', exact: true }).check()
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await expect(page.getByLabel('Nome completo')).toHaveValue('Contato oferta E2E')
    await page.getByRole('button', { name: 'Revisar agendamento' }).click()
    const accepted = page.waitForResponse(r => new URL(r.url()).pathname === '/api/bookings' && r.request().method() === 'POST')
    await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
    expect((await accepted).status()).toBe(201)
    await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeVisible()
    expect(writes).toBe(2)
    expect(rows('SELECT service_price_cents_snapshot FROM bookings')[0].service_price_cents_snapshot).toBe(7500)
    expect(rows('SELECT * FROM booking_services')).toHaveLength(2)
  } finally { await admin.close() }
})


test('R1 — all administrative sections reflow at five widths and two font sizes without overlapping keyboard controls', async ({ page, integration }, testInfo) => {
  await login(page)
  await chooseDay(page, integration.date)
  const token = await csrf(page.context())
  const serviceId = rows('SELECT id FROM services ORDER BY id')[0].id
  const longName = 'Serviço de cuidados personalizados '.repeat(3).trim()
  const changed = await page.request.patch(`${env.backendURL}/api/admin/services/${serviceId}`, {
    headers: { 'X-XSRF-TOKEN': token }, data: { name: longName },
  })
  expect(changed.status()).toBe(200)
  const customerName = 'Cliente sintético com sobrenome extenso '.repeat(3).trim()
  const customer = await post(page.context(), '/api/admin/customers', { name: customerName, phone: '551199999999999' })
  expect(customer.status()).toBe(201)
  const measurements = []
  const sections = ['Início', 'Agenda', 'Serviços', 'Clientes', 'Config.']
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const font of ['100%', '200%']) {
      await page.evaluate(value => { document.documentElement.style.fontSize = value }, font)
      for (const section of sections) {
        const button = page.getByRole('navigation', { name: 'Seções administrativas' }).getByRole('button', { name: section, exact: true })
        await button.focus()
        await page.keyboard.press('Enter')
        await expect(button).toHaveAttribute('aria-current', 'page')
        await expect(page.getByText(/Carregando/)).toHaveCount(0)
        await page.evaluate(() => document.fonts.ready)
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const navigation = page.getByRole('navigation', { name: 'Seções administrativas' })
        await navigation.getByRole('button').first().focus()
        for (let index = 1; index < sections.length; index++) {
          await page.keyboard.press('Tab')
          await expect(navigation.getByRole('button').nth(index)).toBeFocused()
        }
        await button.focus()
        const geometry = await page.evaluate(() => {
          const nav = document.querySelector<HTMLElement>('.admin-sections')!
          const controls = [...nav.querySelectorAll('button')]
          const contained = (el: Element) => {
            const box = el.getBoundingClientRect()
            const range = document.createRange()
            range.selectNodeContents(el)
            return [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1)
          }
          return {
            viewport: innerWidth, document: document.documentElement.scrollWidth,
            headerBoxes: [...document.querySelectorAll('.site-brand > span, .profile-menu summary, .notifications-button')].map(el => ({className: el.className, rect: el.getBoundingClientRect().toJSON()})),
            navigationTextContained: controls.every(contained),
            brandClear: [...document.querySelectorAll('.site-brand > span')].every(el => {
              const a = el.getBoundingClientRect()
              return [...document.querySelectorAll('.profile-menu summary, .notifications-button, .admin-sections button')].every(control => {
                const b = control.getBoundingClientRect()
                return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom
              })
            }),
            readable: [...document.querySelectorAll<HTMLElement>('.service-data, .customer-data, .settings-text')].every(el => el.clientWidth >= parseFloat(getComputedStyle(el).fontSize) * 3 && el.scrollWidth <= el.clientWidth + 1),
            dateContained: [...document.querySelectorAll<HTMLElement>('.panel-date')].every(el => el.scrollWidth <= el.clientWidth + 1),
            reservedNavigation: parseFloat(getComputedStyle(document.querySelector('.site-shell')!).getPropertyValue('--panel-bar')),
            navigationHeight: getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0,
          }
        })
        measurements.push({ width, font, section, ...geometry })
        expect.soft(geometry.document, `${section} ${width} ${font}: document overflow`).toBeLessThanOrEqual(width + 1)
        expect.soft(geometry.navigationTextContained, `${section} ${width} ${font}: navigation labels`).toBe(true)
        expect.soft(geometry.readable, `${section} ${width} ${font}: readable content`).toBe(true)
        expect.soft(geometry.brandClear, `${section} ${width} ${font}: header overlap`).toBe(true)
        expect.soft(geometry.dateContained, `${section} ${width} ${font}: date`).toBe(true)
        expect.soft(Math.abs(geometry.reservedNavigation - geometry.navigationHeight)).toBeLessThanOrEqual(1)
        const focus = await button.evaluate(el => ({ style: getComputedStyle(el).outlineStyle, width: parseFloat(getComputedStyle(el).outlineWidth) }))
        expect.soft(focus.style).toBe('solid')
        expect.soft(focus.width).toBeGreaterThanOrEqual(3)
        if ((width === 320 && font === '200%') || (width === 1440 && font === '100%'))
          await page.screenshot({ path: testInfo.outputPath(`reflow-${width}-${font}-${section.replace('.', '')}.png`), fullPage: true })
        if (section === 'Serviços') await expect(page.getByRole('heading', { name: longName })).toBeVisible()
        if (section === 'Clientes') await expect(page.getByText(customerName, { exact: true })).toBeVisible()
      }
    }
  }
  await testInfo.attach('administrative-reflow-50', { body: JSON.stringify(measurements, null, 2), contentType: 'application/json' })
})


test('R2 — production schedule editor reflows at five widths with normal and enlarged text', async ({ page, integration }, testInfo) => {
  await login(page)
  await schedule(page, integration)
  await dateQuery(page, integration.date)
  await page.getByLabel('Abrangência', { exact: true }).selectOption('slots')
  // Exercise the longest weekday independently of the fixture's current date.
  await page.getByLabel('Dia da semana').selectOption('1')
  const measurements = []
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const width of [320,360,390,768,1440]) {
    await page.setViewportSize({width,height:1000})
    for (const font of ['100%','200%']) {
      await page.evaluate(value => {document.documentElement.style.fontSize=value},font)
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const box = await page.evaluate(() => {
        const date = document.querySelector<HTMLInputElement>('.schedule-query input[type=date]')!
        const style = getComputedStyle(date)
        const canvas = document.createElement('canvas').getContext('2d')!
        canvas.font = style.font
        const dateText = date.value.split('-').reverse().join('/')
        const available = date.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        // Native segments are shadow UI: scrollWidth alone misses a truncated year.
        const required = canvas.measureText(dateText).width + parseFloat(style.fontSize) + 10
        const selectsMeasured = [...document.querySelectorAll<HTMLSelectElement>('.schedule-dashboard select')].map(select => {
          const font = getComputedStyle(select)
          canvas.font = font.font
          const text = select.selectedOptions[0]?.textContent ?? ''
          // CSS reserves the custom arrow inside right padding. Do not count it
          // twice, but do include any arrow portion extending beyond that padding.
          const arrowWidth = font.backgroundImage === 'none' ? 0 : parseFloat(font.backgroundSize) || 0
          const arrowInset = parseFloat(font.backgroundPositionX.match(/([\d.]+)px\)?$/)?.[1] ?? '0')
          const right = Math.max(parseFloat(font.paddingRight), arrowWidth ? arrowWidth + arrowInset : 0)
          return {text,required:canvas.measureText(text).width,available:select.clientWidth - parseFloat(font.paddingLeft) - right,arrowWidth,arrowInset,appearance:font.appearance,background:font.backgroundImage,paddingLeft:font.paddingLeft,paddingRight:font.paddingRight}
        })
        const selectsReadable = selectsMeasured.every(s=>s.required<=s.available)
        return {
        selectsReadable, selectsMeasured, dateReadable: available >= required, dateAvailable: available, dateRequired: required,
        document:document.documentElement.scrollWidth, viewport:innerWidth,
        fields:[...document.querySelectorAll<HTMLElement>('.schedule-field,.schedule-hours label,.schedule-records li')].every(el=>el.scrollWidth<=el.clientWidth+1),
        actions:[...document.querySelectorAll<HTMLElement>('.schedule-dashboard button')].every(el=>el.getBoundingClientRect().right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1),
      }
      })
      measurements.push({width,font,...box})
      expect.soft(box.document,`${width} ${font} document`).toBeLessThanOrEqual(width+1)
      expect.soft(box.fields,`${width} ${font} fields`).toBe(true)
      expect.soft(box.dateReadable,`${width} ${font}: native date needs ${box.dateRequired}px, has ${box.dateAvailable}px`).toBe(true)
      expect.soft(box.actions,`${width} ${font} actions`).toBe(true)
      expect.soft(box.selectsReadable,`${width} ${font} selected text`).toBe(true)
      const day = page.getByLabel('Dia da semana')
      await day.focus()
      await page.keyboard.press('Tab')
      await expect(page.getByLabel('Atendimento ativo neste dia')).toBeFocused()
      const focus = await page.getByLabel('Atendimento ativo neste dia').evaluate(el=>getComputedStyle(el).outlineStyle)
      expect(focus).toBe('solid')
      if (width===320 || width===1440) await page.screenshot({path:testInfo.outputPath(`schedule-${width}-${font}.png`),fullPage:true})
    }
  }
  expect(errors).toEqual([])
  await testInfo.attach('schedule-editor-reflow',{body:JSON.stringify(measurements,null,2),contentType:'application/json'})
})

test('R3 — dirty production drafts survive declined navigation and browser forward, then leave only with consent', async ({ page }) => {
  await login(page)
  await page.getByRole('link',{name:'Lourenço Barbearia, início'}).click()
  await expect(page.getByRole('heading',{name:'Escolha seu cuidado.'})).toBeVisible()
  await page.goBack()
  await page.getByRole('button',{name:'Config.',exact:true}).click()
  await page.getByRole('button',{name:/^Horário de funcionamento/}).click()
  await expect(page.getByLabel('Abertura',{exact:true})).toHaveValue('540')
  await page.getByLabel('Abertura',{exact:true}).selectOption('480')
  for (const name of ['Voltar para Configurações','Recarregar calendário','Serviços']) {
    page.once('dialog', async dialog=>{expect(dialog.type()).toBe('confirm');await dialog.dismiss()})
    await page.getByRole('button',{name,exact:true}).click()
    await expect(page.getByLabel('Abertura',{exact:true})).toHaveValue('480')
  }
  page.once('dialog',dialog=>dialog.dismiss())
  await page.getByRole('link',{name:'Lourenço Barbearia, início'}).click()
  await expect(page).toHaveURL(/\/admin$/)
  const blocked = page.waitForEvent('dialog')
  const cancelledNavigation = page.evaluate(()=>window.history.forward())
  await (await blocked).dismiss()
  await cancelledNavigation
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByLabel('Abertura',{exact:true})).toHaveValue('480')
  const allowed = page.waitForEvent('dialog')
  const acceptedNavigation = page.evaluate(()=>window.history.forward())
  await (await allowed).accept()
  await acceptedNavigation
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading',{name:'Escolha seu cuidado.'})).toBeVisible()
  await expect(page.getByLabel('Dia da semana')).toHaveCount(0)
})

// These regressions run only against the runner's own fixture/server/database.
function independentUxEnvironment() {
  expect(env.root).not.toContain('lourenco-product-demo')
  expect(new URL(env.backendURL).port).not.toBe('3355')
  expect(new URL(env.frontendURL).port).not.toBe('5195')
}
const paint = (page: Page) => page.evaluate(() => new Promise<void>(resolve => {
  let previous = scrollY, stable = 0
  const frame = () => {
    stable = scrollY === previous ? stable + 1 : 0
    previous = scrollY
    if (stable >= 3) resolve()
    else requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}))

test('U1 — a slow date consultation keeps the weekly layout and draft, then reveals real records without a full reload', async ({page,integration},info)=>{
  independentUxEnvironment()
  await login(page);await schedule(page,integration)
  await page.getByLabel('Abertura',{exact:true}).selectOption('480')
  let prompts=0,weeklyReads=0,writes=0
  page.on('dialog',async dialog=>{prompts++;await dialog.dismiss()})
  page.on('request',request=>{
    if(new URL(request.url()).pathname==='/api/admin/booking-settings'&&request.method()==='GET')weeklyReads++
    if(['/api/admin/booking-settings','/api/admin/calendar-exceptions'].includes(new URL(request.url()).pathname)&&request.method()!=='GET')writes++
  })
  let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve})
  await page.route('**/api/admin/calendar-exceptions?**',async route=>{await gate;await route.continue()})
  await page.getByLabel('Data dos bloqueios').fill(integration.date)
  await page.getByRole('button',{name:'Consultar data',exact:true}).scrollIntoViewIfNeeded()
  await paint(page)
  await page.evaluate(()=>{(window as unknown as {weeklyNode:Element|null}).weeklyNode=document.querySelector('form[aria-label="Configurar dia semanal"]')})
  const before=await page.evaluate(()=>{
    const button=document.querySelector('.schedule-query button')!,bar=document.querySelector('.admin-sections')!
    document.querySelector('.schedule-query')!.addEventListener('submit',()=>{(window as unknown as {submitY:number}).submitY=scrollY},{capture:true,once:true})
    return{y:scrollY,height:document.documentElement.scrollHeight,button:button.getBoundingClientRect().toJSON(),bar:bar.getBoundingClientRect().toJSON()}
  })
  await page.getByRole('button',{name:'Consultar data',exact:true}).click()
  await expect(page.getByText(/^Consultando bloqueios de/)).toBeVisible()
  const loading=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight,sameWeek:(window as unknown as {weeklyNode:Element|null}).weeklyNode===document.querySelector('form[aria-label="Configurar dia semanal"]'),submitY:(window as unknown as {submitY:number}).submitY}))
  expect(loading.sameWeek).toBe(true)
  expect(loading.height).toBeGreaterThanOrEqual(before.height-2)
  // Native button focus may reveal it above fixed navigation before submit.
  // Measure the request itself from its native submission, not before click.
  expect(Math.abs(loading.y-loading.submitY)).toBeLessThanOrEqual(8)
  await expect(page.getByText('Carregando calendário…',{exact:true})).toHaveCount(0)
  await page.screenshot({path:info.outputPath('date-loading-after.png')})
  release()
  const heading=page.getByRole('heading',{name:'Registros de '+integration.date.split('-').reverse().join('/')})
  await expect(heading).toBeFocused()
  await expect(page.getByText('15:00–16:00 · Bloqueado',{exact:true})).toBeVisible()
  await paint(page)
  const after=await heading.evaluate(el=>({y:scrollY,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,viewport:innerHeight}))
  expect(after.y).toBeGreaterThan(100)
  expect(after.top).toBeGreaterThanOrEqual(0)
  expect(after.bottom).toBeLessThan(after.viewport)
  await expect(page.getByLabel('Abertura',{exact:true})).toHaveValue('480')
  expect(weeklyReads).toBe(0);expect(writes).toBe(0);expect(prompts).toBe(0)
  expect(await page.evaluate(()=>(window as unknown as {weeklyNode:Element|null}).weeklyNode===document.querySelector('form[aria-label="Configurar dia semanal"]'))).toBe(true)
  await page.screenshot({path:info.outputPath('date-result-after.png')})
  await page.unroute('**/api/admin/calendar-exceptions?**')
  const today=await page.evaluate(()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))
  await dateQuery(page,today)
  await expect(page.getByText('Nenhum bloqueio excepcional registrado nesta data.',{exact:true})).toBeVisible()
  await expect(page.getByText('Data selecionada ainda não consultada.',{exact:false})).toHaveCount(0)
  expect(weeklyReads).toBe(0);expect(writes).toBe(0)
  await info.attach('date-query-layout-after',{body:JSON.stringify({before,loading,after,weeklyReads,writes,prompts},null,2),contentType:'application/json'})
})

test('U2 — customer summaries stay inside their container and above search and list at five widths and two text sizes', async ({page},info)=>{
  independentUxEnvironment();await login(page)
  const created=await post(page.context(),'/api/admin/customers',{name:'Cliente sintético de reflow com nome extenso',phone:'12025550101'})
  expect(created.status()).toBe(201)
  await page.getByRole('button',{name:'Clientes',exact:true}).click()
  await expect(page.getByRole('list',{name:'Clientes',exact:true})).toBeVisible()
  const measured=[]
  for(const width of [320,360,390,768,1440]){
    await page.setViewportSize({width,height:1000})
    for(const font of ['100%','200%']){
      await page.evaluate(v=>document.documentElement.style.fontSize=v,font);await paint(page)
      const g=await page.evaluate(()=>{
        const parent=document.querySelector('.customers .home-stats')!.getBoundingClientRect(),cards=[...document.querySelectorAll('.customers .home-stats > li')].map(el=>el.getBoundingClientRect()),search=document.querySelector('.customer-search')!.getBoundingClientRect(),list=document.querySelector('.customer-list')!.getBoundingClientRect()
        return{height:parent.height,inside:cards.every(c=>c.bottom<=parent.bottom+1),searchClear:cards.every(c=>c.bottom<=search.top),listClear:cards.every(c=>c.bottom<=list.top),document:document.documentElement.scrollWidth}
      })
      measured.push({width,font,...g});expect.soft(g.inside,`${width}/${font}: card inside`).toBe(true);expect.soft(g.searchClear,`${width}/${font}: search`).toBe(true);expect.soft(g.listClear,`${width}/${font}: list`).toBe(true);expect.soft(g.document).toBeLessThanOrEqual(width+1)
      if((width===320&&font==='200%')||(width===1440&&font==='100%'))await page.screenshot({path:info.outputPath(`customers-${width}-${font}.png`),fullPage:true})
    }
  }
  await info.attach('customer-summary-intersections',{body:JSON.stringify(measured,null,2),contentType:'application/json'})
})

test('U3 — injected read failures stay next to the date and recover by consulting again, without a global reload', async ({page,integration},info)=>{
  independentUxEnvironment();await login(page);await schedule(page,integration)
  let mode:'network'|'503'|'429'|'ok'='network',reloads=0
  page.on('request',r=>{if(new URL(r.url()).pathname==='/api/admin/booking-settings'&&r.method()==='GET')reloads++})
  await page.route('**/api/admin/calendar-exceptions?**',async route=>{
    if(mode==='network')await route.abort('failed')
    else if(mode==='ok')await route.continue()
    else await route.fulfill({status:Number(mode),headers:{'Access-Control-Allow-Origin':env.frontendURL,'Access-Control-Allow-Credentials':'true','Access-Control-Expose-Headers':'Retry-After',...(mode==='429'?{'Retry-After':'1'}:{})},contentType:'application/json',body:JSON.stringify({message:'Consulta temporariamente indisponível.'})})
  })
  for(const failure of ['network','503','429'] as const){
    mode=failure
    await page.getByLabel('Data dos bloqueios').fill(integration.date)
    await page.getByRole('button',{name:'Consultar data',exact:true}).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('button',{name:'Revisar bloqueios da data'})).toBeDisabled()
    const alert=await page.getByRole('alert').boundingBox();expect(alert!.y).toBeGreaterThanOrEqual(0);expect(alert!.y).toBeLessThan(page.viewportSize()!.height)
    await page.screenshot({path:info.outputPath(`date-${failure}.png`)})
    if(failure==='429')await expect(page.getByRole('button',{name:/Aguarde \d+s para consultar/})).toBeDisabled()
    mode='ok'
    await expect(page.getByRole('button',{name:'Consultar data',exact:true})).toBeEnabled()
    await page.getByRole('button',{name:'Consultar data',exact:true}).click()
    await expect(page.getByRole('heading',{name:'Registros de '+integration.date.split('-').reverse().join('/')})).toBeFocused()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('button',{name:'Revisar bloqueios da data'})).toBeEnabled()
  }
  expect(reloads).toBe(0)
})

for(const denial of ['expire','revoke'] as const)test(`U4 — a real ${denial} on the next date read removes private state`,async({page,integration})=>{
  independentUxEnvironment();await login(page);await schedule(page,integration)
  await fixture(denial)
  const denied=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/admin/calendar-exceptions'&&r.request().method()==='GET')
  await page.getByLabel('Data dos bloqueios').fill(integration.date)
  await page.getByRole('button',{name:'Consultar data',exact:true}).click()
  expect((await denied).status()).toBe(denial==='expire'?401:403)
  await expect(page.getByRole('heading',{name:'Login do administrador'})).toBeVisible()
  await expect(page.getByLabel('Dia da semana')).toHaveCount(0)
})

test('U5 — keyboard fields remain above fixed navigation, with visible focus and stable modal background',async({page,integration},info)=>{
  independentUxEnvironment();await login(page);await schedule(page,integration)
  const measured=[]
  for(const width of [320,360,390,768,1440]){
    await page.setViewportSize({width,height:1000})
    for(const font of ['100%','200%']){
      await page.evaluate(v=>document.documentElement.style.fontSize=v,font);await paint(page)
      await page.getByLabel('Dia da semana').focus()
      for(let index=0;index<6;index++){
        await page.keyboard.press('Tab');await paint(page)
        const g=await page.evaluate(()=>{const active=document.activeElement!,rect=active.getBoundingClientRect(),nav=document.querySelector('.admin-sections')!,bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;return{top:rect.top,bottom:rect.bottom,limit:bottom,outline:getComputedStyle(active).outlineStyle}})
        measured.push({width,font,index,...g});expect.soft(g.top,`${width}/${font}/${index}: top`).toBeGreaterThanOrEqual(0);expect.soft(g.bottom,`${width}/${font}/${index}: bottom`).toBeLessThanOrEqual(g.limit-8);expect.soft(g.outline).toBe('solid')
        if(width===320&&font==='100%'&&index===2)await page.screenshot({path:info.outputPath('focus-field-after.png')})
      }
    }
  }
  await page.evaluate(()=>document.documentElement.style.fontSize='100%')
  const review=page.getByRole('button',{name:'Revisar dia semanal'});await review.scrollIntoViewIfNeeded();await review.focus();await paint(page);const before=await page.evaluate(()=>scrollY)
  await page.keyboard.press('Enter');await expect(page.getByRole('button',{name:'Voltar sem alterar'})).toBeFocused();await paint(page)
  expect(await page.evaluate(()=>scrollY)).toBe(before)
  await page.keyboard.press('Escape');await expect(review).toBeFocused()
  await info.attach('keyboard-navigation-clearance',{body:JSON.stringify(measured,null,2),contentType:'application/json'})
})

test('U6 — public review stacks readable values in constrained text space while preserving every booking detail',async({page,integration},info)=>{
  independentUxEnvironment();await prepareBooking(page,integration,'Cliente sintético com nome extenso para revisão')
  const original=await page.locator('.booking-summary').innerText(),measurements=[]
  for(const width of [320,360,390,768,1440]){
    await page.setViewportSize({width,height:1000})
    for(const font of ['100%','200%']){
      await page.evaluate(v=>document.documentElement.style.fontSize=v,font);await paint(page)
      const g=await page.locator('.booking-summary').evaluate(el=>{
        const style=getComputedStyle(el),content=el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),constrained=content<=24*parseFloat(getComputedStyle(document.documentElement).fontSize)
        const rows=[...el.querySelectorAll(':scope > div')].map(row=>{const dt=row.querySelector('dt')!,dd=row.querySelector('dd')!,a=dt.getBoundingClientRect(),b=dd.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(dd);return{label:dt.textContent,value:dd.textContent,stacked:b.top>=a.bottom,singleLine:range.getClientRects().length===1,inside:dd.scrollWidth<=dd.clientWidth+1}})
        return{constrained,rows,document:document.documentElement.scrollWidth}
      })
      measurements.push({width,font,...g})
      expect(await page.locator('.booking-summary').innerText()).toBe(original)
      expect.soft(g.document).toBeLessThanOrEqual(width+1)
      for(const row of g.rows){expect.soft(row.inside).toBe(true);if(g.constrained)expect.soft(row.stacked,`${width}/${font}/${row.label}: stack`).toBe(true);if(g.constrained&&['Valor','Data','Horário','Telefone'].includes(row.label!))expect.soft(row.singleLine,`${width}/${font}/${row.label}: line`).toBe(true)}
      if((width===320&&font==='200%')||(width===1440&&font==='100%'))await page.screenshot({path:info.outputPath(`review-${width}-${font}.png`),fullPage:true})
    }
  }
  await expect(page.getByRole('button',{name:'Confirmar agendamento',exact:true})).toBeEnabled()
  expect(rows('SELECT COUNT(*) AS total FROM bookings')[0].total).toBe(0)
  await info.attach('public-review-reflow',{body:JSON.stringify(measurements,null,2),contentType:'application/json'})
})

// A handoff verifies recipient/URL only. No message is sent to a real external account.
test('F1 — authenticated customer WhatsApp requires an explicit country and hands off without sending or changing records', async ({ page, context }) => {
  await login(page)
  const created = await post(context, '/api/admin/customers', { name: 'Contato sintético', phone: '12025550101' })
  expect(created.status()).toBe(201)
  const before = rows('SELECT * FROM customers')
  await page.getByRole('button', { name: 'Clientes', exact: true }).click()
  const trigger = page.getByRole('button', { name: 'WhatsApp de Contato sintético' })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  const number = dialog.getByLabel('Número internacional do WhatsApp')
  await expect(number).toHaveValue('12025550101')
  await expect(dialog.getByRole('link')).toHaveCount(0)
  await number.fill('12025550101')
  await number.press('Tab')
  await expect(dialog.getByRole('alert')).toContainText('código do país')
  await number.fill('+1 (202) 555-0101')
  const link = dialog.getByRole('link', { name: 'Abrir conversa no WhatsApp' })
  await expect(link).toHaveAttribute('href', 'https://wa.me/12025550101')
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  const handoffs: string[] = []
  await context.route('https://wa.me/**', async route => {
    handoffs.push(route.request().url())
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Synthetic handoff</title>' })
  })
  const popup = context.waitForEvent('page')
  await link.click()
  const tab = await popup
  await tab.waitForLoadState()
  expect(handoffs).toEqual(['https://wa.me/12025550101'])
  expect(rows('SELECT * FROM customers')).toEqual(before)
  expect(rows('SELECT * FROM bookings')).toEqual([])
  await tab.close()
  await dialog.getByRole('button', { name: 'Voltar sem abrir' }).click()
  await expect(trigger).toBeFocused()
})

test('F2 — configuration states are truthful and unconfigured public contact is noninteractive', async ({ page }) => {
  await page.goto('/')
  const contact = page.getByRole('complementary', { name: 'Contato da barbearia' })
  await expect(contact).toContainText('WhatsApp da barbearia não configurado.')
  await expect(contact.getByRole('link')).toHaveCount(0)
  await login(page)
  await page.getByRole('button', { name: 'Config.', exact: true }).click()
  await page.getByRole('button', { name: /Sobre Versão/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Versão de desenvolvimento')
  await expect(dialog).toContainText('Política de privacidade ainda não publicada.')
  await expect(dialog).not.toContainText('pipipopopo')
  await expect(dialog).not.toContainText('v1.0.0')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Segurança Login/ }).click()
  await expect(page.getByRole('dialog')).toContainText('ainda não está disponível')
  await page.keyboard.press('Escape')
})

test('F3 — customer contact dialog preserves readable controls and keyboard focus at five widths and two text sizes', async ({ page, context }, info) => {
  await login(page)
  const created = await post(context, '/api/admin/customers', { name: 'Contato sintético com nome extenso para validação responsiva', phone: '12025550101' })
  expect(created.status()).toBe(201)
  await page.getByRole('button', { name: 'Clientes', exact: true }).click()
  await page.getByRole('button', { name: /^WhatsApp de Contato sintético/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Número internacional do WhatsApp').fill('+1 202 555 0101')
  const measurements = []
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const font of ['100%', '200%']) {
      await page.evaluate(value => { document.documentElement.style.fontSize = value }, font)
      const measured = await dialog.evaluate(element => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element.querySelector('a')!)
        const luminance = (color: string) => {
          const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(value => {
            const channel = Number(value) / 255
            return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
          })
          return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722
        }
        const light = luminance(style.color), dark = luminance(style.backgroundColor)
        const contrast = (Math.max(light, dark) + .05) / (Math.min(light, dark) + .05)
        return { width: innerWidth, client: element.clientWidth, scroll: element.scrollWidth, contrast,
          controls: [...element.querySelectorAll('input, a, button')].map(control => {
            const box = control.getBoundingClientRect()
            return { left: box.left, right: box.right, min: rect.left, max: rect.right }
          }) }
      })
      measurements.push({font,...measured})
      expect(measured.scroll).toBeLessThanOrEqual(measured.client + 1)
      expect(measured.contrast).toBeGreaterThanOrEqual(4.5)
      for (const control of measured.controls) {
        expect(control.left).toBeGreaterThanOrEqual(control.min - 1)
        expect(control.right).toBeLessThanOrEqual(control.max + 1)
      }
      await dialog.getByLabel('Número internacional do WhatsApp').focus()
      await page.keyboard.press('Tab')
      await expect(dialog.getByRole('link')).toBeFocused()
      if ((width === 320 && font === '200%') || (width === 1440 && font === '100%'))
        await page.screenshot({ path: info.outputPath(`contact-${width}-${font}.png`), fullPage: true })
    }
  }
  await info.attach('contact-reflow', { body: JSON.stringify(measurements), contentType: 'application/json' })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^WhatsApp de Contato sintético/ })).toBeFocused()
})
