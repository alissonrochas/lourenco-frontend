import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { admin, json, list } from '@/test/adminBookingFixtures'
import type { AdminService } from '@/lib/adminService'
import type { DayPatch, ScheduleDay } from '@/lib/adminSchedule'

const service: AdminService = {
  id: 1,
  name: 'Corte',
  description: null,
  priceCents: 4590,
  durationMinutes: 45,
  isActive: true,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: null,
}
const closedWeek: ScheduleDay[] = Array.from({ length: 7 }, (_, index) => ({
  weekday: index + 1,
  isConfigured: false,
  isActive: false,
  opensAtMinute: null,
  closesAtMinute: null,
  breaks: [],
  slotBlocks: [],
}))
const openDay = (weekday: number, change: Partial<ScheduleDay> = {}): ScheduleDay => ({
  ...closedWeek[weekday - 1],
  isConfigured: true,
  isActive: true,
  opensAtMinute: 540,
  closesAtMinute: 1080,
  ...change,
})
const withDays = (...days: ScheduleDay[]) =>
  closedWeek.map((day) => days.find((item) => item.weekday === day.weekday) ?? day)

type Override = (path: string, method: string) => Response | Promise<Response> | undefined
type Server = { services?: AdminService[]; days?: ScheduleDay[]; setupCompleted?: boolean }

function mockApi(initial: Server = {}, override?: Override) {
  const server = { services: [service], days: closedWeek, setupCompleted: false, ...initial }
  let revision = 0
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const path = new URL(input, window.location.origin).pathname
    const method = init?.method ?? 'GET'
    const custom = override?.(path, method)
    if (custom) return custom
    if (path === '/api/admin/me')
      return json({ user: { ...admin, setupCompleted: server.setupCompleted } })
    if (path === '/api/admin/setup/complete')
      return json({ user: { ...admin, setupCompleted: true } })
    if (path === '/api/admin/bookings') return json(list([]))
    if (path === '/api/admin/booking-settings') {
      if (method === 'PATCH') {
        revision++
        const { days } = JSON.parse(init!.body as string) as { days: DayPatch[] }
        server.days = server.days.map((day) => {
          const patch = days.find((item) => item.weekday === day.weekday)
          return patch ? { ...patch, isConfigured: patch.opensAtMinute !== null } : day
        })
      }
      return json(
        { data: { timezone: 'America/Sao_Paulo', slotDurationMinutes: 60, days: server.days } },
        200,
        { ETag: `"${String(revision).padStart(64, '0')}"` },
      )
    }
    if (method === 'POST') {
      const created = {
        ...service,
        ...JSON.parse(init!.body as string),
        id: server.services.length + 1,
      }
      server.services = [...server.services, created]
      return json({ data: created }, 201)
    }
    return json({ data: server.services })
  })
  vi.stubGlobal('fetch', mock)
  return { mock, server }
}
const writes = (mock: ReturnType<typeof mockApi>['mock'], path: string) =>
  mock.mock.calls
    .filter(([url, init]) => url.endsWith(path) && (init?.method ?? 'GET') !== 'GET')
    .map(([, init]) => init!)
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const currentStep = () =>
  screen
    .getByRole('navigation', { name: 'Progresso da configuração' })
    .querySelector('[aria-current="step"]')!.textContent

const stepMap = () =>
  [...screen.getByRole('navigation', { name: 'Progresso da configuração' }).querySelectorAll('li')].map(
    (item) => item.dataset.state,
  )

async function openWelcome() {
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  await screen.findByRole('heading', { name: 'Bem-vindo, Barbeiro' })
}
async function openServices() {
  await openWelcome()
  click('Começar')
  await waitFor(() => expect(screen.queryByText('Carregando serviços…')).toBeNull())
}
async function openSchedule() {
  await openServices()
  await waitFor(() => expect(button('Continuar').disabled).toBe(false))
  click('Continuar')
  await screen.findByRole('group', { name: 'Dias da semana' })
}
function fillService(name: string, price: string, duration = '30') {
  fireEvent.change(screen.getByLabelText('Nome do serviço'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Preço (R$)'), { target: { value: price } })
  fireEvent.change(screen.getByLabelText('Duração (min)'), { target: { value: duration } })
}
const submitService = () =>
  fireEvent.submit(screen.getByRole('form', { name: 'Cadastrar serviço' }))
const slider = (label: string) => screen.getByRole<HTMLInputElement>('slider', { name: label })
const time = (label: string) => slider(label).getAttribute('aria-valuetext')
/** Moves a handle to a position; there is one every ten minutes. */
const slide = (label: string, position: number) =>
  fireEvent.change(slider(label), { target: { value: String(position) } })

const selectDays = (name: RegExp) =>
  within(screen.getByRole('group', { name: 'Dias da semana' }))
    .getAllByRole('button', { name })
    .forEach((day) => fireEvent.click(day))
/** Leaves Atendimento and finishes without changing the breaks. */
function finishSetup() {
  click('Continuar')
  click('Concluir configuração')
}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token; path=/'
})
afterEach(() => {
  vi.unstubAllGlobals()
})

it('welcomes with the map below the button, then keeps it on top with the current step', async () => {
  mockApi()
  await openWelcome()
  const follows = (first: HTMLElement, second: HTMLElement) =>
    !!(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)
  const map = () => screen.getByRole('navigation', { name: 'Progresso da configuração' })
  expect(screen.getByText(/vamos configurar seu site em três etapas/)).toBeTruthy()
  expect(follows(button('Começar'), map())).toBe(true)
  expect(within(map()).queryByRole('button')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Sair da gestão' })).toBeNull()
  expect(screen.queryByRole('navigation', { name: 'Seções administrativas' })).toBeNull()
  expect(currentStep()).toContain('Bem-vindo')
  expect(stepMap()).toEqual(['done', 'next', 'todo', 'todo'])

  click('Começar')
  expect(follows(map(), screen.getByRole('heading', { name: 'Serviços' }))).toBe(true)
  expect(stepMap()).toEqual(['done', 'next', 'todo', 'todo'])
  expect(currentStep()).toContain('Serviços')
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Serviços' }))
  await waitFor(() => expect(button('Continuar').disabled).toBe(false))
  click('Continuar')
  expect(stepMap()).toEqual(['done', 'done', 'next', 'todo'])
  expect(currentStep()).toContain('Atendimento')
  click('Voltar para Serviços')
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Serviços' }))
  click('Bem-vindo, etapa concluída, voltar')
  expect(screen.queryByRole('button', { name: /^Voltar/ })).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Bem-vindo, Barbeiro' }))
})

it('skips the setup once it has been completed', async () => {
  mockApi({ setupCompleted: true })
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
  expect(button('Sair da gestão')).toBeTruthy()
})

it('creates services in place and lists each on one row', async () => {
  const { mock } = mockApi()
  await openServices()
  fillService('Barba', '32,99')
  submitService()
  submitService()
  expect(await screen.findByText('Serviço “Barba” adicionado.')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(
    writes(mock, '/api/admin/services').map((init) => JSON.parse(init.body as string)),
  ).toEqual([
    { name: 'Barba', description: null, priceCents: 3299, durationMinutes: 30, isActive: true },
  ])
  const rows = within(screen.getByRole('list', { name: 'Serviços cadastrados' })).getAllByRole(
    'listitem',
  )
  expect(
    rows.map((row) => [...row.children].map((cell) => cell.textContent!.replace(/\s/g, ' '))),
  ).toEqual([
    ['Corte', 'R$ 45,90', '45 min'],
    ['Barba', 'R$ 32,99', '30 min'],
  ])
  const name = screen.getByLabelText<HTMLInputElement>('Nome do serviço')
  expect(name.value).toBe('')
  await waitFor(() => expect(document.activeElement).toBe(name))
})

it.each([
  ['no service', [], /Nenhum serviço ainda/],
  ['only inactive services', [{ ...service, isActive: false }], /Todos os serviços estão inativos/],
])('does not continue with %s', async (_name, services, message) => {
  mockApi({ services })
  await openServices()
  expect(screen.getByText(message)).toBeTruthy()
  expect(button('Continuar').disabled).toBe(true)
})

it('validates services and keeps one still being typed', async () => {
  const { mock } = mockApi()
  await openServices()
  fillService('Barba', '32,999')
  submitService()
  expect(screen.getByRole('alert').textContent).toContain('duas casas')
  click('Continuar')
  expect(screen.getByText(/ainda não foi adicionado/)).toBeTruthy()
  click('Voltar para Bem-vindo')
  click('Começar')
  expect(screen.getByLabelText<HTMLInputElement>('Nome do serviço').value).toBe('Barba')
  expect(writes(mock, '/api/admin/services')).toHaveLength(0)
})

it('blocks service writes until an uncertain save is reconciled', async () => {
  const { mock } = mockApi({}, (path, method) =>
    path === '/api/admin/services' && method === 'POST'
      ? Promise.reject(new TypeError('Network error'))
      : undefined,
  )
  await openServices()
  fillService('Barba', '32')
  submitService()
  await screen.findByText(/O serviço pode ter sido salvo/)
  expect(screen.getByLabelText<HTMLInputElement>('Nome do serviço').value).toBe('Barba')
  submitService()
  expect(button('Continuar').disabled).toBe(true)
  fireEvent.click(await screen.findByRole('button', { name: 'Atualizar lista' }))
  await waitFor(() => expect(button('Continuar').disabled).toBe(false))
  expect(writes(mock, '/api/admin/services')).toHaveLength(1)
})

it('repeats hours and breaks across days, customizes them and saves the week once', async () => {
  const { mock } = mockApi()
  await openSchedule()
  expect(button('Continuar').disabled).toBe(true)
  expect(screen.queryByRole('button', { name: 'Segunda a sexta' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Adicionar intervalo' })).toBeNull()
  selectDays(/^(Segunda|Terça|Quarta|Quinta|Sexta)/)
  expect(button('Segunda-feira: Fechado').getAttribute('aria-pressed')).toBe('true')
  click('Aplicar a 5 dias')
  expect(button('Sexta-feira: 09:00–18:00')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Dias da semana' }))

  // A closed day starts from the hours just used, ready to repeat.
  click('Sábado: Fechado')
  slide('Encerramento', 84)
  click('Aplicar a sábado')
  // An open day starts from its own hours, ready to customize.
  click(/^Quarta-feira/)
  expect(time('Encerramento')).toBe('18:00')
  slide('Abertura', 55)
  click('Aplicar a quarta-feira')
  click(/^Sexta-feira/)
  click('Marcar como fechado')
  expect(button('Sexta-feira: Fechado')).toBeTruthy()

  click('Continuar')
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Intervalos' }))
  expect(stepMap()).toEqual(['done', 'done', 'done', 'next'])
  expect(screen.queryByRole('combobox')).toBeNull()
  expect(button('Sexta-feira: Fechado').disabled).toBe(true)
  selectDays(/^(Segunda|Terça)/)
  click('Adicionar intervalo')
  click('Aplicar a 2 dias')
  expect(button('Terça-feira: 09:00–18:00, intervalo 12:00–13:00')).toBeTruthy()
  // Another day reuses the breaks just applied.
  click(/^Quinta-feira/)
  slide('Início do intervalo 1', 73)
  slide('Fim do intervalo 1', 77)
  click('Aplicar a quinta-feira')
  expect(button('Quinta-feira: 09:00–18:00, intervalo 12:10–12:50')).toBeTruthy()
  expect(writes(mock, '/api/admin/booking-settings')).toHaveLength(0)

  // Going back keeps the unsaved week.
  click('Voltar para Atendimento')
  click('Continuar')
  click('Concluir configuração')
  const title = await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  expect(document.activeElement).toBe(title)
  expect(screen.getByText('Configuração inicial concluída.')).toBeTruthy()
  const [save, ...others] = writes(mock, '/api/admin/booking-settings')
  expect(others).toHaveLength(0)
  expect(new Headers(save.headers).get('If-Match')).toBe(`"${'0'.repeat(64)}"`)
  const { days } = JSON.parse(save.body as string) as { days: DayPatch[] }
  expect(
    days.map((day) => [
      day.weekday,
      day.isActive,
      day.opensAtMinute,
      day.closesAtMinute,
      ...day.breaks.map((pause) => pause.endsAtMinute),
    ]),
  ).toEqual([
    [1, true, 540, 1080, 780],
    [2, true, 540, 1080, 780],
    [3, true, 550, 1080],
    [4, true, 540, 1080, 770],
    [5, false, 540, 1080],
    [6, true, 540, 840],
  ])
})

it('does not leave a step with hours or breaks still to apply', async () => {
  const { mock } = mockApi({
    days: withDays(openDay(1), openDay(3, { closesAtMinute: 1200 })),
  })
  await openSchedule()
  click(/^Terça-feira/)
  click('Continuar')
  expect(screen.getByRole('alert').textContent).toContain('ainda não foi aplicado: terça-feira')
  expect(currentStep()).toContain('Atendimento')
  click('Limpar seleção')
  expect(screen.queryByRole('alert')).toBeNull()
  click('Continuar')

  click(/^Segunda-feira/)
  click('Adicionar intervalo')
  click('Concluir configuração')
  expect(screen.getByRole('alert').textContent).toContain('não foram aplicados: segunda-feira')
  // Wednesday closes later, so the track goes past Monday's closing time.
  slide('Fim do intervalo 1', 114)
  click('Aplicar a segunda-feira')
  expect(screen.getByRole('alert').textContent).toMatch(/dentro do expediente.*segunda-feira/)
  expect(writes(mock, '/api/admin/setup/complete')).toHaveLength(0)
  click('Limpar seleção')
  click('Concluir configuração')
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  expect(writes(mock, '/api/admin/booking-settings')).toHaveLength(0)
})

it('warns when shorter hours remove a break, and drops a day closed after being selected', async () => {
  const pause = { startsAtMinute: 960, endsAtMinute: 1020, isActive: true }
  mockApi({ days: withDays(openDay(1, { breaks: [pause] }), openDay(2)) })
  await openSchedule()
  click('Continuar')
  click(/^Terça-feira/)
  expect(screen.getByRole('heading', { name: 'Intervalos de terça-feira' })).toBeTruthy()
  click('Voltar para Atendimento')
  click(/^Segunda-feira/)
  slide('Encerramento', 96)
  click('Aplicar a segunda-feira')
  expect(screen.getByText(/foram removidos: segunda-feira/)).toBeTruthy()
  expect(button('Segunda-feira: 09:00–16:00')).toBeTruthy()
  click(/^Terça-feira/)
  click('Marcar como fechado')
  click('Continuar')
  expect(screen.getByText('Selecione um ou mais dias de atendimento')).toBeTruthy()
})

it('suggests free breaks, each with its own slider of at least ten minutes', async () => {
  const short = { opensAtMinute: 540, closesAtMinute: 600 }
  mockApi({ days: withDays(openDay(1), openDay(2, short), openDay(3, { opensAtMinute: 720 })) })
  await openSchedule()
  click('Continuar')
  click(/^Segunda-feira/)
  click('Adicionar intervalo')
  click('Adicionar intervalo')
  const range = (index: number) =>
    [time(`Início do intervalo ${index}`), time(`Fim do intervalo ${index}`)].join('–')
  expect([range(1), range(2)]).toEqual(['12:00–13:00', '09:00–10:00'])
  slide('Fim do intervalo 2', 55)
  expect(range(2)).toBe('09:00–09:10')
  expect(button('Fim do intervalo 2 mais cedo').disabled).toBe(true)
  expect(button('Início do intervalo 2 mais tarde').disabled).toBe(true)
  slide('Fim do intervalo 2', 54)
  expect(range(2)).toBe('09:00–09:10')
  // The track covers the week's opening hours, not the whole day.
  expect([slider('Fim do intervalo 2').min, slider('Fim do intervalo 2').max]).toEqual([
    '54',
    '108',
  ])
  click('Aplicar a segunda-feira')
  expect(
    button('Segunda-feira: 09:00–18:00, intervalo 09:00–09:10, intervalo 12:00–13:00'),
  ).toBeTruthy()
  click(/^Segunda-feira/)
  expect([range(1), range(2)]).toEqual(['09:00–09:10', '12:00–13:00'])
  click('Remover intervalo 2')
  expect(range(1)).toBe('09:00–09:10')
  expect(screen.getAllByRole('slider')).toHaveLength(2)
  click('Remover intervalo 1')

  // These two days have no hours in common.
  click('Limpar seleção')
  click(/^Terça-feira/)
  click(/^Quarta-feira/)
  click('Adicionar intervalo')
  expect(screen.getByRole('alert').textContent).toContain('Não há espaço livre')
  expect(screen.queryByRole('slider')).toBeNull()
})

it('moves opening and closing on one slider, at least an hour apart', async () => {
  const { mock } = mockApi({ days: withDays(openDay(1, { closesAtMinute: 1440 })) })
  await openSchedule()
  click(/^Segunda-feira/)
  const handles = within(screen.getByRole('group', { name: 'Horário de atendimento' }))
  expect(handles.getAllByRole('slider')).toEqual([slider('Abertura'), slider('Encerramento')])
  expect([slider('Abertura').min, slider('Encerramento').max]).toEqual(['0', '144'])

  // A stored 24:00 survives changes to the opening time.
  expect(time('Encerramento')).toBe('24:00')
  expect(button('Encerramento mais tarde').disabled).toBe(true)
  slide('Abertura', 0)
  expect([time('Abertura'), time('Encerramento')]).toEqual(['00:00', '24:00'])
  expect(button('Abertura mais cedo').disabled).toBe(true)
  click('Encerramento mais cedo')
  expect(time('Encerramento')).toBe('23:50')
  click('Encerramento mais tarde')
  expect(time('Encerramento')).toBe('23:59')

  // 23:00 would leave only 59 minutes.
  slide('Abertura', 138)
  expect(time('Abertura')).toBe('00:00')
  slide('Abertura', 137)
  expect(time('Abertura')).toBe('22:50')
  expect(button('Abertura mais tarde').disabled).toBe(true)
  slide('Encerramento', 130)
  expect(time('Encerramento')).toBe('23:59')

  slide('Abertura', 1)
  click('Aplicar a segunda-feira')
  expect(button('Segunda-feira: 00:10–23:59')).toBeTruthy()
  finishSetup()
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  const [save] = writes(mock, '/api/admin/booking-settings')
  expect(JSON.parse(save.body as string).days[0]).toMatchObject({
    opensAtMinute: 10,
    closesAtMinute: 1439,
  })
})

it('keeps hourly blocks that still fit the new hours', async () => {
  const slotBlocks = [
    { startsAtMinute: 600, isBlocked: true },
    { startsAtMinute: 1020, isBlocked: true },
  ]
  const { mock } = mockApi({ days: withDays(openDay(1, { slotBlocks })) })
  await openSchedule()
  click(/^Segunda-feira/)
  slide('Encerramento', 96)
  click('Aplicar a segunda-feira')
  finishSetup()
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  const [save] = writes(mock, '/api/admin/booking-settings')
  expect(JSON.parse(save.body as string).days[0].slotBlocks).toEqual([slotBlocks[0]])
})

it('does not save the week again when only the completion has to be retried', async () => {
  let attempts = 0
  const { mock } = mockApi({}, (path) =>
    path === '/api/admin/setup/complete' && ++attempts === 1
      ? Promise.reject(new TypeError('Failed to fetch'))
      : undefined,
  )
  await openSchedule()
  selectDays(/-feira|^Sábado|^Domingo/)
  click('Aplicar a 7 dias')
  finishSetup()
  expect(await screen.findByText(/Não recebemos a confirmação/)).toBeTruthy()
  await waitFor(() => expect(button('Concluir configuração').disabled).toBe(false))
  click('Concluir configuração')
  await screen.findByRole('heading', { name: 'Olá, Gerente.' })
  expect(writes(mock, '/api/admin/booking-settings')).toHaveLength(1)
})

it('keeps edits after a conflict when the server week is unchanged', async () => {
  mockApi({}, (path, method) =>
    path === '/api/admin/booking-settings' && method === 'PATCH'
      ? json({ message: 'A alteração conflita com reservas confirmadas.' }, 409)
      : undefined,
  )
  await openSchedule()
  selectDays(/-feira|^Sábado|^Domingo/)
  click('Aplicar a 7 dias')
  finishSetup()
  expect(await screen.findByText(/conflita com reservas/)).toBeTruthy()
  await waitFor(() => expect(button('Concluir configuração').disabled).toBe(false))
  expect(button('Domingo: 09:00–18:00')).toBeTruthy()
})

it('shows the server week instead of overwriting a change made elsewhere', async () => {
  const { mock, server } = mockApi({}, (path, method) => {
    if (path !== '/api/admin/booking-settings' || method !== 'PATCH') return undefined
    server.days = withDays(openDay(2))
    return json({ message: 'O calendário foi alterado por outra operação.' }, 409)
  })
  await openSchedule()
  selectDays(/-feira|^Sábado|^Domingo/)
  click('Aplicar a 7 dias')
  finishSetup()
  expect(await screen.findByText(/atualizado com os dados do servidor/)).toBeTruthy()
  expect(button('Segunda-feira: Fechado')).toBeTruthy()
  expect(button('Terça-feira: 09:00–18:00')).toBeTruthy()
  expect(writes(mock, '/api/admin/setup/complete')).toHaveLength(0)
})

it('lets the administrator retry when the calendar cannot be loaded', async () => {
  let reads = 0
  mockApi({}, (path) =>
    path === '/api/admin/booking-settings' && ++reads === 1 ? json({}, 503) : undefined,
  )
  await openServices()
  click('Continuar')
  fireEvent.click(await screen.findByRole('button', { name: 'Carregar calendário' }))
  expect(await screen.findByRole('group', { name: 'Dias da semana' })).toBeTruthy()
})

it('returns to login when the session is denied while finishing', async () => {
  mockApi({ days: withDays(openDay(1)) }, (path) =>
    path === '/api/admin/setup/complete' ? json({ message: 'Não autenticado.' }, 401) : undefined,
  )
  await openSchedule()
  finishSetup()
  await screen.findByRole('heading', { name: 'Login do administrador' })
})
