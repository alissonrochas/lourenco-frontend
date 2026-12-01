import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { BrowserRouter } from 'react-router'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import App from '@/App'
import {
  admin,
  booking,
  day,
  deferred,
  json,
  list as fixtureList,
} from '@/test/adminBookingFixtures'
import { adjacentDate, type AdminBooking } from '@/lib/adminBooking'
import { longDate, monthLabel } from '@/lib/dateLabels'

const list = (data: AdminBooking[], page = 1, total = data.length) =>
  fixtureList(data, page, 100, total)
type Handler = (
  url: URL,
  init?: RequestInit,
) => Response | Promise<Response> | undefined
/** Início opens first and reads two days; these tests are about Agenda. */
const isHomeRead = (url: URL) =>
  url.searchParams.get('perPage') === '100' &&
  url.searchParams.get('from') === adjacentDate(day, -1)
function mockApi(handler?: Handler) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin)
    if (isHomeRead(url)) return json(list([]))
    const custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/admin/me') return json({ user: admin })
    if (url.pathname === '/api/admin/bookings') return json(list([booking()]))
    if (url.pathname.endsWith('/cancel'))
      return json({ data: booking(11, 'cancelled') })
    if (url.pathname === '/api/admin/logout') return json({ ok: true })
    if (url.pathname === '/api/admin/login') return json({ user: admin })
    if (url.pathname === '/api/csrf') {
      document.cookie = 'XSRF-TOKEN=fresh-token; path=/'
      return json({ ok: true })
    }
    throw new Error(`Unexpected endpoint ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
function start() {
  window.history.replaceState(null, '', '/admin')
  return render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
}
async function open() {
  start()
  fireEvent.click(await screen.findByRole('button', { name: 'Agenda' }))
}
const chooseDay = (date: string) =>
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
const menu = (id = 11) =>
  screen.getByRole('button', { name: new RegExp(`^Ações da reserva #${id},`) })
async function showDialog() {
  await screen.findByText('Cliente privado 11')
  fireEvent.click(menu())
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar reserva' }))
  return screen.getByRole('dialog')
}
function reason(value = 'Solicitado pelo cliente') {
  fireEvent.change(screen.getByLabelText('Motivo do cancelamento'), {
    target: { value },
  })
}
function confirm() {
  fireEvent.click(
    screen.getByRole('button', { name: 'Confirmar cancelamento' }),
  )
}
const cancelCalls = (mock: ReturnType<typeof mockApi>) =>
  mock.mock.calls.filter(([url]) => url.endsWith('/cancel'))
const readCalls = (mock: ReturnType<typeof mockApi>) =>
  mock.mock.calls.filter(
    ([input]) => {
      const url = new URL(input, window.location.origin)
      return url.pathname === '/api/admin/bookings' && !isHomeRead(url)
    },
  )
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=test%3Dtoken; path=/'
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T12:00:00-03:00`))
})
afterEach(() => vi.useRealTimers())

it('waits for session confirmation before requesting or rendering private records', async () => {
  const pending = deferred<Response>()
  const mock = mockApi((url) =>
    url.pathname === '/api/admin/me' ? pending.promise : undefined,
  )
  start()
  expect(mock.mock.calls.every(([url]) => url.endsWith('/api/admin/me'))).toBe(true)
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
  await act(async () => pending.resolve(json({ user: admin })))
  fireEvent.click(screen.getByRole('button', { name: 'Agenda' }))
  await screen.findByText('Cliente privado 11')
  const url = new URL(readCalls(mock)[0][0], window.location.origin)
  expect(Object.fromEntries(url.searchParams)).toEqual({
    from: day,
    to: day,
    page: '1',
    perPage: '100',
  })
})

it.each([401, 403])(
  'denies initial session %s without reading or exposing reservations',
  async (status) => {
    const mock = mockApi((url) =>
      url.pathname === '/api/admin/me'
        ? json({ message: 'Acesso negado.' }, status)
        : undefined,
    )
    start()
    await screen.findByRole('heading', { name: 'Login do administrador' })
    expect(mock.mock.calls.every(([url]) => url.endsWith('/api/admin/me'))).toBe(true)
    expect(screen.queryByText('Cliente privado 11')).toBeNull()
  },
)

it('loads the agenda after login and displays an empty result', async () => {
  let authenticated = false
  mockApi((url) => {
    if (url.pathname === '/api/admin/me')
      return json(
        authenticated ? { user: admin } : {},
        authenticated ? 200 : 401,
      )
    if (url.pathname === '/api/admin/login') {
      authenticated = true
      return json({ user: admin })
    }
    if (url.pathname === '/api/admin/bookings') return json(list([]))
  })
  start()
  await screen.findByRole('heading', { name: 'Login do administrador' })
  fireEvent.change(screen.getByLabelText('E-mail'), {
    target: { value: 'admin@example.test' },
  })
  fireEvent.change(screen.getByLabelText('Senha'), {
    target: { value: 'Password123' },
  })
  fireEvent.submit(screen.getByRole('form', { name: 'Login do administrador' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Agenda' }))
  await screen.findByText('Nenhuma reserva neste dia.')
})

it('preserves API ordering, historical price and cancelled audit alongside customer contact', async () => {
  mockApi((url) =>
    url.pathname === '/api/admin/bookings'
      ? json(list([booking(12, 'cancelled'), booking()]))
      : undefined,
  )
  await open()
  await screen.findByText('Cliente privado 11')
  const cards = within(
    screen.getByRole('list', { name: 'Reservas do dia' }),
  ).getAllByRole('listitem')
  expect(cards.map((card) => card.textContent)).toEqual([
    expect.stringMatching(/Cliente privado 12.*Corte histórico.*Cancelada/),
    expect.stringMatching(/Cliente privado 11.*Corte histórico.*Pendente/),
  ])
  fireEvent.click(menu(12))
  const details = within(screen.getByRole('dialog', { name: 'Cliente privado 12' }))
  for (const text of ['71999999999', 'Corte histórico', '#12', 'Primeiro motivo preservado'])
    expect(details.getByText(text)).toBeTruthy()
  expect(details.getByText(/45,00/)).toBeTruthy()
  expect(details.queryByRole('button', { name: 'Cancelar reserva' })).toBeNull()
  fireEvent.click(details.getByRole('button', { name: 'Fechar' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(menu(12))
})

it('chooses days in the strip or by date, and updates the same day, one request each', async () => {
  const mock = mockApi()
  await open()
  await screen.findByText('Cliente privado 11')
  const next = adjacentDate(day, 1)!
  const chosen = () =>
    within(screen.getByRole('group', { name: 'Escolher dia' }))
      .getAllByRole('button', { pressed: true })
      .map((button) => button.getAttribute('aria-label'))
  const last = () => {
    const { searchParams } = new URL(readCalls(mock).at(-1)![0], window.location.origin)
    return [searchParams.get('from'), searchParams.get('to')]
  }
  expect(chosen()).toEqual([longDate(day)])
  chooseDay(next)
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
  await screen.findByText('Cliente privado 11')
  expect(chosen()).toEqual([longDate(next)])
  expect(screen.getByRole('heading', { name: longDate(next) })).toBeTruthy()
  expect(last()).toEqual([next, next])
  chooseDay(next)
  await screen.findByText('Cliente privado 11')
  expect(readCalls(mock)).toHaveLength(3)

  const picker = screen.getByLabelText('Escolher data')
  fireEvent.change(picker, { target: { value: '0202-02-28' } })
  expect(readCalls(mock)).toHaveLength(3)
  fireEvent.change(picker, { target: { value: '2028-02-29' } })
  await screen.findByText('Cliente privado 11')
  expect(chosen()).toEqual([longDate('2028-02-29')])
  expect(screen.getByText(monthLabel('2028-02-29'))).toBeTruthy()
  expect(last()).toEqual(['2028-02-29', '2028-02-29'])
  expect(readCalls(mock)).toHaveLength(4)
})

it('moves between days with the arrow keys and only Tab stops at the chosen one', async () => {
  const mock = mockApi()
  await open()
  await screen.findByText('Cliente privado 11')
  const today = screen.getByRole('button', { name: longDate(day) })
  const next = screen.getByRole('button', { name: longDate(adjacentDate(day, 1)!) })
  expect([today.tabIndex, next.tabIndex]).toEqual([0, -1])
  expect(today.getAttribute('aria-current')).toBe('date')
  today.focus()
  fireEvent.keyDown(today, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(next)
  fireEvent.keyDown(next, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(today)
  expect(readCalls(mock)).toHaveLength(1)
})

it('shows every booking of the day and counts cancelled ones on their own', async () => {
  const mock = mockApi((url) => {
    if (url.pathname !== '/api/admin/bookings') return
    const page = Number(url.searchParams.get('page'))
    return json(list(page === 1 ? [booking(1), booking(2)] : [booking(3, 'cancelled')], page, 101))
  })
  await open()
  await screen.findByText('2 reservas · 1 cancelada')
  expect(
    within(screen.getByRole('list', { name: 'Reservas do dia' })).getAllByRole('listitem'),
  ).toHaveLength(3)
  expect(readCalls(mock)).toHaveLength(2)
})

it('ignores stale filter responses even when transport ignores AbortSignal', async () => {
  const stale = deferred<Response>()
  const mock = mockApi((url) =>
    url.pathname === '/api/admin/bookings' &&
    url.searchParams.get('from') === day
      ? stale.promise
      : undefined,
  )
  await open()
  await screen.findByRole('heading', { name: longDate(day) })
  chooseDay(adjacentDate(day, 1)!)
  await screen.findByText('Cliente privado 11')
  await act(async () => stale.resolve(json(list([booking(99)]))))
  expect(screen.queryByText('Cliente privado 99')).toBeNull()
  expect(readCalls(mock)).toHaveLength(2)
})

it('requires explicit reason, prevents duplicate sends, and shows the server record after 200', async () => {
  const pending = deferred<Response>()
  const mock = mockApi((url) => (url.pathname.endsWith('/cancel') ? pending.promise : undefined))
  await open()
  await showDialog()
  expect(document.activeElement).toBe(
    screen.getByLabelText('Motivo do cancelamento'),
  )
  reason('  ')
  confirm()
  expect(screen.getByRole('alert').textContent).toContain('1 a 500')
  expect(cancelCalls(mock)).toHaveLength(0)
  reason('  Motivo informado  ')
  const confirmButton = screen.getByRole('button', {
    name: 'Confirmar cancelamento',
  })
  fireEvent.click(confirmButton)
  fireEvent.click(confirmButton)
  await waitFor(() => expect(cancelCalls(mock)).toHaveLength(1))
  const [, init] = cancelCalls(mock)[0]
  expect(JSON.parse(init?.body as string)).toEqual({
    reason: 'Motivo informado',
  })
  expect(init?.credentials).toBe('include')
  expect(new Headers(init?.headers).get('X-XSRF-TOKEN')).toBe('test=token')
  expect(screen.queryByText(/Histórico preservado/)).toBeNull()
  await act(async () =>
    pending.resolve(json({ data: booking(11, 'cancelled') })),
  )
  await screen.findByText('Cancelada')
  expect(screen.getByText('Cliente privado 11')).toBeTruthy()
  expect(screen.getByText(/Histórico preservado/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
  expect(readCalls(mock)).toHaveLength(1)
  expect(cancelCalls(mock)).toHaveLength(1)
  expect(document.activeElement).toBe(menu())
})

it('closes the keyboard dialog without a request and restores focus to its trigger', async () => {
  const mock = mockApi()
  await open()
  const dialog = await showDialog()
  fireEvent(dialog, new Event('cancel', { bubbles: false, cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(menu())
  expect(cancelCalls(mock)).toHaveLength(0)
})

it('offers each state only its own actions, before and after the start', async () => {
  const completed = { ...booking(3, 'confirmed', day, 540), completedAtUtc: Date.now() }
  mockApi((url) =>
    url.pathname === '/api/admin/bookings'
      ? json(
          list([completed, booking(1, 'confirmed', day, 720), booking(2), booking(4, 'cancelled')]),
        )
      : undefined,
  )
  await open()
  await screen.findByText('Cliente privado 1')
  const actions = (id: number) => {
    fireEvent.click(menu(id))
    const buttons = within(screen.getByRole('dialog')).getAllByRole<HTMLButtonElement>('button')
    const names = buttons.filter((item) => !item.disabled).map((item) => item.textContent)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    return names
  }
  expect(actions(1)).toEqual(['Concluir atendimento', 'Cancelar reserva', 'Fechar'])
  expect(actions(2)).toEqual(['Concluir atendimento', 'Cancelar reserva', 'Fechar'])
  expect(actions(3)).toEqual(['Desfazer conclusão', 'Fechar'])
  expect(actions(4)).toEqual(['Fechar'])
})

it.each([401, 403])(
  'clears private records and returns to login when refresh is denied with %s',
  async (status) => {
    let denied = false
    mockApi((url) =>
      url.pathname === '/api/admin/bookings' && denied
        ? json({ message: 'Sessão negada.' }, status)
        : undefined,
    )
    await open()
    await screen.findByText('Cliente privado 11')
    denied = true
    chooseDay(day)
    await screen.findByRole('heading', { name: 'Login do administrador' })
    expect(screen.queryByText('Cliente privado 11')).toBeNull()
    expect(screen.queryByText('71999999999')).toBeNull()
  },
)

it.each([403, 419])(
  'keeps authentication and the reason on CSRF failure %s',
  async (status) => {
    mockApi((url) =>
      url.pathname.endsWith('/cancel')
        ? json({ code: 'E_BAD_CSRF_TOKEN' }, status)
        : undefined,
    )
    await open()
    await showDialog()
    reason()
    confirm()
    await screen.findByRole('alert')
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(
      screen.queryByRole('heading', { name: 'Login do administrador' }),
    ).toBeNull()
    expect(
      (screen.getByLabelText('Motivo do cancelamento') as HTMLTextAreaElement)
        .value,
    ).toBe('Solicitado pelo cliente')
  },
)

it.each([404, 409, 503, 500, 'network', 'malformed'])(
  'reconciles after cancellation error %s and never replays POST',
  async (failure) => {
    let reconciled = false
    const mock = mockApi((url) => {
      if (url.pathname === '/api/admin/bookings' && reconciled)
        return json(list([booking(11, 'cancelled')]))
      if (url.pathname.endsWith('/cancel'))
        return failure === 'network'
          ? Promise.reject(new TypeError('Network failure'))
          : failure === 'malformed'
            ? json({ data: {} })
            : json({}, failure as number)
    })
    await open()
    await showDialog()
    reason()
    confirm()
    await screen.findByRole('alert')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText(/Histórico preservado/)).toBeNull()
    expect(cancelCalls(mock)).toHaveLength(1)
    expect(readCalls(mock)).toHaveLength(1)
    reconciled = true
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar lista' }))
    await screen.findByText('Cancelada')
    fireEvent.click(menu())
    expect(screen.queryByRole('button', { name: 'Cancelar reserva' })).toBeNull()
    expect(cancelCalls(mock)).toHaveLength(1)
  },
)

it('allows correcting a rejected reason after 422 without discarding the session', async () => {
  const mock = mockApi((url) =>
    url.pathname.endsWith('/cancel')
      ? json({ message: 'Motivo inválido.' }, 422)
      : undefined,
  )
  await open()
  await showDialog()
  reason()
  confirm()
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Motivo inválido',
  )
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(cancelCalls(mock)).toHaveLength(1)
})

it('removes private state immediately during logout and does not persist it in storage or URLs', async () => {
  const pending = deferred<Response>()
  const storage = vi.spyOn(Storage.prototype, 'setItem')
  mockApi((url) =>
    url.pathname === '/api/admin/logout' ? pending.promise : undefined,
  )
  await open()
  await screen.findByText('Cliente privado 11')
  fireEvent.click(screen.getByRole('button', { name: 'Sair da gestão' }))
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
  expect(screen.queryByText('71999999999')).toBeNull()
  await act(async () => pending.resolve(json({ ok: true })))
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(storage).not.toHaveBeenCalled()
  expect(window.location.href).not.toContain('71999999999')
})

it('ignores private results after navigating away from admin', async () => {
  const pending = deferred<Response>()
  mockApi((url) => {
    if (url.pathname === '/api/admin/bookings') return pending.promise
    if (url.pathname === '/api/services') return json({ data: [] })
  })
  await open()
  await screen.findByRole('heading', { name: longDate(day) })
  fireEvent.click(screen.getByRole('link', { name: 'Lourenço Barbearia, início' }))
  await screen.findByRole('heading', { name: 'Escolha seu cuidado.' })
  await act(async () => pending.resolve(json(list([booking()]))))
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
})

it.each(['list', 'cancel'])(
  'respects Retry-After on %s without automatically retrying',
  async (operation) => {
    const mock = mockApi((url) => {
      if (operation === 'list' && url.pathname === '/api/admin/bookings')
        return json({}, 429, { 'Retry-After': '15' })
      if (operation === 'cancel' && url.pathname.endsWith('/cancel'))
        return json({}, 429, { 'Retry-After': '15' })
    })
    await open()
    if (operation === 'cancel') {
      await showDialog()
      reason()
      confirm()
    }
    await screen.findByRole('alert')
    const button = screen.getByRole('button', {
      name: operation === 'list' ? /Aguarde 15s para atualizar/ : 'Aguarde 15s',
    })
    expect((button as HTMLButtonElement).disabled).toBe(true)
    expect(
      operation === 'list' ? readCalls(mock).length : cancelCalls(mock).length,
    ).toBe(1)
  },
)

it('denial during cancellation clears the dialog, its reason and all client data', async () => {
  mockApi((url) =>
    url.pathname.endsWith('/cancel')
      ? json({ message: 'Permissão revogada.' }, 403)
      : undefined,
  )
  await open()
  await showDialog()
  reason('Motivo privado')
  confirm()
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByText('Cliente privado 11')).toBeNull()
  expect(screen.queryByDisplayValue('Motivo privado')).toBeNull()
})

it('a failed reconciliation keeps cancellation blocked instead of reusing stale records', async () => {
  let failed = false
  const mock = mockApi((url) => {
    if (url.pathname.endsWith('/cancel')) {
      failed = true
      return Promise.reject(new TypeError('Offline'))
    }
    if (url.pathname === '/api/admin/bookings' && failed) return json({}, 503)
  })
  await open()
  await showDialog()
  reason()
  confirm()
  await screen.findByRole('alert')
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar lista' }))
  await screen.findByRole('alert')
  expect(screen.queryByRole('button', { name: /^Ações da reserva/ })).toBeNull()
  expect(cancelCalls(mock)).toHaveLength(1)
})

it('allows completing from the details before the start time', async () => {
  mockApi()
  await open()
  await screen.findByText('Cliente privado 11')
  fireEvent.click(menu())
  const complete = screen.getByRole<HTMLButtonElement>('button', { name: 'Concluir atendimento' })
  expect(complete.disabled).toBe(false)
  expect(screen.queryByText(/concluir a partir/)).toBeNull()
})

it('returns focus to the opener even when a pointer activation did not focus it first', async () => {
  mockApi()
  await open()
  await showDialog()
  fireEvent.click(screen.getByRole('button', { name: 'Manter reserva' }))
  expect(document.activeElement).toBe(menu())
})
