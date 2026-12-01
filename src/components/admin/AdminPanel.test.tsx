import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { adjacentDate, type AdminBooking } from '@/lib/adminBooking'
import { formatDate } from '@/lib/booking'
import { longDate } from '@/lib/dateLabels'
import { admin, booking, day, json, list } from '@/test/adminBookingFixtures'

const yesterday = adjacentDate(day, -1)!
const completed = (id: number, localDate: string, minute: number): AdminBooking => ({
  ...booking(id, 'confirmed', localDate, minute),
  completedAtUtc: Date.parse(`${localDate}T12:00:00-03:00`),
})

type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined
function mockApi(bookings: AdminBooking[], handler?: Handler) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin)
    const custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/admin/me') return json({ user: admin })
    if (url.pathname === '/api/admin/bookings') {
      const [from, to, perPage] = ['from', 'to', 'perPage'].map((key) => url.searchParams.get(key)!)
      const found = bookings.filter((item) => item.localDate >= from && item.localDate <= to)
      return json(list(found, 1, Number(perPage)))
    }
    const [, id, action] = /bookings\/(\d+)\/(\w+)$/.exec(url.pathname) ?? []
    const current = bookings.find((item) => item.id === Number(id))
    if (current && action === 'complete')
      return json({ data: { ...current, completedAtUtc: Date.now() } })
    if (current && action === 'reopen') return json({ data: { ...current, completedAtUtc: null } })
    throw new Error(`Unexpected endpoint ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
async function open() {
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const stats = () =>
  within(screen.getByRole('list', { name: 'Resumo do dia' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
const rows = () =>
  within(screen.getByRole('list', { name: 'Reservas do dia' })).getAllByRole('listitem')
const revenue = () =>
  screen.getByRole('region', { name: 'Receita' }).textContent!.replace(/\s/g, ' ')
const writes = (mock: ReturnType<typeof mockApi>) =>
  mock.mock.calls
    .filter(([, init]) => init?.method === 'POST')
    .map(([url]) => url.split('/').slice(-2).join(' '))
/** Drags a row from its customer name, as a finger or a mouse would. */
function drag(name: string, x: number, y = 0, release = true) {
  const target = screen.getByText(name)
  const at = (clientX: number, clientY: number) => ({
    clientX,
    clientY,
    isPrimary: true,
    button: 0,
    buttons: 1,
    bubbles: true,
  })
  fireEvent.pointerDown(target, at(200, 200))
  fireEvent.pointerMove(target, at(200 + x / 2, 200 + y / 2))
  // Touch hands its implicit capture over from the text to the row.
  fireEvent.lostPointerCapture(target, { bubbles: true })
  fireEvent.pointerMove(target, at(200 + x, 200 + y))
  if (release) fireEvent.pointerUp(target, at(200 + x, 200 + y))
}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=test; path=/'
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T12:00:00-03:00`))
})

it('summarizes the day from real records and compares revenue with the day before', async () => {
  const mock = mockApi([
    completed(1, yesterday, 540),
    completed(2, yesterday, 600),
    completed(11, day, 540),
    completed(12, day, 600),
    completed(13, day, 660),
    booking(14, 'confirmed', day, 780),
    booking(15, 'confirmed', day, 840),
    booking(16, 'cancelled', day, 900),
  ])
  await open()
  await screen.findByText('Cliente privado 11')
  expect(stats()).toEqual(['Agendamentos5 hoje', 'Concluídos3', 'Pendentes2'])
  expect(revenue()).toBe('Receita do diaR$ 135,00+50%em relação a ontem')
  expect(rows()).toHaveLength(4)
  click('Pendentes (2)')
  expect(rows().map((row) => row.textContent)).toEqual([
    expect.stringContaining('13:00Cliente privado 14'),
    expect.stringContaining('14:00Cliente privado 15'),
  ])
  click('Cancelados (1)')
  expect(screen.getByText('Cliente privado 16')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Todos (6)' }).getAttribute('aria-pressed')).toBe(
    'false',
  )
  const query = new URL(
    mock.mock.calls.find(([url]) => url.includes('/api/admin/bookings?'))![0],
    location.origin,
  ).searchParams
  expect(Object.fromEntries(query)).toEqual({ from: yesterday, to: day, page: '1', perPage: '100' })
  expect(screen.queryByText('Ações rápidas')).toBeNull()
})

it('completes by dragging right, updates the totals without reloading, and can be undone', async () => {
  const mock = mockApi([booking(11, 'confirmed', day, 660)])
  await open()
  await screen.findByText('Cliente privado 11')
  expect(revenue()).toContain('Sem receita ontem')
  drag('Cliente privado 11', 60)
  drag('Cliente privado 11', 20, 200)
  expect(writes(mock)).toEqual([])
  drag('Cliente privado 11', 120, 0, false)
  expect(rows()[0].textContent).toContain('Concluir')
  fireEvent.pointerCancel(screen.getByText('Cliente privado 11'))
  expect(rows()[0].textContent).not.toContain('Concluir')
  expect(writes(mock)).toEqual([])

  drag('Cliente privado 11', 120)
  await screen.findByText('Atendimento de Cliente privado 11 concluído.')
  expect(stats()).toEqual(['Agendamentos1 hoje', 'Concluídos1', 'Pendentes0'])
  expect(revenue()).toContain('R$ 45,00')
  drag('Cliente privado 11', 120)
  drag('Cliente privado 11', -120)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(writes(mock)).toEqual(['11 complete'])

  click('Desfazer')
  await screen.findByText('Atendimento de Cliente privado 11 voltou para pendente.')
  expect(stats()).toEqual(['Agendamentos1 hoje', 'Concluídos0', 'Pendentes1'])
  expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
  expect(writes(mock)).toEqual(['11 complete', '11 reopen'])
  expect(mock.mock.calls.filter(([url]) => url.includes('/bookings?'))).toHaveLength(1)
  click('Fechar aviso')
  expect(screen.queryByText(/voltou para pendente/)).toBeNull()
})

it('completes before the start', async () => {
  const mock = mockApi([booking(11, 'confirmed', day, 900)])
  await open()
  await screen.findByText('Cliente privado 11')
  drag('Cliente privado 11', 120)
  await screen.findByText('Atendimento de Cliente privado 11 concluído.')
  expect(stats()).toEqual(['Agendamentos1 hoje', 'Concluídos1', 'Pendentes0'])
  expect(revenue()).toContain('R$ 45,00')
  expect(writes(mock)).toEqual(['11 complete'])
})

it('dragging left asks for the cancellation reason', async () => {
  const mock = mockApi([booking(11, 'confirmed', day, 900)])
  await open()
  await screen.findByText('Cliente privado 11')
  drag('Cliente privado 11', -120)
  expect(screen.getByRole('dialog', { name: 'Cancelar reserva #11?' })).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Motivo do cancelamento'))
  click('Manter reserva')
  expect(writes(mock)).toEqual([])
})

it('requires a refresh when the result of a completion is unknown', async () => {
  const mock = mockApi([booking(11, 'confirmed', day, 660)], (url) =>
    url.pathname.endsWith('/complete') ? Promise.reject(new TypeError('Offline')) : undefined,
  )
  await open()
  await screen.findByText('Cliente privado 11')
  drag('Cliente privado 11', 120)
  expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível confirmar')
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
  expect(stats()[1]).toBe('Concluídos–')
  click('Atualizar lista')
  await screen.findByText('Cliente privado 11')
  expect(writes(mock)).toEqual(['11 complete'])
})

it('shows another day, and opens the full agenda on it', async () => {
  mockApi([completed(1, yesterday, 540), booking(11)])
  await open()
  await screen.findByText('Cliente privado 11')
  const picker = screen.getByLabelText('Dia exibido')
  fireEvent.change(picker, { target: { value: '0202-12-01' } })
  expect((picker as HTMLInputElement).value).toBe(day)
  fireEvent.change(picker, { target: { value: yesterday } })
  await screen.findByText('Cliente privado 1')
  expect(
    screen.getByRole('heading', { name: `Agenda de ${formatDate(yesterday).slice(0, 5)}` }),
  ).toBeTruthy()
  expect(stats()[0]).toBe('Agendamentos1 no dia')
  expect(revenue()).toContain('Sem receita no dia anterior')
  click('Ver agenda completa')
  await screen.findByRole('heading', { name: longDate(yesterday) })
  expect((screen.getByLabelText('Escolher data') as HTMLInputElement).value).toBe(yesterday)
  expect(document.activeElement?.className).toBe('admin-section')
  expect(screen.getByRole('button', { name: 'Agenda' }).getAttribute('aria-current')).toBe('page')

  click(longDate(day))
  await screen.findByText('Cliente privado 11')
  click('Início')
  await screen.findByRole('heading', { name: 'Agenda de Hoje' })
})

it('explains a failed reading, retries on request, and returns to login when denied', async () => {
  let status = 503
  mockApi([booking()], (url) =>
    url.pathname === '/api/admin/bookings' && status !== 200
      ? json({ message: 'Agenda indisponível.' }, status)
      : undefined,
  )
  await open()
  expect((await screen.findByRole('alert')).textContent).toBe('Agenda indisponível.')
  status = 200
  click('Atualizar lista')
  await screen.findByText('Cliente privado 11')
  status = 401
  click('Agenda')
  await screen.findByRole('heading', { name: 'Login do administrador' })
})

it('lists customers and finds them by name without accents or by phone', async () => {
  const customers = [
    { id: 1, name: 'José Conceição', phone: '71988887777', phoneNormalized: '71988887777' },
    { id: 2, name: 'Ana Prado', phone: '(71) 99999-0010', phoneNormalized: '71999990010' },
  ]
  mockApi([], (url) => (url.pathname === '/api/customers' ? json(customers) : undefined))
  await open()
  click('Clientes')
  const names = () =>
    within(screen.getByRole('list', { name: 'Clientes' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent)
  await screen.findByText('Ana Prado')
  expect(names()).toEqual(['JCJosé Conceição(71) 9 8888-7777', 'APAna Prado(71) 9 9999-0010'])
  const search = screen.getByLabelText('Buscar cliente por nome ou telefone')
  fireEvent.change(search, { target: { value: 'conceicao' } })
  expect(names()).toEqual(['JCJosé Conceição(71) 9 8888-7777'])
  fireEvent.change(search, { target: { value: '99999' } })
  expect(names()).toEqual(['APAna Prado(71) 9 9999-0010'])
  fireEvent.change(search, { target: { value: 'ninguém' } })
  expect(screen.getByText('Nenhum cliente encontrado.')).toBeTruthy()
})

it.each([
  ['invalid', () => json({ data: [] })],
  ['offline', () => Promise.reject(new TypeError('Offline'))],
])('recovers from an %s customer reading', async (_name, failure) => {
  let failed = false
  mockApi([], (url) => {
    if (url.pathname !== '/api/customers') return
    if (failed) return json([])
    failed = true
    return failure()
  })
  await open()
  click('Clientes')
  expect((await screen.findByRole('alert')).textContent).toMatch(/clientes/)
  click('Atualizar clientes')
  await screen.findByText(/Nenhum cliente ainda/)
})

it('returns to login when reading customers is denied', async () => {
  mockApi([], (url) => (url.pathname === '/api/customers' ? json({}, 401) : undefined))
  await open()
  click('Clientes')
  await screen.findByRole('heading', { name: 'Login do administrador' })
})

it('says that notifications are being developed, in every section', async () => {
  mockApi([], (url) => (url.pathname === '/api/customers' ? json([]) : undefined))
  await open()
  for (const section of ['Início', 'Clientes', 'Config.']) {
    click(section)
    click('Notificações')
    const dialog = screen.getByRole('dialog', { name: 'Em desenvolvimento' })
    const plans = within(dialog).getAllByRole('listitem')
    expect(plans.map((plan) => plan.textContent)).toEqual([
      expect.stringContaining('PWA'),
      expect.stringContaining('novos atendimentos'),
      expect.stringContaining('próximas 2 horas'),
    ])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Entendi' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Notificações' }))
  }
})

it('keeps signing out in the profile menu, which closes with Escape or a press outside', async () => {
  mockApi([])
  await open()
  const summary = screen.getByLabelText('Perfil')
  const menu = summary.closest('details')!
  menu.open = true
  expect(within(menu).getByText('admin@example.test')).toBeTruthy()
  expect(within(menu).getByText('Sair da gestão')).toBeTruthy()
  fireEvent.keyDown(summary, { key: 'Escape' })
  expect(menu.open).toBe(false)
  menu.open = true
  fireEvent.pointerDown(menu.querySelector('p')!)
  expect(menu.open).toBe(true)
  fireEvent.pointerDown(document.body)
  await waitFor(() => expect(menu.open).toBe(false))
})
