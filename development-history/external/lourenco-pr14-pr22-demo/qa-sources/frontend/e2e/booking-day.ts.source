import type { Page } from '@playwright/test'
import { longDate } from '../src/lib/dateLabels.ts'

/** Chooses a day in the public carousel, going to its month first when needed. */
export async function pickDay(page: Page, date: string) {
  const day = page.getByRole('button', { name: longDate(date), exact: true })
  const month = page.getByLabel('Mês do atendimento')
  await month.waitFor()
  // Days of nearby months can already be in the carousel.
  if ((await day.count()) === 0) await month.selectOption(date.slice(0, 7))
  await day.click()
}
