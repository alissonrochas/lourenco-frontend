import { expect, test, type Locator } from '@playwright/test'
import { integrationContext } from './environment.mjs'

const env = integrationContext()
const variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
async function styles(locator: Locator) {
  return locator.evaluate(el => {
    const s = getComputedStyle(el)
    return { background: s.backgroundColor, color: s.color, border: s.borderColor, outline: s.outlineStyle, outlineColor: s.outlineColor, outlineWidth: s.outlineWidth, outlineOffset: s.outlineOffset, shadow: s.boxShadow, height: el.getBoundingClientRect().height, opacity: s.opacity, transition: s.transitionDuration }
  })
}
function contrast(a: string, b: string) {
  const luminance = (value: string) => {
    const channels = value.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    expect(channels, `Expected opaque computed sRGB: ${value}`).not.toBeNull()
    const linear = channels!.slice(1).map(v => Number(v) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722
  }
  const first = luminance(a), second = luminance(b)
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05)
}

test('shared foundation renders valid colors, variants, keyboard focus and reduced motion at five widths', async ({ page }, testInfo) => {
  const evidence = []
  // Dev-only HTML loads the real shared React components/CSS, never a product route.
  // The original 44 real-backend scenarios remain separate and unchanged.
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.mouse.move(0, 0)
    await page.goto(`${env.frontendURL}/e2e/fixtures/design-foundation.html`)
    await expect(page.getByRole('heading', { name: 'Fundação visual sintética' })).toBeVisible()
    const tokens = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      return ['background', 'foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'success', 'success-surface', 'warning', 'warning-surface', 'input', 'ring'].map(name => ({ name, value: root.getPropertyValue(`--${name}`).trim(), valid: CSS.supports('color', root.getPropertyValue(`--${name}`).trim()) }))
    })
    expect(tokens.every(token => token.valid)).toBe(true)
    expect(tokens.some(token => token.value.includes('hsl(oklch'))).toBe(false)
    // Exercise Tailwind's inline semantic mapping as well as the raw tokens.
    const brandedSurface = await styles(page.getByRole('region', { name: 'Superfície escura' }))
    expect(brandedSurface.background).toBe('rgb(15, 34, 56)')
    expect(brandedSurface.color).toBe('rgb(255, 255, 255)')
    const canvas = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor)
    const measured: Record<string, Awaited<ReturnType<typeof styles>>> = {}
    for (const variant of variants) {
      const button = page.locator(`#variant-${variant}`)
      const s = await styles(button)
      measured[variant] = s
      expect(s.height).toBeGreaterThanOrEqual(44)
      const background = s.background === 'rgba(0, 0, 0, 0)' ? canvas : s.background
      expect(contrast(s.color, background)).toBeGreaterThanOrEqual(4.5)
      if (!['ghost', 'link'].includes(variant)) expect(s.background).not.toBe('rgba(0, 0, 0, 0)')
    }
    expect(measured.default.background).toBe('rgb(15, 34, 56)')
    expect(contrast(measured.outline.border, measured.outline.background)).toBeGreaterThanOrEqual(3)
    const primary = page.locator('#variant-default')
    await primary.hover()
    await expect.poll(async () => (await styles(primary)).background).toBe('rgb(22, 47, 73)')
    const box = await primary.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await page.mouse.down()
    expect((await styles(primary)).shadow).not.toBe('none')
    await page.mouse.up()
    await expect(page.getByLabel('Cliques')).toHaveText('1')
    for (const id of ['disabled-action', 'loading-action']) {
      const action = page.locator(`#${id}`)
      await expect(action).toBeDisabled()
      expect(Number((await styles(action)).opacity)).toBe(.6)
      const position = await action.boundingBox()
      expect(position).not.toBeNull()
      await page.mouse.click(position!.x + position!.width / 2, position!.y + position!.height / 2)
    }
    await expect(page.getByLabel('Cliques')).toHaveText('1')
    await expect(page.locator('#loading-action')).toHaveAttribute('aria-busy', 'true')
    for (const variant of ['success', 'warning', 'error', 'info']) {
      const feedback = await styles(page.getByText(`Mensagem ${variant}`, { exact: true }))
      expect(contrast(feedback.color, feedback.background)).toBeGreaterThanOrEqual(4.5)
    }
    const field = page.getByLabel('Campo de teste')
    await expect(field).toHaveAttribute('aria-describedby', 'qa-field-hint qa-field-error')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await page.reload()
    await expect(primary).toBeVisible()
    const focus = []
    for (const id of [...variants.map(v => `variant-${v}`), 'qa-field', 'qa-select', 'qa-radio', 'qa-link', 'dark-action']) {
      await page.keyboard.press('Tab')
      const control = page.locator(`#${id}`)
      await expect(control).toBeFocused()
      const s = await styles(control)
      expect(s.outline).toBe('solid')
      expect(Number.parseFloat(s.outlineWidth)).toBeGreaterThanOrEqual(3)
      expect(Number.parseFloat(s.outlineOffset)).toBeGreaterThanOrEqual(3)
      expect(s.shadow).not.toBe('none')
      expect(s.outlineColor).toBe('rgb(138, 100, 31)')
      focus.push({ id, ...s })
    }
    await page.keyboard.press('Shift+Tab')
    await expect(page.locator('#qa-link')).toBeFocused()
    const separator = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--focus-separator').trim())
    expect(separator.toUpperCase()).toBe('#FFFFFF')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    expect(overflow).toBe(false)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const motion = await page.evaluate(() => ({ scroll: getComputedStyle(document.documentElement).scrollBehavior, duration: getComputedStyle(document.querySelector('#variant-default')!).transitionDuration }))
    expect(motion.scroll).toBe('auto')
    expect(motion.duration.split(',').every(value => Number.parseFloat(value) <= .001)).toBe(true)
    evidence.push({ width, tokens, measured, focus, motion, overflow })
  }
  await testInfo.attach('computed-foundation-styles', { body: JSON.stringify(evidence, null, 2), contentType: 'application/json' })
})
