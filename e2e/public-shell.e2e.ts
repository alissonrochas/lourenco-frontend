import { test as base, expect, type Page } from '@playwright/test'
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
async function atTitle(page: Page, name = 'Escolha seu cuidado.') {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))
}
async function tabTo(page: Page, target: ReturnType<Page['locator']>) {
  for (let i = 0; i < 25; i++) {
    if (await target.evaluate(el => document.activeElement === el)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Keyboard target not reached in the expected tab order')
}
async function prepare(page: Page, date: string, time = '09:00') {
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await pickDay(page, date)
  await page.getByRole('radio', { name: time, exact: true }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await page.getByLabel('Nome completo').fill('Cliente sintético público')
  await page.getByLabel('Telefone', { exact: true }).fill('71999999999')
  await page.getByRole('button', { name: 'Revisar agendamento' }).click()
}

test('public entry is compact at five widths with one H1, real skip navigation, reflow and admin access', async ({ page, integration }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const measurements = []
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const first = page.getByRole('checkbox', { name: /Corte E2E/ })
    await expect(first).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }))
    await atTitle(page)
    const measured = await page.evaluate(() => {
      const box = (el: Element) => { const b = el.getBoundingClientRect(); return { y: b.y, bottom: b.bottom, height: b.height } }
      return { width: innerWidth, height: innerHeight, scrollY, service: box(document.querySelector('.service-option')!), primary: box(document.querySelector('.booking-primary')!), radio: box(document.querySelector('.service-option input')!) }
    })
    measurements.push(measured)
    expect(measured.service.y).toBeLessThan(560)
    expect(measured.service.bottom).toBeLessThanOrEqual(900)
    expect(measured.primary.bottom).toBeLessThanOrEqual(900)
    await noOverflow(page)
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toBeFocused()
    // The existing flow focuses its title. Walk backwards through the shared header.
    for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+Tab')
    const skip = page.getByRole('link', { name: 'Ir para o conteúdo principal' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    expect(await skip.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('solid')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main', { name: 'Conteúdo principal' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(first).toBeFocused()
    const focus = await first.evaluate(el => { const s = getComputedStyle(el); return { outline: s.outlineStyle, width: s.outlineWidth, shadow: s.boxShadow } })
    expect(focus.outline).toBe('solid')
    expect(Number.parseFloat(focus.width)).toBeGreaterThanOrEqual(3)
    expect(focus.shadow).not.toBe('none')
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto')
    if (width === 320) {
      await page.keyboard.press('Space')
      await expect(first).toBeChecked()
      const continueButton = page.getByRole('button', { name: 'Próximo', exact: true })
      await tabTo(page, continueButton)
      await page.keyboard.press('Enter')
      const month = page.getByLabel('Mês do atendimento')
      await expect(month).toBeEnabled()
      await tabTo(page, month)
      const chosen = page.getByRole('group', { name: 'Escolher dia' }).locator('[aria-pressed="true"]')
      await tabTo(page, chosen)
      // The fixture's day is a week after the first one.
      for (let day = 0; day < 7; day++) await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
      await expect(chosen).toContainText(integration.date.slice(8))
      const slot = page.getByRole('radio', { name: '09:00', exact: true })
      await expect(slot).toBeVisible()
      await tabTo(page, slot)
      await page.keyboard.press('Space')
      await tabTo(page, continueButton)
      await page.keyboard.press('Enter')
      const phone = page.getByLabel('Telefone', { exact: true })
      await tabTo(page, phone)
      await phone.fill('71999999999')
      const name = page.getByLabel('Nome completo')
      await tabTo(page, name)
      await name.fill('Cliente de teclado')
      await tabTo(page, page.getByRole('button', { name: 'Revisar agendamento' }))
      await page.keyboard.press('Enter')
      await expect(page.getByRole('button', { name: 'Confirmar agendamento' })).toBeVisible()
      await atTitle(page, 'Agende seu horário.')
      await expect(page.getByRole('list', { name: 'Etapas do agendamento' }).locator('[aria-current="step"]')).toContainText('Agendamento')
    }
    await page.goto('/')
    await expect(page.getByRole('checkbox', { name: /Corte E2E/ })).toBeVisible()
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await noOverflow(page)
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeVisible()
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  }
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Login do administrador' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Ir para o conteúdo principal' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('E-mail', { exact: true })).toBeFocused()
  await page.getByLabel('E-mail', { exact: true }).fill('admin@e2e.example.test')
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar na gestão' }).click()
  await expect(page.getByRole('heading', { name: /^Olá, / })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Seções administrativas' })).toBeVisible()
  await page.goto('/pagina-desconhecida')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Ir para o conteúdo principal' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.getByRole('link', { name: 'Voltar para a página pública' }).click()
  await atTitle(page)
  expect(errors).toEqual([])
  await testInfo.attach('public-entry-positions', { body: JSON.stringify(measurements, null, 2), contentType: 'application/json' })
})

test('public shell keeps loading, empty, long text, HTTP errors, real confirmation and unanswered confirmation readable', async ({ page, integration }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/services', async route => { await gate; await route.continue().catch(() => {}) })
  await page.goto('/')
  await expect(page.getByText('Carregando serviços…', { exact: true })).toBeVisible()
  await atTitle(page)
  release()
  await expect(page.getByRole('checkbox', { name: /Corte E2E/ })).toBeVisible()
  await page.unroute('**/api/services')
  for (const status of [503, 429]) {
    await page.route('**/api/services', route => route.fulfill({ status, contentType: 'application/json', headers: status === 429 ? { 'Retry-After': '30' } : {}, body: JSON.stringify({ message: 'Indisponibilidade sintética.' }) }))
    await page.reload()
    await expect(page.getByRole('alert')).toBeVisible()
    await atTitle(page)
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
    if (status === 429) await expect(page.getByRole('button', { name: /Aguarde.*atualizar serviços/ })).toBeDisabled()
    await page.unroute('**/api/services')
  }
  await page.route('**/api/services', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) }))
  await page.reload()
  await expect(page.getByText('Nenhum serviço disponível no momento. Tente novamente mais tarde.')).toBeVisible()
  await atTitle(page)
  await page.unroute('**/api/services')
  const longName = 'Corte com acabamento detalhado e atendimento personalizado para a auditoria'
  await page.route('**/api/services', async route => {
    const response = await route.fetch()
    const payload = await response.json()
    payload.data[0].name = longName
    payload.data[0].description = 'Descrição sintética com detalhes do serviço. '.repeat(12) + 'SemEspaços'.repeat(20)
    await route.fulfill({ response, json: payload })
  })
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByText(longName, { exact: true })).toBeVisible()
    await noOverflow(page)
  }
  await page.unroute('**/api/services')
  await page.setViewportSize({ width: 390, height: 900 })
  await prepare(page, integration.date)
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  await atTitle(page, 'Seu agendamento foi realizado com sucesso!')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status='confirmed'")[0].count).toBe(1)
  await prepare(page, integration.date, '11:00')
  await page.route(`${env.backendURL}/api/bookings`, async route => {
    const response = await route.fetch()
    expect(response.status()).toBe(201)
    await route.abort('failed')
  })
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  await expect(page.getByRole('alert')).toContainText('Não envie novamente')
  await expect(page.getByRole('heading', { level: 1, name: 'Agende seu horário.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar agendamento' })).toBeDisabled()
  expect(rows("SELECT COUNT(*) AS count FROM bookings WHERE status='confirmed'")[0].count).toBe(2)
  await noOverflow(page)
})
