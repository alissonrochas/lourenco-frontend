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
async function noOverflow(page: Page) {
  // Font swapping changes the intrinsic width of the brand; measure the final font too.
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))
}
async function selectDate(page: Page, date: string) {
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await pickDay(page, date)
  expect((await page.getByLabel('Mês do atendimento').boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await noOverflow(page)
  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await expect(page.getByRole('radio', { name: '09:00', exact: true })).toBeVisible()
}
async function targetAndContrast(page: Page, selector: string) {
  return page.locator(selector).evaluateAll(elements => {
    const luminance = (rgb: string) => {
      const values = rgb.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(c => { const n = c / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4 })
      return values[0] * .2126 + values[1] * .7152 + values[2] * .0722
    }
    const ratio = (a: string, b: string) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
    return elements.map(el => {
      const rect = el.getBoundingClientRect(), s = getComputedStyle(el)
      return { width: rect.width, height: rect.height, background: s.backgroundColor, border: s.borderColor, textContrast: ratio(s.color, s.backgroundColor), borderContrast: ratio(s.borderColor, s.backgroundColor) }
    })
  })
}

test('selection controls keep native keyboard behavior, contrast, touch targets and reflow at five widths', async ({ page, integration }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  // Only this read response is expanded; no synthetic service is submitted to the backend.
  await page.route('**/api/services', async route => {
    const response = await route.fetch(), payload = await response.json()
    payload.data.push({ ...payload.data[0], id: 999, name: 'Cuidado sintético com nome extenso para leitura em telas estreitas', description: 'Descrição longa e legível. '.repeat(12) + 'SemEspaços'.repeat(20), priceCents: 12500 })
    await route.fulfill({ response, json: payload })
  })
  const measurements = []
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const first = page.getByRole('checkbox', { name: /Corte E2E/ }), other = page.getByRole('checkbox', { name: /Cuidado sintético/ })
    await expect(other).toBeVisible()
    const label = first.locator('..')
    await label.hover()
    expect(await label.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(254, 243, 226)')
    await first.focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await expect(other).toBeFocused()
    await page.keyboard.press('Space')
    await expect(other).toBeChecked()
    await expect(first).toBeChecked()
    const focus = await other.locator('..').evaluate(el => ({ style: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth }))
    expect(focus.style).toBe('solid'); expect(Number.parseFloat(focus.width)).toBeGreaterThanOrEqual(3)
    await page.keyboard.press('Space')
    await expect(other).not.toBeChecked()
    await expect(first).toBeChecked()
    await expect(first.locator('..')).toHaveCSS('background-color', 'rgb(253, 232, 196)')
    const selected = (await targetAndContrast(page, '.service-option:has(input:checked)'))[0]
    expect(selected.textContrast).toBeGreaterThanOrEqual(4.5)
    expect(selected.border).toBe(selected.background)
    for (const box of await targetAndContrast(page, '.service-option')) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44) }
    await noOverflow(page)
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await noOverflow(page)
    const progress = page.getByRole('list', { name: 'Etapas do agendamento' })
    for (const item of await progress.getByRole('button').all()) {
      expect(await item.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
      expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await selectDate(page, integration.date)
    const slot = page.getByRole('radio', { name: '09:00', exact: true })
    await slot.focus(); await page.keyboard.press('Space')
    await expect(slot).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: '11:00', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: '11:00', exact: true }).locator('..')).toHaveCSS('background-color', 'rgb(253, 232, 196)')
    const selectedSlot = (await targetAndContrast(page, '.slot-option:has(input:checked)'))[0]
    expect(selectedSlot.textContrast).toBeGreaterThanOrEqual(4.5)
    expect(selectedSlot.border).toBe(selectedSlot.background)
    for (const box of await targetAndContrast(page, '.slot-option')) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44) }
    await noOverflow(page)
    measurements.push({ width, selected, selectedSlot, grid: await page.locator('.slot-options').evaluate(el => getComputedStyle(el).gridTemplateColumns) })
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await noOverflow(page)
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await page.getByRole('button', { name: 'Serviço, etapa concluída, voltar' }).click()
    await expect(first).toBeChecked()
    await first.uncheck()
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
    await first.check()
    await selectDate(page, integration.date)
    await expect(page.getByRole('radio', { name: '09:00', exact: true })).not.toBeChecked()
    await expect(page.getByRole('radio', { name: '11:00', exact: true })).not.toBeChecked()
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
  }
  expect(errors).toEqual([])
  await testInfo.attach('selection-targets-contrast-grid', { body: JSON.stringify(measurements, null, 2), contentType: 'application/json' })
})

test('touch selection, carousel, loading, empty slots and read failures preserve safe progression', async ({ browser, integration }) => {
  const context = await browser.newContext({ locale: 'pt-BR', hasTouch: true, viewport: { width: 320, height: 900 }, timezoneId: 'America/Sao_Paulo' })
  const page = await context.newPage()
  try {
    await page.goto(env.frontendURL)
    const service = page.getByRole('checkbox', { name: /Corte E2E/ })
    await service.locator('..').tap(); await expect(service).toBeChecked()
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**/api/availability?*', async route => { await gate; await route.continue().catch(() => {}) })
    await page.getByRole('button', { name: 'Próximo', exact: true }).tap()
    const month = page.getByLabel('Mês do atendimento')
    await expect(page.getByText('Consultando horários…')).toBeVisible()
    await expect(month).toHaveCount(0)
    release()
    await expect(month).toBeEnabled()
    await page.unroute('**/api/availability?*')
    await expect(page.getByText('Consultando horários…')).toHaveCount(0)
    const chosen = page.getByRole('group', { name: 'Escolher dia' }).locator('[aria-pressed="true"]')
    await expect(chosen).toBeInViewport()
    let mode = 'one'
    let releaseSlots!: () => void
    const slotsGate = new Promise<void>(resolve => { releaseSlots = resolve })
    await page.route('**/api/availability?*', async route => {
      if (mode === 'network') return route.abort('failed')
      if (mode === '429') return route.fulfill({ status: 429, contentType: 'application/json', headers: { 'Retry-After': '60' }, body: JSON.stringify({ message: 'Limite temporário sintético.' }) })
      if (mode === 'one') await slotsGate
      const response = await route.fetch(), payload = await response.json()
      payload.data.slots = mode === 'empty' ? [] : payload.data.slots.slice(0, 1)
      await route.fulfill({ response, json: payload })
    })
    await pickDay(page, integration.date)
    await expect(chosen).toContainText(integration.date.slice(8))
    await expect(page.getByText('Consultando horários…')).toBeVisible()
    releaseSlots()
    await expect(page.getByRole('radio')).toHaveCount(1)
    const slot = page.getByRole('radio', { name: '09:00', exact: true })
    await slot.locator('..').tap(); await expect(slot).toBeChecked()
    await expect(page.getByRole('button', { name: 'Atualizar horários', exact: true })).toHaveCount(0)
    mode = 'empty'
    await chosen.tap()
    await expect(page.getByText('Não há horários em que o atendimento caiba nesta data. Escolha outro dia.')).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
    mode = 'network'
    await chosen.tap()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Próximo', exact: true })).toBeDisabled()
    mode = '429'
    await page.getByRole('button', { name: 'Atualizar horários', exact: true }).tap()
    await expect(page.getByRole('button', { name: /Aguarde.*atualizar horários/ })).toBeDisabled()
    await noOverflow(page)
  } finally { await context.close() }
})

test('pt-BR days keep the availability query and booking payload consistent', async ({ page, integration }, testInfo) => {
  await page.goto('/')
  await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
  await page.getByRole('button', { name: 'Próximo', exact: true }).click()
  await expect(page.getByLabel('Mês do atendimento')).toBeEnabled()
  const read = await page.request.get(`${env.backendURL}/api/availability?date=${integration.date}`)
  const { minDate: min, maxDate: max } = (await read.json()).data.policy as { minDate: string; maxDate: string }
  // Select future dates inside the API policy; prefer day 6 (ambiguous) and 16.
  // Pure ISO string construction avoids timezone conversion and keeps the test valid as time advances.
  const months = [...new Set([min.slice(0, 7), max.slice(0, 7)])]
  const choose = (days: number[]) => months.flatMap(month => days.map(day => `${month}-${String(day).padStart(2, '0')}`))
    .find(value => value > min && value <= max && value !== integration.closedDate)!
  const dates = [choose([6, ...Array.from({ length: 12 }, (_, i) => i + 1)]), choose([16, ...Array.from({ length: 16 }, (_, i) => i + 13)])]
  expect(dates.every(Boolean)).toBe(true)
  const metadata = await page.evaluate(() => ({
    language: navigator.language,
    intlLocale: Intl.DateTimeFormat().resolvedOptions().locale,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    documentLang: document.documentElement.lang,
  }))
  expect(metadata).toEqual({ language: 'pt-BR', intlLocale: 'pt-BR', timezone: 'America/Sao_Paulo', documentLang: 'pt-BR' })
  const records = []
  for (const [index, value] of dates.entries()) {
    if (index > 0) {
      await page.goto('/')
      await page.getByRole('checkbox', { name: /Corte E2E/ }).check()
      await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    }
    const read = page.waitForRequest(request => new URL(request.url()).pathname === '/api/availability' && new URL(request.url()).searchParams.get('date') === value)
    await pickDay(page, value)
    await expect(page.getByRole('group', { name: 'Escolher dia' }).locator('[aria-pressed="true"]')).toContainText(value.slice(8))
    const query = new URL((await read).url()).searchParams.get('date')
    expect(query).toBe(value)
    await page.getByRole('radiogroup', { name: 'Horário disponível' }).getByRole('radio').first().check()
    await page.getByRole('button', { name: 'Próximo', exact: true }).click()
    await page.getByLabel('Nome completo').fill('Cliente sintético locale')
    await page.getByLabel('Telefone', { exact: true }).fill('71999997777')
    await page.getByRole('button', { name: 'Revisar agendamento' }).click()
    const brazilianDate = value.split('-').reverse().join('/')
    await expect(page.getByText(brazilianDate, { exact: true })).toBeVisible()
    const response = page.waitForResponse(result => new URL(result.url()).pathname === '/api/bookings' && result.request().method() === 'POST')
    await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
    const written = await response
    expect(written.status()).toBe(201)
    const sent = written.request().postDataJSON() as { localDate: string }
    expect(sent.localDate).toBe(value)
    await expect(page.getByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!', exact: true })).toBeVisible()
    const persisted = rows('SELECT local_date FROM bookings WHERE local_date=?', [value])
    expect(persisted).toHaveLength(1)
    expect(persisted[0].local_date).toBe(value)
    records.push({ chosenDate: value, brazilianDate, availabilityDate: query, postedLocalDate: sent.localDate, persistedLocalDate: persisted[0].local_date })
  }
  await testInfo.attach('native-date-locale-consistency', { body: JSON.stringify({ ...metadata, records }, null, 2), contentType: 'application/json' })
})
