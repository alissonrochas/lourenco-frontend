import { test as base, expect, type Page } from '@playwright/test'
import { spawn } from 'node:child_process'
import { openSync, closeSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  integrationContext,
  fixture,
  waitForPort,
  stop,
  type FixtureInfo,
} from './environment.mjs'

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
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))
}
async function selectDate(page: Page, date: string) {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByLabel('Data do atendimento')).toBeEnabled()
  await page.getByLabel('Data do atendimento').fill(date)
  expect((await page.getByLabel('Data do atendimento').boundingBox())!.height).toBeGreaterThanOrEqual(56)
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await noOverflow(page)
  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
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
    const first = page.getByRole('radio', { name: /Corte E2E/ }), other = page.getByRole('radio', { name: /Cuidado sintético/ })
    await expect(other).toBeVisible()
    const label = first.locator('..')
    await label.hover()
    expect(await label.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(238, 241, 245)')
    await first.focus()
    await page.keyboard.press('ArrowDown')
    await expect(other).toBeChecked()
    await expect(first).not.toBeChecked()
    await expect(other).toBeFocused()
    const focus = await other.locator('..').evaluate(el => ({ style: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth }))
    expect(focus.style).toBe('solid'); expect(Number.parseFloat(focus.width)).toBeGreaterThanOrEqual(3)
    await page.keyboard.press('ArrowUp')
    await expect(first).toBeChecked()
    await expect(first.locator('..')).toHaveCSS('background-color', 'rgb(252, 248, 239)')
    const selected = (await targetAndContrast(page, '.service-option:has(input:checked)'))[0]
    expect(selected.textContrast).toBeGreaterThanOrEqual(4.5)
    expect(selected.borderContrast).toBeGreaterThanOrEqual(3)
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
    await expect(page.getByRole('radio', { name: '11:00', exact: true }).locator('..')).toHaveCSS('background-color', 'rgb(252, 248, 239)')
    const selectedSlot = (await targetAndContrast(page, '.slot-option:has(input:checked)'))[0]
    expect(selectedSlot.textContrast).toBeGreaterThanOrEqual(4.5)
    expect(selectedSlot.borderContrast).toBeGreaterThanOrEqual(3)
    for (const box of await targetAndContrast(page, '.slot-option')) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44) }
    await noOverflow(page)
    measurements.push({ width, selected, selectedSlot, grid: await page.locator('.slot-options').evaluate(el => getComputedStyle(el).gridTemplateColumns) })
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await noOverflow(page)
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('button', { name: 'Serviço, etapa concluída, voltar' }).click()
    await expect(first).toBeChecked()
    await other.check()
    await selectDate(page, integration.date)
    await expect(page.getByRole('radio', { name: '09:00', exact: true })).not.toBeChecked()
    await expect(page.getByRole('radio', { name: '11:00', exact: true })).not.toBeChecked()
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeDisabled()
  }
  expect(errors).toEqual([])
  await testInfo.attach('selection-targets-contrast-grid', { body: JSON.stringify(measurements, null, 2), contentType: 'application/json' })
})

test('touch selection, native date descriptions, loading, empty slots and read failures preserve safe progression', async ({ browser, integration }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 320, height: 900 }, timezoneId: 'America/Sao_Paulo' })
  const page = await context.newPage()
  try {
    await page.goto(env.frontendURL)
    const service = page.getByRole('radio', { name: /Corte E2E/ })
    await service.locator('..').tap(); await expect(service).toBeChecked()
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**/api/availability?*', async route => { await gate; await route.continue().catch(() => {}) })
    await page.getByRole('button', { name: 'Continuar', exact: true }).tap()
    const date = page.getByLabel('Data do atendimento')
    await expect(date).toBeDisabled()
    await expect(page.getByText('Consultando os limites de datas…')).toBeVisible()
    release()
    await expect(date).toBeEnabled()
    await page.unroute('**/api/availability?*')
    await date.fill(integration.date)
    await expect(page.locator('#booking-date-context')).toContainText(integration.date.split('-').reverse().join('/'))
    expect(await date.getAttribute('aria-describedby')).toContain('booking-date-hint')
    expect(await date.getAttribute('aria-describedby')).toContain('booking-timezone')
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
    await page.getByRole('button', { name: 'Continuar', exact: true }).tap()
    await expect(page.getByText('Consultando horários…')).toBeVisible()
    releaseSlots()
    await expect(page.getByRole('radio')).toHaveCount(1)
    const slot = page.getByRole('radio', { name: '09:00', exact: true })
    await slot.locator('..').tap(); await expect(slot).toBeChecked()
    mode = 'empty'
    await page.getByRole('button', { name: 'Atualizar horários', exact: true }).tap()
    await expect(page.getByText('Não há horários disponíveis nesta data. Escolha outro dia.')).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeDisabled()
    mode = 'network'
    await page.getByRole('button', { name: 'Atualizar horários', exact: true }).tap()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeDisabled()
    mode = '429'
    await page.getByRole('button', { name: 'Atualizar horários', exact: true }).tap()
    await expect(page.getByRole('button', { name: /Aguarde.*atualizar horários/ })).toBeDisabled()
    await noOverflow(page)
  } finally { await context.close() }
})
