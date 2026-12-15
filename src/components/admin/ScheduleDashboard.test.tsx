import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { ScheduleDashboard } from './ScheduleDashboard'
import { admin, deferred, json, list } from '@/test/adminBookingFixtures'
import { todayInSaoPaulo } from '@/lib/booking'
const tag = '"' + 'a'.repeat(64) + '"'
const weekly = {
  timezone: 'America/Sao_Paulo',
  slotDurationMinutes: 60,
  days: Array.from({ length: 7 }, (_, i) => ({
    weekday: i + 1,
    isConfigured: true,
    isActive: true,
    opensAtMinute: 540,
    closesAtMinute: 1080,
    breaks: [],
    slotBlocks: [],
  })),
}
const dates = { dateBlocks: [], slotBlocks: [] }
const response = (data: unknown) => json({ data }, 200, { ETag: tag })
type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined
function mockApi(handler?: Handler) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, location.origin),
      custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/admin/me' || url.pathname === '/api/admin/login')
      return json({ user: admin })
    if (url.pathname === '/api/admin/bookings') return json(list([]))
    if (url.pathname === '/api/admin/logout') return json({ ok: true })
    if (url.pathname === '/api/csrf') {
      document.cookie = 'XSRF-TOKEN=fresh; path=/'
      return json({ ok: true })
    }
    return response(url.pathname === '/api/admin/booking-settings' ? weekly : dates)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
// Isolated controller/form tests; production navigation is covered below and in E2E.
async function open() {
  const onDenied = vi.fn()
  const { unmount } = render(<ScheduleDashboard onDenied={onDenied} onBusy={vi.fn()} />)
  await screen.findByLabelText('Dia da semana')
  return { onDenied, unmount }
}
function review() {
  fireEvent.submit(screen.getByRole('form', { name: 'Configurar dia semanal' }))
}
function confirm() {
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar calendário' }))
}
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token; path=/'
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('loads server configuration without inventing hours and shows date records', async () => {
  mockApi()
  await open()
  expect((screen.getByLabelText('Abertura') as HTMLSelectElement).value).toBe('540')
  expect(screen.getByText('Nenhum bloqueio excepcional registrado nesta data.')).toBeTruthy()
})
it('does not fetch calendar before session confirmation or when denied', async () => {
  const session = deferred<Response>(),
    mock = mockApi((u) => (u.pathname === '/api/admin/me' ? session.promise : undefined))
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  expect(screen.queryByRole('button', { name: 'Config.' })).toBeNull()
  await act(async () => session.resolve(json({}, 401)))
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(mock.mock.calls.every(([u]) => !u.includes('booking-settings'))).toBe(true)
})
it('validates empty/opening and overlapping pauses without writes', async () => {
  const mock = mockApi()
  await open()
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '1080' } })
  review()
  expect(screen.getByRole('alert').textContent).toContain('anterior')
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'PATCH')).toHaveLength(0)
})
it('confirms once with cookies, XSRF and If-Match, then reloads from server', async () => {
  const pending = deferred<Response>(),
    mock = mockApi((_u, i) => (i?.method === 'PATCH' ? pending.promise : undefined))
  await open()
  review()
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'PATCH')).toHaveLength(0)
  const button = screen.getByRole('button', { name: 'Confirmar calendário' })
  fireEvent.click(button)
  fireEvent.click(button)
  await waitFor(() =>
    expect(mock.mock.calls.filter(([, i]) => i?.method === 'PATCH')).toHaveLength(1),
  )
  const init = mock.mock.calls.find(([, i]) => i?.method === 'PATCH')![1]!
  expect(init.credentials).toBe('include')
  expect(new Headers(init.headers).get('If-Match')).toBe(tag)
  expect(new Headers(init.headers).get('X-XSRF-TOKEN')).toBe('token')
  expect(JSON.parse(init.body as string)).toEqual({
    days: [
      {
        weekday: 1,
        isActive: true,
        opensAtMinute: 540,
        closesAtMinute: 1080,
        breaks: [],
        slotBlocks: [],
      },
    ],
  })
  await act(async () => pending.resolve(response(weekly)))
  await screen.findByText(/Calendário salvo/)
})
it('POSTs selected date hours with a private reason, never IDs or timestamps', async () => {
  const mock = mockApi()
  await open()
  fireEvent.change(screen.getByLabelText('Abrangência'), { target: { value: 'slots' } })
  fireEvent.click(screen.getByLabelText('Horário excepcional 11:00'))
  fireEvent.change(screen.getByLabelText('Motivo administrativo (opcional)'), {
    target: { value: ' Folga ' },
  })
  fireEvent.submit(screen.getByRole('form', { name: 'Configurar bloqueios por data' }))
  confirm()
  await waitFor(() => expect(mock.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(true))
  expect(
    JSON.parse(mock.mock.calls.find(([, i]) => i?.method === 'POST')![1]!.body as string),
  ).toEqual({
    localDate: todayInSaoPaulo(),
    slotBlocks: [{ startsAtMinute: 660, isBlocked: true, reason: 'Folga' }],
  })
})
it.each([401, 403])('clears private state on authorization failure %s', async (status) => {
  let denied = false
  mockApi((u) =>
    denied && u.pathname === '/api/admin/booking-settings'
      ? json({ message: 'Negado' }, status)
      : undefined,
  )
  const { onDenied } = await open()
  denied = true
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await waitFor(() => expect(onDenied).toHaveBeenCalledOnce())
  expect(screen.queryByLabelText('Abertura')).toBeNull()
})
it('keeps CSRF failure distinct from authorization and never auto-retries', async () => {
  const mock = mockApi((_u, i) =>
    i?.method === 'PATCH' ? json({ code: 'E_BAD_CSRF_TOKEN' }, 403) : undefined,
  )
  const { onDenied } = await open()
  review()
  confirm()
  expect((await screen.findByRole('alert')).textContent).toContain('CSRF')
  expect(onDenied).not.toHaveBeenCalled()
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'PATCH')).toHaveLength(1)
})
it.each([404, 409, 503])('requires successful reload after %s', async (status) => {
  mockApi((_u, i) =>
    i?.method === 'PATCH' ? json({ message: 'Conflito ou indisponibilidade' }, status) : undefined,
  )
  await open()
  review()
  confirm()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Revisar dia semanal' }).matches(':disabled')).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Revisar dia semanal' }).matches(':disabled')).toBe(false))
})
it('keeps 422 errors for correction', async () => {
  mockApi((_u, i) =>
    i?.method === 'PATCH' ? json({ message: 'Configuração inválida' }, 422) : undefined,
  )
  await open()
  review()
  confirm()
  expect((await screen.findByRole('alert')).textContent).toContain('Configuração inválida')
  expect(screen.getByRole('dialog')).toBeTruthy()
})
it('respects Retry-After after 429', async () => {
  mockApi((_u, i) => (i?.method === 'PATCH' ? json({}, 429, { 'Retry-After': '60' }) : undefined))
  await open()
  review()
  confirm()
  expect((await screen.findByRole('alert')).textContent).toContain('60 segundos')
  expect(screen.getByRole('button', { name: 'Aguarde 60s' }).hasAttribute('disabled')).toBe(true)
})
it('blocks after a lost write response and failed reconciliation; then loads successfully without another write', async () => {
  let reads = 0
  const mock = mockApi((u, i) => {
    if (i?.method === 'PATCH') return Promise.reject(new TypeError('Network'))
    if (u.pathname === '/api/admin/booking-settings' && ++reads === 2) return json({}, 503)
  })
  await open()
  review()
  confirm()
  await screen.findByText(/Resultado não confirmado/)
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await waitFor(() => expect(reads).toBe(2))
  expect(screen.getByRole('button', { name: 'Revisar dia semanal' }).matches(':disabled')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Revisar dia semanal' }).matches(':disabled')).toBe(false))
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'PATCH')).toHaveLength(1)
})
it('rejects reads without a usable server revision', async () => {
  mockApi((u) =>
    u.pathname === '/api/admin/booking-settings' ? json({ data: weekly }) : undefined,
  )
  render(<ScheduleDashboard onDenied={vi.fn()} onBusy={vi.fn()} />)
  expect((await screen.findByRole('alert')).textContent).toContain('revisão')
  expect(screen.queryByLabelText('Abertura')).toBeNull()
})
it('ignores late reads after newer consultation even if abort is ignored', async () => {
  const first = deferred<Response>(),
    second = deferred<Response>()
  let count = 0
  mockApi((u) =>
    u.pathname === '/api/admin/booking-settings'
      ? ++count === 1
        ? first.promise
        : second.promise
      : undefined,
  )
  render(<ScheduleDashboard onDenied={vi.fn()} onBusy={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await act(async () => second.resolve(response(weekly)))
  await screen.findByLabelText('Abertura')
  await act(async () => first.resolve(response({ ...weekly, timezone: 'UTC' })))
  expect(screen.queryByRole('alert')).toBeNull()
})
it('clears section data and avoids storage when the panel closes', async () => {
  const storage = vi.spyOn(Storage.prototype, 'setItem')
  mockApi()
  const { unmount } = await open()
  unmount()
  expect(screen.queryByLabelText('Abertura')).toBeNull()
  expect(storage).not.toHaveBeenCalled()
})


async function openProduction() {
  window.history.replaceState({ idx: 0 }, '', '/admin')
  render(<BrowserRouter><App /></BrowserRouter>)
  await screen.findByRole('button', { name: 'Config.' })
  fireEvent.click(screen.getByRole('button', { name: 'Config.' }))
  fireEvent.click(screen.getByRole('button', { name: /^Horário de funcionamento/ }))
  await screen.findByLabelText('Dia da semana')
}
it('opens through production settings only after authentication and returns focus to the entry', async () => {
  const mock = mockApi()
  await openProduction()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Horários' }))
  expect(mock.mock.calls.some(([url]) => url.includes('/api/admin/booking-settings'))).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para Configurações' }))
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Horário de funcionamento/ }))
})
it('keeps dirty weekly forms when changing weekday, reloading, leaving settings or logging out is declined', async () => {
  const mock = mockApi()
  await openProduction()
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '480' } })
  vi.mocked(window.confirm).mockReturnValue(false)
  fireEvent.change(screen.getByLabelText('Dia da semana'), { target: { value: '2' } })
  expect((screen.getByLabelText('Dia da semana') as HTMLInputElement).value).toBe('1')
  const reads = mock.mock.calls.length
  for (const name of ['Recarregar calendário', 'Voltar para Configurações', 'Serviços'])
    fireEvent.click(screen.getByRole('button', { name }))
  fireEvent.click(screen.getByLabelText('Perfil'))
  fireEvent.click(screen.getByRole('button', { name: 'Sair da gestão' }))
  expect(mock.mock.calls).toHaveLength(reads)
  expect((screen.getByLabelText('Abertura') as HTMLInputElement).value).toBe('480')
  const unload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(unload)
  expect(unload.defaultPrevented).toBe(true)
  vi.mocked(window.confirm).mockReturnValue(true)
  fireEvent.change(screen.getByLabelText('Dia da semana'), { target: { value: '2' } })
  expect((screen.getByLabelText('Abertura') as HTMLInputElement).value).toBe('540')
})
it('tracks exceptional drafts and confirms before another read discards them', async () => {
  mockApi()
  await openProduction()
  fireEvent.change(screen.getByLabelText('Motivo administrativo (opcional)'), { target: { value: 'Pausa especial' } })
  vi.mocked(window.confirm).mockReturnValue(false)
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLInputElement).value).toBe('Pausa especial')
  vi.mocked(window.confirm).mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: 'Recarregar calendário' }))
  await waitFor(() => expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLInputElement).value).toBe(''))
})

it('asks before saving one form would discard the other draft', async () => {
  mockApi()
  await openProduction()
  fireEvent.change(screen.getByLabelText('Motivo administrativo (opcional)'), { target: { value: 'Rascunho privado' } })
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '480' } })
  vi.mocked(window.confirm).mockReturnValue(false)
  review()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLTextAreaElement).value).toBe('Rascunho privado')
  vi.mocked(window.confirm).mockReturnValue(true)
  review()
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLTextAreaElement).value).toBe('')
})

it('does not prompt after reverting a draft to the loaded values', async () => {
  mockApi()
  await openProduction()
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '480' } })
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '540' } })
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para Configurações' }))
  expect(window.confirm).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('Dia da semana')).toBeNull()
})
it('blocks section navigation and logout until a pending save finishes', async () => {
  const pending = deferred<Response>()
  const mock = mockApi((_url, init) => init?.method === 'PATCH' ? pending.promise : undefined)
  await openProduction()
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '480' } })
  review()
  confirm()
  await waitFor(() => expect(mock.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1))
  expect((screen.getByRole('button', { name: 'Serviços' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('Perfil'))
  expect((screen.getByRole('button', { name: 'Sair da gestão' }) as HTMLButtonElement).disabled).toBe(true)
  expect(mock.mock.calls.some(([url]) => url.includes('/api/admin/logout'))).toBe(false)
  await act(async () => pending.resolve(response(weekly)))
  await waitFor(() => expect((screen.getByRole('button', { name: 'Serviços' }) as HTMLButtonElement).disabled).toBe(false))
})

const queriedDate = '2028-02-29'
const queriedDateText = '29/02/2028'
function consultDate(date = queriedDate) {
  fireEvent.change(screen.getByLabelText('Data dos bloqueios'), { target: { value: date } })
  fireEvent.submit(screen.getByRole('form', { name: 'Consultar bloqueios por data' }))
}
it('consults only the selected date, retaining the mounted weekly draft while slow and after success', async () => {
  const next = deferred<Response>()
  let dateReads = 0
  const mock = mockApi(u => u.pathname === '/api/admin/calendar-exceptions' && ++dateReads === 2 ? next.promise : undefined)
  await openProduction()
  const weeklyForm = screen.getByRole('form', { name: 'Configurar dia semanal' })
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '480' } })
  consultDate()
  expect(screen.getByRole('form', { name: 'Configurar dia semanal' })).toBe(weeklyForm)
  expect(screen.getByText(`Consultando bloqueios de ${queriedDateText}… A agenda não será alterada.`)).toBeTruthy()
  expect(screen.queryByText('Carregando calendário…')).toBeNull()
  expect((screen.getByLabelText('Abertura') as HTMLSelectElement).value).toBe('480')
  expect(screen.getByRole('button', { name: 'Revisar bloqueios da data' }).matches(':disabled')).toBe(true)
  await act(async () => next.resolve(response(dates)))
  const heading = await screen.findByRole('heading', { name: `Registros de ${queriedDateText}` })
  await waitFor(() => expect(document.activeElement).toBe(heading))
  expect(screen.getByText(`Consulta concluída para ${queriedDateText}. Confira os bloqueios abaixo.`)).toBeTruthy()
  expect(screen.getByRole('form', { name: 'Configurar dia semanal' })).toBe(weeklyForm)
  expect((screen.getByLabelText('Abertura') as HTMLSelectElement).value).toBe('480')
  expect(mock.mock.calls.filter(([url]) => url.includes('/api/admin/booking-settings'))).toHaveLength(1)
  expect(mock.mock.calls.some(([, init]) => ['PATCH', 'POST'].includes(init?.method ?? ''))).toBe(false)
})
it('displays records for their confirmed date and requires a consultation before editing a newly selected date', async () => {
  mockApi(u => u.pathname === '/api/admin/calendar-exceptions' && u.searchParams.get('from') === queriedDate ? response({ dateBlocks: [{id:1,localDate:queriedDate,isBlocked:true,reason:'Motivo administrativo',createdAt:'2026-01-01T00:00:00Z',updatedAt:null}],slotBlocks:[] }) : undefined)
  await open()
  fireEvent.change(screen.getByLabelText('Data dos bloqueios'), { target: { value: queriedDate } })
  expect(screen.getByRole('button', { name: 'Revisar bloqueios da data' }).matches(':disabled')).toBe(true)
  expect(screen.queryByRole('heading', { name: `Registros de ${queriedDateText}` })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Consultar data' }))
  await screen.findByText('Dia inteiro · Bloqueado')
  expect(screen.getByText('Motivo administrativo')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Revisar bloqueios da data' }).matches(':disabled')).toBe(false)
})
it('requires consent to discard the exceptional draft and does not consult when declined', async () => {
  const mock = mockApi()
  await open()
  fireEvent.change(screen.getByLabelText('Motivo administrativo (opcional)'), { target: { value: 'Rascunho ainda não salvo' } })
  vi.mocked(window.confirm).mockReturnValue(false)
  const count = mock.mock.calls.length
  consultDate()
  expect(mock.mock.calls).toHaveLength(count)
  expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLTextAreaElement).value).toBe('Rascunho ainda não salvo')
  vi.mocked(window.confirm).mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: 'Consultar data' }))
  await screen.findByRole('heading', { name: `Registros de ${queriedDateText}` })
  expect((screen.getByLabelText('Motivo administrativo (opcional)') as HTMLTextAreaElement).value).toBe('')
})
it.each([401,403])('clears private data when the date consultation is denied with %s', async status => {
  let fail = false
  mockApi(u => fail && u.pathname === '/api/admin/calendar-exceptions' ? json({message:'Acesso negado'},status) : undefined)
  const {onDenied} = await open();fail=true;consultDate()
  await waitFor(() => expect(onDenied).toHaveBeenCalledOnce())
  expect(screen.queryByLabelText('Abertura')).toBeNull()
})
it.each(['network',503,429,419])('retains the previous confirmed date and allows a local retry after %s', async failure => {
  let fail = false
  const mock = mockApi(u => fail && u.pathname === '/api/admin/calendar-exceptions'
    ? failure === 'network' ? Promise.reject(new TypeError('Failed to fetch')) : json({message:'Consulta indisponível'},Number(failure),failure === 429 ? {'Retry-After':'60'} : {})
    : undefined)
  const {onDenied} = await open();fail=true;consultDate()
  await screen.findByRole('alert')
  expect(onDenied).not.toHaveBeenCalled()
  expect(screen.queryByRole('heading', {name:`Registros de ${queriedDateText}`})).toBeNull()
  expect(screen.getByRole('heading', {name:'Registros de '+todayInSaoPaulo().split('-').reverse().join('/')})).toBeTruthy()
  expect(screen.getByRole('button', {name:'Revisar bloqueios da data'}).matches(':disabled')).toBe(true)
  expect(mock.mock.calls.filter(([url])=>url.includes('/api/admin/booking-settings'))).toHaveLength(1)
  if(failure===429){expect((screen.getByRole('button',{name:'Aguarde 60s para consultar'}) as HTMLButtonElement).disabled).toBe(true);return}
  fail=false
  fireEvent.click(screen.getByRole('button',{name:'Consultar data'}))
  await screen.findByRole('heading',{name:`Registros de ${queriedDateText}`})
  expect((screen.getByRole('button',{name:'Revisar bloqueios da data'}) as HTMLButtonElement).disabled).toBe(false)
})
it('times out only the date read, preserves the weekly form and never sends a write', async () => {
  let slow = false
  const mock = mockApi((u,init)=>slow && u.pathname === '/api/admin/calendar-exceptions' ? new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')))) : undefined)
  await open();vi.useFakeTimers();slow=true;consultDate()
  await act(async()=>{await vi.advanceTimersByTimeAsync(20_001)})
  expect(screen.getByRole('alert').textContent).toContain('demorou mais que o esperado')
  expect(screen.getByLabelText('Abertura')).toBeTruthy()
  expect((screen.getByRole('button',{name:'Consultar data'}) as HTMLButtonElement).disabled).toBe(false)
  expect(mock.mock.calls.some(([,init])=>init?.method==='POST'||init?.method==='PATCH')).toBe(false)
})
it('ignores an old date response when a full refresh supersedes it', async () => {
  const old=deferred<Response>();let datesRead=0
  mockApi(u=>u.pathname==='/api/admin/calendar-exceptions'&&++datesRead===2?old.promise:undefined)
  await open();consultDate()
  fireEvent.click(screen.getByRole('button',{name:'Recarregar calendário'}))
  await waitFor(()=>expect((screen.getByRole('button',{name:'Revisar dia semanal'}) as HTMLButtonElement).disabled).toBe(false))
  await act(async()=>old.resolve(response(dates)))
  expect(screen.queryByRole('heading',{name:`Registros de ${queriedDateText}`})).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
})
it('rejects an invalid date locally without querying or changing the confirmed records', async () => {
  const mock=mockApi();await open();const count=mock.mock.calls.length
  consultDate('')
  await screen.findByText('Informe uma data local válida.')
  expect(mock.mock.calls).toHaveLength(count)
  expect(screen.getByRole('heading',{name:'Registros de '+todayInSaoPaulo().split('-').reverse().join('/')})).toBeTruthy()
})
it('rejects a date response without ETag and keeps the last confirmed snapshot read-only', async () => {
  let fail=false
  mockApi(u=>fail&&u.pathname==='/api/admin/calendar-exceptions'?json({data:dates}):undefined)
  await open();fail=true;consultDate()
  await screen.findByRole('alert')
  expect(screen.getByRole('alert').textContent).toContain('revisão')
  expect(screen.queryByRole('heading',{name:`Registros de ${queriedDateText}`})).toBeNull()
  expect(screen.getByRole('button',{name:'Revisar bloqueios da data'}).matches(':disabled')).toBe(true)
})
it('offers contextual full reconciliation after an uncertain date write, never resending it', async () => {
  const mock=mockApi((_u,init)=>init?.method==='POST'?Promise.reject(new TypeError('Network')):undefined)
  await open();fireEvent.submit(screen.getByRole('form',{name:'Configurar bloqueios por data'}));confirm()
  await screen.findByText(/Resultado não confirmado/)
  expect(screen.getByRole('button',{name:'Revisar bloqueios da data'}).matches(':disabled')).toBe(true)
  const reads=mock.mock.calls.length
  fireEvent.submit(screen.getByRole('form',{name:'Consultar bloqueios por data'}))
  expect(mock.mock.calls).toHaveLength(reads)
  fireEvent.click(screen.getByRole('button',{name:'Atualizar dados e conferir'}))
  await waitFor(()=>expect(screen.getByRole('button',{name:'Revisar bloqueios da data'}).matches(':disabled')).toBe(false))
  expect(mock.mock.calls.filter(([,init])=>init?.method==='POST')).toHaveLength(1)
})
