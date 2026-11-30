import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { availability, date, deferred, json, policy, service } from '@/test/bookingFixtures'

function api(handler?: (url: URL) => Response | Promise<Response> | undefined) {
  const mock = vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    const result = handler?.(url)
    if (result) return result
    if (url.pathname === '/api/services') return json({ data: [service, { ...service, id: 8, name: 'Barba', description: null, priceCents: 3000 }] })
    if (url.pathname === '/api/availability') return json({ data: availability(url.searchParams.get('date')!) })
    throw new Error(`Unexpected request ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
function open() { render(<MemoryRouter><App /></MemoryRouter>) }
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
async function dateStep() {
  fireEvent.click(await screen.findByRole('radio', { name: /Corte clássico/ }))
  next()
  await waitFor(() => expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).disabled).toBe(false))
}
async function slots() {
  await dateStep()
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: date } })
  next()
  await screen.findByRole('radio', { name: '09:00' })
}
beforeEach(() => {
  // Keep the API fixture's discovery probe inside its authoritative December 2099 policy.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2099-12-01T12:00:00Z'))
  document.cookie = 'XSRF-TOKEN=synthetic; path=/'
})
afterEach(() => vi.useRealTimers())

it('keeps native single-selection radios, real prices and descriptions without nested actions', async () => {
  api(); open()
  const cut = await screen.findByRole('radio', { name: /Corte clássico/ }) as HTMLInputElement
  const beard = screen.getByRole('radio', { name: /Barba/ }) as HTMLInputElement
  expect(cut.type).toBe('radio')
  expect(cut.name).toBe(beard.name)
  fireEvent.click(cut); expect(cut.checked).toBe(true)
  fireEvent.click(beard); expect(beard.checked).toBe(true); expect(cut.checked).toBe(false)
  const group = screen.getByRole('radiogroup', { name: 'Serviço desejado' })
  expect(within(group).getByText(/45,00/)).toBeTruthy()
  expect(within(group).getByText(/30,00/)).toBeTruthy()
  expect(within(group).getByText(service.description!)).toBeTruthy()
  for (const label of group.querySelectorAll('label')) expect(label.querySelectorAll('button,a,select,textarea')).toHaveLength(0)
})

it('associates the API limits, chosen Brazilian date and timezone with the native date input', async () => {
  api(); open(); await dateStep()
  const input = screen.getByLabelText('Data do atendimento') as HTMLInputElement
  expect(input.type).toBe('date'); expect(input.min).toBe(policy.minDate); expect(input.max).toBe(policy.maxDate)
  expect(screen.getByText('Selecione uma data dentro do período disponível.')).toBeTruthy()
  const descriptions = input.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent).join(' ')
  expect(descriptions).toContain('Agendamentos de 01/12/2099 a 31/12/2099.')
  expect(descriptions).toContain('America/Sao_Paulo')
  fireEvent.change(input, { target: { value: date } })
  expect(input.value).toBe(date)
  expect(screen.getByText('28/12/2099').closest('p')?.textContent).toContain('Data escolhida')
})

it('keeps loading policy disabled and does not invent a period before discovery completes', async () => {
  const pending = deferred<Response>()
  api(url => url.pathname === '/api/availability' ? pending.promise : undefined)
  open()
  fireEvent.click(await screen.findByRole('radio', { name: /Corte clássico/ })); next()
  expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).disabled).toBe(true)
  expect(screen.getByRole('status').textContent).toContain('Consultando os limites')
  expect(screen.queryByText(/Agendamentos de/)).toBeNull()
  await act(async () => pending.resolve(json({ data: availability(policy.minDate) })))
  await waitFor(() => expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).min).toBe(policy.minDate))
})

it('refreshes the displayed limits from the API without replacing the selected local date', async () => {
  let maxDate = policy.maxDate
  api(url => url.pathname === '/api/availability' ? json({ data: { ...availability(url.searchParams.get('date')!), policy: { ...policy, maxDate } } }) : undefined)
  open(); await dateStep()
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: date } })
  maxDate = '2099-12-29'
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar limites de datas' }))
  await screen.findByText('Agendamentos de 01/12/2099 a 29/12/2099.')
  expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).value).toBe(date)
  expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).max).toBe(maxDate)
})

it.each([{ starts: [540] }, { starts: [540, 600] }, { starts: [540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080] }])('renders only API slots and keeps one selection for $starts', async ({ starts }) => {
  api(url => url.pathname === '/api/availability' ? json({ data: availability(url.searchParams.get('date')!, starts) }) : undefined)
  open(); await slots()
  const radios = within(screen.getByRole('radiogroup', { name: 'Horário disponível' })).getAllByRole('radio') as HTMLInputElement[]
  expect(radios).toHaveLength(starts.length)
  fireEvent.click(radios[0]); expect(radios[0].checked).toBe(true)
  fireEvent.click(radios.at(-1)!); expect(radios.filter(r => r.checked)).toHaveLength(1)
  expect(radios.at(-1)!.checked).toBe(true)
})

it('keeps all five progress names visible in the DOM and only completed steps available for return', async () => {
  api(); open(); await slots()
  fireEvent.click(screen.getByRole('radio', { name: '09:00' })); next()
  const progress = screen.getByRole('list', { name: 'Etapas do agendamento' })
  expect(within(progress).getAllByRole('listitem')).toHaveLength(5)
  expect(progress.querySelector('[aria-current="step"]')?.textContent).toContain('Seus dados')
  expect((within(progress).getByRole('button', { name: 'Revisão' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(within(progress).getByRole('button', { name: 'Data, etapa concluída, voltar' }))
  expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).value).toBe(date)
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: '2099-12-29' } }); next()
  await screen.findByText('Horários em 29/12/2099 · São Paulo')
  expect((screen.getByRole('radio', { name: '09:00' }) as HTMLInputElement).checked).toBe(false)
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true)
})

it('preserves the chosen service on return but invalidates the slot after another service is chosen', async () => {
  api(); open(); await slots()
  fireEvent.click(screen.getByRole('radio', { name: '09:00' })); next()
  fireEvent.click(screen.getByRole('button', { name: 'Serviço, etapa concluída, voltar' }))
  expect((screen.getByRole('radio', { name: /Corte clássico/ }) as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: /Barba/ })); next(); next()
  await screen.findByRole('radio', { name: '09:00' })
  expect((screen.getByRole('radio', { name: '09:00' }) as HTMLInputElement).checked).toBe(false)
})

it('keeps an empty slot response readable without making up disabled time options', async () => {
  let empty = false
  api(url => url.pathname === '/api/availability' ? json({ data: availability(url.searchParams.get('date')!, empty ? [] : [540]) }) : undefined)
  open(); await dateStep(); empty = true
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: date } }); next()
  await screen.findByText('Não há horários disponíveis nesta data. Escolha outro dia.')
  expect(within(screen.getByRole('radiogroup', { name: 'Horário disponível' })).queryAllByRole('radio')).toHaveLength(0)
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true)
})

it.each([429, 503])('keeps slot HTTP %s failures visible and the existing retry policy', async status => {
  let fail = false
  api(url => url.pathname === '/api/availability' ? fail ? json({ message: 'Falha temporária sintética' }, status, status === 429 ? { 'Retry-After': '60' } : {}) : json({ data: availability(url.searchParams.get('date')!) }) : undefined)
  open(); await dateStep(); fail = true
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: date } }); next()
  await screen.findByRole('alert')
  if (status === 429) expect((screen.getByRole('button', { name: /Aguarde.*atualizar horários/ }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true)
})
