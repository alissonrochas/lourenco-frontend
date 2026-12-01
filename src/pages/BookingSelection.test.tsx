import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { longDate } from '@/lib/dateLabels'
import { availability, confirmation, date, deferred, json, policy, service } from '@/test/bookingFixtures'

function api(handler?: (url: URL) => Response | Promise<Response> | undefined) {
  const mock = vi.fn(async (input: string) => {
    const url = new URL(input, location.origin)
    const result = handler?.(url)
    if (result) return result
    if (url.pathname === '/api/services') return json({ data: [service, { ...service, id: 8, name: 'Barba', description: null, priceCents: 3000 }] })
    if (url.pathname === '/api/customers/lookup') return json({ data: { name: null } })
    if (url.pathname === '/api/availability') return json({ data: availability(url.searchParams.get('date')!) })
    throw new Error(`Unexpected request ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
function open() { render(<MemoryRouter><App /></MemoryRouter>) }
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
async function dateStep() {
  fireEvent.click(await screen.findByRole('checkbox', { name: /Corte clássico/ }))
  next()
  await screen.findByLabelText('Mês do atendimento')
}
async function slots() {
  await dateStep()
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  await screen.findByRole('radio', { name: '09:00' })
}
beforeEach(() => {
  // Keep the API fixture's discovery probe inside its authoritative December 2099 policy.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2099-12-01T12:00:00Z'))
  document.cookie = 'XSRF-TOKEN=synthetic; path=/'
})
afterEach(() => vi.useRealTimers())

it('selects several services with real prices and descriptions, without nested actions', async () => {
  api(); open()
  const cut = await screen.findByRole('checkbox', { name: /Corte clássico/ }) as HTMLInputElement
  const beard = screen.getByRole('checkbox', { name: /Barba/ }) as HTMLInputElement
  const button = screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement
  fireEvent.click(beard); fireEvent.click(cut)
  expect(cut.checked).toBe(true); expect(beard.checked).toBe(true)
  fireEvent.click(beard); expect(beard.checked).toBe(false); expect(cut.checked).toBe(true); expect(button.disabled).toBe(false)
  fireEvent.click(cut); expect(button.disabled).toBe(true)
  const group = screen.getByRole('group', { name: 'Serviços desejados' })
  expect(within(group).getByText(/45,00/)).toBeTruthy()
  expect(within(group).getByText(/30,00/)).toBeTruthy()
  expect(within(group).getByText(service.description!)).toBeTruthy()
  expect(within(group).getAllByText(`${service.durationMinutes} min`).length).toBeGreaterThan(0)
  for (const label of group.querySelectorAll('label')) expect(label.querySelectorAll('button,a,select,textarea')).toHaveLength(0)
})

it('books every chosen service together, with the total price and the reserved time', async () => {
  const mock = api(url => {
    if (url.pathname === '/api/availability') return json({ data: availability(url.searchParams.get('date')!, [540, 570], url.searchParams.has('serviceIds') ? 90 : 30) })
    if (url.pathname === '/api/bookings') return json({ data: { ...confirmation, serviceName: 'Corte clássico + Barba', priceCents: 7500, startsAtMinute: 570, durationMinutes: 90, startsAtLocal: `${date}T09:30:00.000-03:00`, endsAtLocal: `${date}T11:00:00.000-03:00` } }, 201)
  })
  open()
  // The order of the list is kept, whatever the order of the clicks.
  fireEvent.click(await screen.findByRole('checkbox', { name: /Barba/ }))
  await slots()
  fireEvent.click(screen.getByRole('radio', { name: '09:30' })); next()
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Cliente Exemplo' } })
  fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '38999999999' } })
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
  for (const text of ['Serviços', 'Corte clássico + Barba', /75,00/, '09:30', '90 minutos']) expect(screen.getByText(text)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  await screen.findByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })
  for (const text of ['Corte clássico + Barba', '09:30']) expect(screen.getByText(text)).toBeTruthy()
  const calls = mock.mock.calls as unknown as [string, RequestInit?][]
  expect(calls.filter(([url]) => url.includes(`date=${date}`)).every(([url]) => url.endsWith('&serviceIds=7,8'))).toBe(true)
  expect(JSON.parse(String(calls.find(([url]) => url.endsWith('/api/bookings'))![1]!.body))).toMatchObject({ serviceIds: [7, 8], startsAtMinute: 570 })
})

it('limits the booking to ten services', async () => {
  api(url => url.pathname === '/api/services' ? json({ data: Array.from({ length: 11 }, (_, index) => ({ ...service, id: index + 1 })) }) : undefined)
  open()
  const cards = await screen.findAllByRole('checkbox') as HTMLInputElement[]
  cards.slice(0, 10).forEach(card => fireEvent.click(card))
  expect(cards[10].disabled).toBe(true)
  expect(screen.getByText('Você já escolheu o máximo de 10 serviços.')).toBeTruthy()
  fireEvent.click(cards[0])
  expect(cards[10].disabled).toBe(false)
})

it('drops only the services that left the list when one is refused', async () => {
  let gone = false
  const message = 'Um dos serviços escolhidos não está mais disponível. Escolha novamente.'
  api(url => {
    if (!gone) return
    if (url.pathname === '/api/services') return json({ data: [service] })
    if (url.searchParams.get('serviceIds')?.includes('8')) return json({ code: 'BOOKING_SERVICE_UNAVAILABLE', message }, 422)
  })
  open()
  fireEvent.click(await screen.findByRole('checkbox', { name: /Barba/ }))
  await dateStep()
  await screen.findByRole('radio', { name: '09:00' })
  gone = true
  fireEvent.click(screen.getByRole('button', { name: longDate(policy.minDate) }))
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar serviços' }))
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: /Barba/ })).toBeNull())
  expect((screen.getByRole('checkbox', { name: /Corte clássico/ }) as HTMLInputElement).checked).toBe(true)
  next()
  await screen.findByRole('radio', { name: '09:00' })
})

it('opens on the first available day, within the limits of the API', async () => {
  api(); open(); await dateStep()
  const month = screen.getByLabelText('Mês do atendimento') as HTMLSelectElement
  expect([...month.options].map(option => option.text)).toEqual(['Dezembro'])
  expect(screen.getByRole('button', { name: longDate(policy.minDate) }).getAttribute('aria-pressed')).toBe('true')
  expect((screen.getByRole('button', { name: longDate('2099-11-30') }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: longDate('2100-01-01') }) as HTMLButtonElement).disabled).toBe(true)
})

it('lists only the accepted months and opens the first accepted day of the chosen one', async () => {
  const limits = { ...policy, minDate: '2099-12-20', maxDate: '2100-02-03' }
  const mock = api(url => {
    if (url.pathname !== '/api/availability') return
    const day = url.searchParams.get('date')!
    return day < limits.minDate
      ? json({ code: 'BOOKING_DATE_OUT_OF_RANGE', message: 'Escolha outra data.', policy: limits }, 422)
      : json({ data: { ...availability(day), policy: limits } })
  })
  open(); await dateStep()
  const month = screen.getByLabelText('Mês do atendimento') as HTMLSelectElement
  expect([...month.options].map(option => option.text)).toEqual(['Dezembro', 'Janeiro', 'Fevereiro'])
  for (const [value, first] of [['2100-02', '2100-02-01'], ['2099-12', '2099-12-20']]) {
    fireEvent.change(month, { target: { value } })
    await screen.findByRole('radio', { name: '09:00' })
    expect(month.value).toBe(value)
    expect(screen.getByRole('button', { name: longDate(first) }).getAttribute('aria-pressed')).toBe('true')
    expect(mock.mock.calls.at(-1)![0]).toContain(`date=${first}&serviceIds=7`)
  }
})

it('loads the times of a day chosen in the carousel on the same screen and clears the chosen one', async () => {
  api(url => url.searchParams.get('date') === date ? json({ data: availability(date, [630]) }) : undefined)
  open(); await dateStep()
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
  const time = await screen.findByRole('radio', { name: '10:30' }) as HTMLInputElement
  expect(time.checked).toBe(false)
  expect(screen.queryByRole('radio', { name: '09:00' })).toBeNull()
  expect(screen.getByRole('button', { name: longDate(date) }).getAttribute('aria-pressed')).toBe('true')
})

it('does not invent a period before discovery completes', async () => {
  const pending = deferred<Response>()
  api(url => url.pathname === '/api/availability' && !url.searchParams.has('serviceIds') ? pending.promise : undefined)
  open()
  fireEvent.click(await screen.findByRole('checkbox', { name: /Corte clássico/ })); next()
  expect(screen.queryByLabelText('Mês do atendimento')).toBeNull()
  expect(screen.getByRole('status').textContent).toContain('Consultando horários')
  expect(screen.queryByRole('group', { name: 'Escolher dia' })).toBeNull()
  await act(async () => pending.resolve(json({ data: availability(policy.minDate) })))
  expect((await screen.findByRole('button', { name: longDate(policy.minDate) })).getAttribute('aria-pressed')).toBe('true')
})

it('refreshes the limits when the same day is chosen again, without replacing the selected local date', async () => {
  let maxDate = policy.maxDate
  api(url => url.pathname === '/api/availability' ? json({ data: { ...availability(url.searchParams.get('date')!), policy: { ...policy, maxDate } } }) : undefined)
  open(); await slots()
  maxDate = '2099-12-29'
  expect(screen.queryByRole('button', { name: 'Atualizar horários' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  await waitFor(() => expect((screen.getByRole('button', { name: longDate('2099-12-30') }) as HTMLButtonElement).disabled).toBe(true))
  expect(screen.getByRole('button', { name: longDate(date) }).getAttribute('aria-pressed')).toBe('true')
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

it('groups the stages in three steps, with only completed steps available for return', async () => {
  api(); open(); await slots()
  fireEvent.click(screen.getByRole('radio', { name: '09:00' })); next()
  const progress = screen.getByRole('list', { name: 'Etapas do agendamento' })
  expect(within(progress).getAllByRole('listitem')).toHaveLength(3)
  expect(progress.querySelector('[aria-current="step"]')?.textContent).toContain('Agendamento')
  expect(screen.getByRole('group', { name: 'Seus dados' })).toBeTruthy()
  expect((within(progress).getByRole('button', { name: 'Agendamento' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(within(progress).getByRole('button', { name: 'Data, etapa concluída, voltar' }))
  expect(screen.getByRole('button', { name: longDate(date) }).getAttribute('aria-pressed')).toBe('true')
  expect((screen.getByRole('radio', { name: '09:00' }) as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: longDate('2099-12-29') }))
  expect((await screen.findByRole('radio', { name: '09:00' }) as HTMLInputElement).checked).toBe(false)
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
})

it('preserves the chosen services on return but invalidates the slot', async () => {
  api(); open(); await slots()
  fireEvent.click(screen.getByRole('radio', { name: '09:00' })); next()
  fireEvent.click(screen.getByRole('button', { name: 'Serviço, etapa concluída, voltar' }))
  expect((screen.getByRole('checkbox', { name: /Corte clássico/ }) as HTMLInputElement).checked).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: /Barba/ })); next()
  await screen.findByRole('radio', { name: '09:00' })
  expect((screen.getByRole('radio', { name: '09:00' }) as HTMLInputElement).checked).toBe(false)
})

it('keeps an empty slot response readable without making up disabled time options', async () => {
  let empty = false
  api(url => url.pathname === '/api/availability' ? json({ data: availability(url.searchParams.get('date')!, empty ? [] : [540]) }) : undefined)
  open(); await dateStep(); empty = true
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  await screen.findByText('Não há horários em que o atendimento caiba nesta data. Escolha outro dia.')
  expect(within(screen.getByRole('radiogroup', { name: 'Horário disponível' })).queryAllByRole('radio')).toHaveLength(0)
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
})

it.each([429, 503])('keeps slot HTTP %s failures visible and the existing retry policy', async status => {
  let fail = false
  api(url => url.pathname === '/api/availability' ? fail ? json({ message: 'Falha temporária sintética' }, status, status === 429 ? { 'Retry-After': '60' } : {}) : json({ data: availability(url.searchParams.get('date')!) }) : undefined)
  open(); await dateStep(); fail = true
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  await screen.findByRole('alert')
  if (status === 429) expect((screen.getByRole('button', { name: /Aguarde.*atualizar horários/ }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
})
