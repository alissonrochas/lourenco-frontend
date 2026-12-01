import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { adjacentDate, monthPeriod } from '@/lib/adminBooking'
import { todayInSaoPaulo } from '@/lib/booking'
import { formatPhone, initials } from '@/lib/customer'
import { longDate } from '@/lib/dateLabels'
import { booking, deferred, json, list } from '@/test/adminBookingFixtures'
import { CustomersDashboard } from './CustomersDashboard'

const today = todayInSaoPaulo()
const tomorrow = adjacentDate(today, 1)!
const carlos = { id: 5, name: 'Carlos Ferreira', phone: '38999123456' }
const service = {
  id: 1,
  name: 'Corte',
  description: null,
  priceCents: 4000,
  durationMinutes: 30,
  isActive: true,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: null,
}
const slot = (startsAtMinute: number) => ({
  startsAtMinute,
  endsAtMinute: startsAtMinute + 60,
  startsAtLocal: '',
  endsAtLocal: '',
  startsAtUtc: '',
  endsAtUtc: '',
  startOffsetMinutes: -180,
  endOffsetMinutes: -180,
})
type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined
function open(handler?: Handler) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin)
    const custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/customers') return json([carlos])
    if (url.pathname === '/api/admin/services')
      return json({
        data: [service, { ...service, id: 2, name: 'Fora do site', isActive: false }],
      })
    if (url.pathname === '/api/availability') {
      const localDate = url.searchParams.get('date')!
      return json({
        data: {
          localDate,
          weekday: 1,
          timezone: 'America/Sao_Paulo',
          slotDurationMinutes: 30,
          durationMinutes: 60,
          policy: { minDate: today, maxDate: tomorrow, timezone: 'America/Sao_Paulo' },
          slots: localDate === tomorrow ? [slot(540), slot(600)] : [],
        },
      })
    }
    if (url.pathname === '/api/admin/bookings') {
      const done = { ...booking(1), completedAtUtc: 1 }
      return json(list([done, booking(2), booking(3, 'cancelled')], 1, 100))
    }
    throw new Error(`Unexpected endpoint ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  const onDenied = vi.fn()
  const onBusy = vi.fn()
  render(<CustomersDashboard onDenied={onDenied} onBusy={onBusy} />)
  return { mock, onDenied, onBusy }
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const posts = (mock: ReturnType<typeof open>['mock']) =>
  mock.mock.calls
    .filter(([, init]) => init?.method === 'POST')
    .map(([url, init]) => [
      new URL(url, window.location.origin).pathname,
      JSON.parse(String(init!.body)),
    ])
async function openBooking() {
  await screen.findByText('Carlos Ferreira')
  click('Novo agendamento para Carlos Ferreira')
  await screen.findByRole('option', { name: /Corte/ })
  await screen.findByText(/selecione um serviço para ver os horários/)
}
async function chooseAll() {
  fill('Serviço', '1')
  click(longDate(tomorrow))
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token; path=/'
})

it('formats initials and phones', () => {
  expect(['Carlos Ferreira', ' Ana ', 'Érica de Souza Lima'].map(initials)).toEqual([
    'CF',
    'A',
    'ÉL',
  ])
  expect(
    ['38999123456', '(38) 3221-1234', '+55 38 99912-3456', '351912345678'].map(formatPhone),
  ).toEqual(['(38) 9 9912-3456', '(38) 3221-1234', '(38) 9 9912-3456', '351912345678'])
})

it('reads the whole month, including leap years', () => {
  expect(monthPeriod('2028-02-10')).toMatchObject({ from: '2028-02-01', to: '2028-02-29' })
  expect(monthPeriod('2026-12-31')).toMatchObject({ from: '2026-12-01', to: '2026-12-31' })
})

it('shows the real totals, no invented rating, and only the planned data on each card', async () => {
  open()
  await screen.findByText('Carlos Ferreira')
  await screen.findByText('1', { selector: '.home-stat:not(.home-stat-main) strong' })
  expect(
    within(screen.getByRole('list', { name: 'Resumo dos clientes' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['1Clientes cadastrados', '1Atendimentos no mês', '–Avaliação média'])
  const card = within(screen.getByRole('list', { name: 'Clientes' })).getByRole('listitem')
  expect(card.textContent).toBe('CFCarlos Ferreira(38) 9 9912-3456')
  const actions = within(card).getAllByRole<HTMLButtonElement>('button')
  expect(actions.map((action) => [action.ariaLabel, action.disabled])).toEqual([
    ['Novo agendamento para Carlos Ferreira', false],
    ['WhatsApp de Carlos Ferreira (em breve)', true],
  ])
})

it('keeps the list when the monthly total fails', async () => {
  open((url) => (url.pathname === '/api/admin/bookings' ? json({}, 500) : undefined))
  expect(await screen.findByText('Carlos Ferreira')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it.each(['Adicionar cliente', 'Novo cliente'])('registers a customer from "%s"', async (button) => {
  const saving = deferred<Response>()
  const { mock, onBusy } = open((url) =>
    url.pathname === '/api/admin/customers' ? saving.promise : undefined,
  )
  await screen.findByText('Carlos Ferreira')
  click(button)
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Novo cliente' }))
  fill('Nome do cliente', ' Rafael Souza ')
  fill('Telefone com DDD', '123')
  click('Salvar cliente')
  expect(screen.getByRole('alert').textContent).toContain('telefone válido')
  expect(posts(mock)).toEqual([])
  fill('Telefone com DDD', '(38) 9 9876-5432')
  click('Salvar cliente')
  fireEvent.submit(screen.getByRole('form', { name: 'Cadastrar cliente' }))
  await waitFor(() =>
    expect(posts(mock)).toEqual([
      ['/api/admin/customers', { name: 'Rafael Souza', phone: '(38) 9 9876-5432' }],
    ]),
  )
  expect(onBusy).toHaveBeenLastCalledWith(true)
  saving.resolve(json({ data: { id: 6, name: 'Rafael Souza', phone: '38998765432' } }, 201))
  expect(await screen.findByText('Cliente Rafael Souza cadastrado.')).toBeTruthy()
  expect(onBusy).toHaveBeenLastCalledWith(false)
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Clientes' }))
  expect(
    within(screen.getByRole('list', { name: 'Clientes' })).getAllByRole('listitem')[0].textContent,
  ).toBe('RSRafael Souza(38) 9 9876-5432')
})

it('shows who has the phone and lets it be corrected', async () => {
  const message = 'Este telefone já está cadastrado para Carlos Ferreira.'
  open((url) => (url.pathname === '/api/admin/customers' ? json({ message }, 409) : undefined))
  await screen.findByText('Carlos Ferreira')
  click('Novo cliente')
  fill('Nome do cliente', 'Outra pessoa')
  fill('Telefone com DDD', '38999123456')
  click('Salvar cliente')
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar cliente' })
  await waitFor(() => expect(save.disabled).toBe(false))
  expect(screen.getByLabelText<HTMLInputElement>('Nome do cliente').value).toBe('Outra pessoa')
})

it.each([
  ['lost', () => Promise.reject(new TypeError('Offline'))],
  ['failed', () => json({}, 500)],
  ['invalid', () => json({ data: {} }, 201)],
])('does not resend a registration with a %s answer and reloads the list', async (_, answer) => {
  const { mock } = open((url) => (url.pathname === '/api/admin/customers' ? answer() : undefined))
  await screen.findByText('Carlos Ferreira')
  click('Novo cliente')
  fill('Nome do cliente', 'Rafael Souza')
  fill('Telefone com DDD', '38998765432')
  click('Salvar cliente')
  expect((await screen.findByRole('alert')).textContent).toContain('Resultado não confirmado')
  fireEvent.submit(screen.getByRole('form', { name: 'Cadastrar cliente' }))
  expect(posts(mock)).toHaveLength(1)
  const readings = () => mock.mock.calls.filter(([url]) => url.endsWith('/api/customers')).length
  const before = readings()
  await waitFor(() =>
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Voltar para Clientes' }).disabled,
    ).toBe(false),
  )
  click('Voltar para Clientes')
  await screen.findByText('Carlos Ferreira')
  expect(readings()).toBe(before + 1)
})

it('books for the chosen customer with a service, a day and a free time', async () => {
  const { mock } = open((url, init) =>
    url.pathname === '/api/admin/bookings' && init?.method === 'POST'
      ? json({ data: booking(20, 'confirmed', tomorrow, 600) }, 201)
      : undefined,
  )
  await openBooking()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Novo agendamento' }))
  expect(screen.getByRole('group', { name: 'Cliente' }).textContent).toBe(
    'CFCarlos Ferreira(38) 9 9912-3456',
  )
  expect(screen.queryByRole('option', { name: /Fora do site/ })).toBeNull()
  click('Agendar')
  expect(screen.getByRole('alert').textContent).toBe('Selecione um serviço.')
  fill('Serviço', '1')
  click('Agendar')
  expect(screen.getByRole('alert').textContent).toBe('Selecione um horário disponível.')
  expect(posts(mock)).toEqual([])
  for (const outside of [adjacentDate(today, -1)!, adjacentDate(tomorrow, 1)!])
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: longDate(outside) }).disabled,
    ).toBe(true)
  await chooseAll()
  click('Agendar')
  expect(
    await screen.findByText(
      `Agendamento de Carlos Ferreira criado: ${longDate(tomorrow)}, às 10:00.`,
    ),
  ).toBeTruthy()
  expect(posts(mock)).toEqual([
    [
      '/api/admin/bookings',
      { customerId: 5, serviceIds: [1], localDate: tomorrow, startsAtMinute: 600 },
    ],
  ])
})

it('shows only the times of the chosen service, and asks again when it is gone', async () => {
  let gone = false
  const message = 'Um dos serviços escolhidos não está mais disponível. Escolha novamente.'
  const { mock } = open((url) => {
    if (url.pathname === '/api/admin/services')
      return json({ data: [service, { ...service, id: 3, name: 'Barba' }] })
    return gone && url.searchParams.get('serviceIds') === '3'
      ? json({ code: 'BOOKING_SERVICE_UNAVAILABLE', message }, 422)
      : undefined
  })
  await openBooking()
  click(longDate(tomorrow))
  expect(screen.queryByRole('radio')).toBeNull()
  fill('Serviço', '1')
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  expect(mock.mock.calls.at(-1)![0]).toContain(`date=${tomorrow}&serviceIds=1`)
  gone = true
  fill('Serviço', '3')
  expect(screen.queryByRole('radio')).toBeNull()
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  click('Atualizar serviços')
  await screen.findByRole('option', { name: /Barba/ })
  fill('Serviço', '1')
  const time = await screen.findByRole<HTMLInputElement>('radio', { name: '10:00' })
  expect(time.checked).toBe(false)
})

it('reads the free times again when the chosen one was taken', async () => {
  const message = 'Este horário não está mais disponível. Escolha outro.'
  const { mock } = open((url, init) =>
    url.pathname === '/api/admin/bookings' && init?.method === 'POST'
      ? json({ message }, 409)
      : undefined,
  )
  await openBooking()
  await chooseAll()
  const readings = () =>
    mock.mock.calls.filter(([url]) => url.includes('/api/availability')).length
  const before = readings()
  click('Agendar')
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  const time = await screen.findByRole<HTMLInputElement>('radio', { name: '10:00' })
  expect(time.checked).toBe(false)
  expect(readings()).toBe(before + 1)
  expect(screen.getByLabelText<HTMLSelectElement>('Serviço').value).toBe('1')
})

it('does not resend a booking without a confirmed result', async () => {
  const { mock } = open((url, init) =>
    url.pathname === '/api/admin/bookings' && init?.method === 'POST'
      ? Promise.reject(new TypeError('Offline'))
      : undefined,
  )
  await openBooking()
  await chooseAll()
  click('Agendar')
  expect((await screen.findByRole('alert')).textContent).toContain('Confira a Agenda')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Agendar' }).disabled).toBe(true)
  expect(posts(mock)).toHaveLength(1)
})

it('recovers when the services and the times cannot be read', async () => {
  let offline = true
  open((url) =>
    offline && ['/api/admin/services', '/api/availability'].includes(url.pathname)
      ? Promise.reject(new TypeError('Offline'))
      : undefined,
  )
  await screen.findByText('Carlos Ferreira')
  click('Novo agendamento para Carlos Ferreira')
  await screen.findByText('Não foi possível carregar os serviços.')
  await screen.findByText('Não foi possível carregar os horários.')
  offline = false
  click('Atualizar serviços')
  click('Atualizar horários')
  await screen.findByRole('option', { name: /Corte/ })
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  expect(screen.queryByRole('alert')).toBeNull()
})

it.each(['/api/admin/bookings', '/api/admin/customers'])(
  'reports a denied session when writing to %s',
  async (path) => {
    const { onDenied } = open((url, init) =>
      url.pathname === path && init?.method === 'POST' ? json({}, 401) : undefined,
    )
    if (path.endsWith('bookings')) {
      await openBooking()
      await chooseAll()
      click('Agendar')
    } else {
      await screen.findByText('Carlos Ferreira')
      click('Novo cliente')
      fill('Nome do cliente', 'Rafael Souza')
      fill('Telefone com DDD', '38998765432')
      click('Salvar cliente')
    }
    await waitFor(() => expect(onDenied).toHaveBeenCalledOnce())
  },
)
