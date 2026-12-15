import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { dateWithinPolicy } from '@/lib/booking'
import { contact } from '@/lib/contact'
import { longDate } from '@/lib/dateLabels'
import {
  availability,
  confirmation,
  date,
  policy,
  deferred,
  json,
  service,
} from '@/test/bookingFixtures'

function mockApi(
  handler?: (
    url: URL,
    init?: RequestInit,
  ) => Response | Promise<Response> | undefined,
) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin)
    const custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/services') return json({ data: [service] })
    if (url.pathname === '/api/availability') {
      const selected = url.searchParams.get('date')!
      return dateWithinPolicy(selected, policy) ? json({ data: availability(selected) })
        : json({ code: 'BOOKING_DATE_OUT_OF_RANGE', message: 'Escolha outra data.', policy }, 422)
    }
    if (url.pathname === '/api/csrf') {
      document.cookie = 'XSRF-TOKEN=fresh; path=/'
      return json({ ok: true })
    }
    if (url.pathname === '/api/customers/lookup') return json({ data: { name: null } })
    if (url.pathname === '/api/bookings')
      return json({ data: confirmation }, 201)
    throw new Error(`Unexpected API call: ${url.pathname}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
function open() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
}
const continueStep = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
async function chooseDate(value = date) {
  fireEvent.click(await screen.findByRole('checkbox', { name: /Corte clássico/ }))
  continueStep()
  fireEvent.click(await screen.findByRole('button', { name: longDate(value) }))
}
async function details() {
  await chooseDate()
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  continueStep()
}
async function review() {
  await details()
  fireEvent.change(screen.getByLabelText('Nome completo'), {
    target: { value: 'Cliente Exemplo' },
  })
  fireEvent.change(screen.getByLabelText('Telefone'), {
    target: { value: '(71) 99999-9999' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
}
const postCount = (mock: ReturnType<typeof mockApi>) =>
  mock.mock.calls.filter(([url]) => url.endsWith('/api/bookings')).length
beforeEach(() => {
  Object.assign(contact, { whatsapp: '', maps: '' })
  document.cookie = 'XSRF-TOKEN=test-token; path=/'
})
afterEach(() => {
  vi.useRealTimers()
})

it('loads services, displays description/BRL price, and selects a service accessibly', async () => {
  const pending = deferred<Response>()
  mockApi((url) =>
    url.pathname === '/api/services' ? pending.promise : undefined,
  )
  open()
  expect(screen.getByRole('status').textContent).toContain(
    'Carregando serviços',
  )
  await act(async () => pending.resolve(json({ data: [service] })))
  const card = await screen.findByRole('checkbox', { name: /Corte clássico/ })
  expect(screen.getByText('Acabamento com cuidado.')).toBeTruthy()
  expect(screen.getByText(/45,00/)).toBeTruthy()
  fireEvent.click(card)
  expect((card as HTMLInputElement).checked).toBe(true)
  continueStep()
  expect(await screen.findByLabelText('Mês do atendimento')).toBeTruthy()
  expect(
    screen.getByRole('button', { name: /Serviço, etapa concluída/ }),
  ).toBeTruthy()
})

it.each(['empty', 'error'])(
  'handles %s catalogue without blocking navigation',
  async (mode) => {
    mockApi((url) =>
      url.pathname === '/api/services'
        ? mode === 'empty'
          ? json({ data: [] })
          : json({}, 503)
        : undefined,
    )
    open()
    if (mode === 'empty') await screen.findByText(/Nenhum serviço disponível/)
    else await screen.findByRole('alert')
    expect(
      (screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect(
      screen.getByRole('button', { name: 'Atualizar serviços' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Lourenço Barbearia, início' })).toBeTruthy()
  },
)

it('uses the chosen local date in GET and renders only returned slots, including an empty day', async () => {
  let empty = false
  const mock = mockApi((url) =>
    url.pathname === '/api/availability' && url.searchParams.get('date') === date
      ? json({ data: availability(date, empty ? [] : [660]) })
      : undefined,
  )
  open()
  await chooseDate()
  await screen.findByRole('radio', { name: '11:00' })
  expect(screen.queryByRole('radio', { name: '09:00' })).toBeNull()
  expect(
    mock.mock.calls.some(([url]) =>
      url.endsWith(`/api/availability?date=${date}&serviceIds=7`),
    ),
  ).toBe(true)
  empty = true
  fireEvent.click(screen.getByRole('button', { name: longDate(date) }))
  await screen.findByText(/Não há horários em que o atendimento caiba/)
})

it('ignores an old availability response after rapid date changes even if fetch ignores abort', async () => {
  const stale = deferred<Response>()
  mockApi((url) =>
    url.pathname === '/api/availability' &&
    url.searchParams.get('date') === date
      ? stale.promise
      : undefined,
  )
  open()
  await chooseDate()
  fireEvent.click(screen.getByRole('button', { name: longDate('2099-12-29') }))
  await screen.findByRole('radio', { name: '09:00' })
  await act(async () =>
    stale.resolve(json({ data: availability(date, [660]) })),
  )
  expect(
    screen
      .getByRole('button', { name: longDate('2099-12-29') })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  expect(screen.queryByRole('radio', { name: '11:00' })).toBeNull()
})

it('validates contact, preserves it when going back and shows a full review without storing personal data', async () => {
  const storage = vi.spyOn(Storage.prototype, 'setItem')
  mockApi()
  open()
  await details()
  const inputs = screen
    .getByRole('group', { name: 'Seus dados' })
    .querySelectorAll('input')
  expect([...inputs].map((input) => input.id)).toEqual([
    'booking-phone',
    'booking-name',
  ])
  expect(screen.queryByText(/Seus dados são usados/)).toBeNull()
  fireEvent.change(screen.getByLabelText('Telefone'), {
    target: { value: 'abc123' },
  })
  fireEvent.submit(screen.getByRole('form', { name: 'Agendamento público' }))
  expect(screen.getByRole('alert').textContent).toContain('telefone válido')
  fireEvent.change(screen.getByLabelText('Telefone'), {
    target: { value: '71999999999' },
  })
  fireEvent.change(screen.getByLabelText('Nome completo'), {
    target: { value: ' ' },
  })
  fireEvent.submit(screen.getByRole('form', { name: 'Agendamento público' }))
  expect(screen.getByRole('alert').textContent).toContain('nome')
  fireEvent.change(screen.getByLabelText('Nome completo'), {
    target: { value: 'Cliente Exemplo' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
  for (const text of [
    'Cliente Exemplo',
    '71999999999',
    '28/12/2099',
    '09:00',
    '60 minutos',
  ])
    expect(screen.getByText(text)).toBeTruthy()
  expect(screen.queryByText(/Aguarde a resposta/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  expect(
    (screen.getByLabelText('Nome completo') as HTMLInputElement).value,
  ).toBe('Cliente Exemplo')
  expect(storage).not.toHaveBeenCalled()
})

it('sends the exact booking payload with CSRF/cookies once and uses a server confirmation consistent with the reviewed offer', async () => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  const pending = deferred<Response>()
  const mock = mockApi((url) =>
    url.pathname === '/api/bookings' ? pending.promise : undefined,
  )
  open()
  await review()
  const button = screen.getByRole('button', { name: 'Confirmar agendamento' })
  fireEvent.click(button)
  fireEvent.click(button)
  await waitFor(() => expect(postCount(mock)).toBe(1))
  const [, init] = mock.mock.calls.find(([url]) =>
    url.endsWith('/api/bookings'),
  )!
  expect(init?.credentials).toBe('include')
  expect(new Headers(init?.headers).get('X-XSRF-TOKEN')).toBe('fresh')
  expect(JSON.parse(init?.body as string)).toEqual({
    serviceIds: [7],
    reviewedServices: [{ id: 7, name: service.name, priceCents: service.priceCents, durationMinutes: service.durationMinutes }],
    localDate: date,
    startsAtMinute: 540,
    name: 'Cliente Exemplo',
    phone: '(71) 99999-9999',
  })
  expect(mock.mock.calls.some(([url]) => url.endsWith('/api/customers'))).toBe(
    false,
  )
  expect(
    (screen.getByRole('button', { name: 'Confirmando…' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  await act(async () => pending.resolve(json({ data: confirmation }, 201)))
  await screen.findByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })
  expect(
    [...document.querySelectorAll('dl > div')].map((row) => row.textContent),
  ).toEqual([
    'ServiçoCorte clássico',
    'DataSeg, 28 de Dezembro',
    'Horário09:00',
  ])
  expect(screen.queryByText('Cliente Exemplo')).toBeNull()
  // The whole page was replaced.
  expect(screen.queryByRole('form')).toBeNull()
  expect(
    screen.queryByRole('list', { name: 'Etapas do agendamento' }),
  ).toBeNull()
  expect(postCount(mock)).toBe(1)
})

it('starts another booking from the beginning after a confirmation', async () => {
  const mock = mockApi()
  open()
  await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Voltar ao início' }),
  )
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Escolha seu cuidado.' }),
  )
  expect(
    (
      screen.getByRole('checkbox', {
        name: /Corte clássico/,
      }) as HTMLInputElement
    ).checked,
  ).toBe(false)
  await details()
  for (const label of ['Telefone', 'Nome completo'])
    expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe('')
  expect(postCount(mock)).toBe(1)
})

it('offers only validated configured destinations and no fake success for unavailable contact', async () => {
  mockApi();open();await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  await screen.findByRole('heading', {name:'Seu agendamento foi realizado com sucesso!'})
  expect(screen.queryByRole('button',{name:/Fale comigo|Estamos aqui/})).toBeNull()
  expect(screen.getByText('O WhatsApp ainda não está disponível por aqui.')).toBeTruthy()
  contact.whatsapp='+12025550101';contact.maps='https://www.google.com/maps?cid=123'
  fireEvent.click(screen.getByRole('button',{name:'Voltar ao início'}));await review()
  fireEvent.click(screen.getByRole('button',{name:'Confirmar agendamento'}))
  const link=await screen.findByRole('link',{name:/Fale comigo/})
  expect(link.getAttribute('href')).toBe('https://wa.me/12025550101')
  const map=screen.getByRole('link',{name:/Estamos aqui/})
  expect(map.getAttribute('href')).toBe('https://www.google.com/maps?cid=123')
  expect(map.getAttribute('rel')).toBe('noopener noreferrer')
  expect(screen.getByText(/o site não confirma a entrega/)).toBeTruthy()
})

const nameField = () =>
  screen.getByLabelText('Nome completo') as HTMLInputElement
const typePhone = (value: string) =>
  fireEvent.change(screen.getByLabelText('Telefone'), { target: { value } })
const lookups = (mock: ReturnType<typeof mockApi>) =>
  mock.mock.calls
    .filter(([url]) => url.endsWith('/api/customers/lookup'))
    .map(([, init]) => JSON.parse(init?.body as string).phone)
const pause = () => act(() => vi.advanceTimersByTimeAsync(500))

it('keeps names private: typing a phone never queries customer records or fills a name', async () => {
  const mock = mockApi((url) =>
    url.pathname === '/api/customers/lookup'
      ? json({ data: { name: 'Nome privado que nunca deve ser consultado' } })
      : undefined,
  )
  open()
  await details()
  vi.useFakeTimers()
  typePhone('71999999999')
  await pause()
  expect(lookups(mock)).toEqual([])
  expect(nameField().value).toBe('')
  fireEvent.submit(screen.getByRole('form', { name: 'Agendamento público' }))
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Confirmar agendamento' })).toBeNull()
  fireEvent.change(nameField(), { target: { value: 'Nome digitado' } })
  typePhone('71988888888')
  await pause()
  expect(nameField().value).toBe('Nome digitado')
  expect(lookups(mock)).toEqual([])
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
  expect(screen.getByText('Nome digitado')).toBeTruthy()
  expect(screen.queryByText('Nome privado que nunca deve ser consultado')).toBeNull()
})

it('409 invalidates the slot, preserves contact, and refreshes availability only on explicit request', async () => {
  const mock = mockApi((url) =>
    url.pathname === '/api/bookings' ? json({}, 409) : undefined,
  )
  open()
  await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain(
    'indisponível',
  )
  expect(screen.queryByRole('radio', { name: '09:00' })).toBeNull()
  expect(
    mock.mock.calls.filter(([url]) => url.includes('/api/availability')).length,
  ).toBe(4) // Policy discovery, first day, selected date, and read before POST.
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar horários' }))
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  continueStep()
  expect(
    (screen.getByLabelText('Nome completo') as HTMLInputElement).value,
  ).toBe('Cliente Exemplo')
  expect((screen.getByLabelText('Telefone') as HTMLInputElement).value).toBe(
    '(71) 99999-9999',
  )
  expect(postCount(mock)).toBe(1)
})

it.each([422, 503, 403, 419])(
  'handles HTTP %s without claiming success or automatically repeating POST',
  async (status) => {
    const mock = mockApi((url) =>
      url.pathname === '/api/bookings'
        ? json(status === 403 ? { code: 'E_BAD_CSRF_TOKEN' } : {}, status)
        : undefined,
    )
    open()
    await review()
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirmar agendamento' }),
    )
    await screen.findByRole('alert')
    expect(
      screen.queryByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' }),
    ).toBeNull()
    expect(postCount(mock)).toBe(1)
    if (status === 422)
      expect(
        screen.getByRole('button', { name: 'Atualizar serviços' }),
      ).toBeTruthy()
  },
)

it('respects Retry-After by disabling manual POST until its deadline', async () => {
  const mock = mockApi((url) =>
    url.pathname === '/api/bookings'
      ? json({}, 429, { 'Retry-After': '2' })
      : undefined,
  )
  open()
  await review()
  vi.useFakeTimers()
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirmar agendamento' }),
    )
  })
  expect(
    (
      screen.getByRole('button', {
        name: /Aguarde 2s para confirmar/,
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2500)
  })
  expect(
    (
      screen.getByRole('button', {
        name: 'Confirmar agendamento',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false)
  expect(postCount(mock)).toBe(1)
})

it.each(['services', 'availability'])(
  'respects the independent %s GET rate budget',
  async (resource) => {
    mockApi((url) =>
      url.pathname === `/api/${resource}`
        ? json({}, 429, { 'Retry-After': '15' })
        : undefined,
    )
    open()
    if (resource === 'availability') {
      fireEvent.click(await screen.findByRole('checkbox', { name: /Corte clássico/ }))
      continueStep()
    }
    await screen.findByRole('alert')
    const button = await screen.findByRole('button', {
      name:
        resource === 'services'
          ? /Aguarde 15s para atualizar serviços/
          : /Aguarde 15s para atualizar horários/,
    })
    expect((button as HTMLButtonElement).disabled).toBe(true)
  },
)

it.each(['network', 'timeout', 'malformed'])(
  'treats %s as uncertain and never retries a possibly confirmed booking',
  async (mode) => {
    const mock = mockApi((url, init) => {
      if (url.pathname !== '/api/bookings') return
      if (mode === 'network') return Promise.reject(new TypeError('Offline'))
      if (mode === 'malformed') return json({ data: { id: 123 } }, 201)
      return new Promise<Response>((_resolve, reject) =>
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Timeout', 'AbortError')),
          { once: true },
        ),
      )
    })
    open()
    await review()
    if (mode === 'timeout') vi.useFakeTimers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirmar agendamento' }),
    )
    if (mode === 'timeout') {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(20001)
      })
      vi.useRealTimers()
    }
    expect((await screen.findByRole('alert')).textContent).toContain(
      'pode ter sido criada',
    )
    expect(
      screen.queryByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' }),
    ).toBeNull()
    // It stays on the review, with no way to send another booking.
    for (const name of [
      'Confirmar agendamento',
      'Voltar',
      /^Serviço, etapa concluída/,
      /^Data, etapa concluída/,
    ])
      expect(
        (screen.getByRole('button', { name }) as HTMLButtonElement).disabled,
      ).toBe(true)
    fireEvent.submit(screen.getByRole('form', { name: 'Agendamento público' }))
    expect(postCount(mock)).toBe(1)
  },
)

it('aborts reads on unmount without applying stale results', async () => {
  const pending = deferred<Response>()
  const mock = mockApi((url) =>
    url.pathname === '/api/services' ? pending.promise : undefined,
  )
  const view = open()
  const signal = mock.mock.calls[0][1]?.signal
  view.unmount()
  expect(signal?.aborted).toBe(true)
  await act(async () => pending.resolve(json({ data: [service] })))
  expect(screen.queryByText('Corte clássico')).toBeNull()
})


it.each([
  ['price', { priceCents: 5000 }, 'preço'],
  ['name', { name: 'Corte atualizado' }, 'nome'],
  ['duration', { durationMinutes: 65 }, 'duração'],
] as const)('requires a new explicit review when the %s changes, preserving contacts', async (_kind, patch, word) => {
  let changed = false
  const current = () => changed ? { ...service, ...patch } : service
  const mock = mockApi(url => {
    if (url.pathname === '/api/services') return json({ data: [current()] })
    if (url.pathname === '/api/availability') {
      const selected = url.searchParams.get('date')!
      if (!dateWithinPolicy(selected, policy)) return json({ code: 'BOOKING_DATE_OUT_OF_RANGE', message: 'Escolha outra data.', policy }, 422)
      return json({ data: availability(selected, [540, 600], Math.ceil(current().durationMinutes / 30) * 30) })
    }
    if (url.pathname === '/api/bookings') return json({ data: {
      ...confirmation, serviceName: current().name, priceCents: current().priceCents,
      durationMinutes: Math.ceil(current().durationMinutes / 30) * 30,
      endsAtLocal: `${date}T${current().durationMinutes === 65 ? '10:30' : '10:00'}:00.000-03:00`,
    } }, 201)
  })
  open()
  await review()
  changed = true
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain(word)
  expect(screen.getByRole('alert').textContent).toContain('Seus dados foram mantidos')
  expect(postCount(mock)).toBe(0)
  expect(screen.queryByRole('button', { name: 'Confirmar agendamento' })).toBeNull()
  continueStep()
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  continueStep()
  expect((screen.getByLabelText('Nome completo') as HTMLInputElement).value).toBe('Cliente Exemplo')
  expect((screen.getByLabelText('Telefone') as HTMLInputElement).value).toBe('(71) 99999-9999')
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
  expect(postCount(mock)).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  await screen.findByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })
  expect(postCount(mock)).toBe(1)
  const sent = JSON.parse(String(mock.mock.calls.find(([url]) => url.endsWith('/api/bookings'))![1]!.body))
  expect(sent.reviewedServices).toEqual([{ id: service.id, name: current().name, priceCents: current().priceCents, durationMinutes: current().durationMinutes }])
})

it('removes an unavailable service and requires another selection instead of reporting an occupied slot', async () => {
  let changed = false
  const mock = mockApi(url => url.pathname === '/api/services' ? json({ data: changed ? [] : [service] }) : undefined)
  open()
  await review()
  changed = true
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain('não está mais disponível')
  expect(screen.getByRole('alert').textContent).not.toContain('horário acabou')
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
  expect(postCount(mock)).toBe(0)
})

it('handles a transactional offer rejection without resending, then sends only the newly reviewed values', async () => {
  let changed = false
  const updated = { ...service, priceCents: 5000 }
  const mock = mockApi(url => {
    if (url.pathname === '/api/services') return json({ data: [changed ? updated : service] })
    if (url.pathname === '/api/bookings') {
      if (!changed) {
        changed = true
        return json({ code: 'BOOKING_OFFER_CHANGED', message: 'Revise a oferta.' }, 409)
      }
      return json({ data: { ...confirmation, serviceName: service.name, priceCents: 5000 } }, 201)
    }
  })
  open()
  await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain('preço de')
  expect(postCount(mock)).toBe(1)
  continueStep()
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  continueStep()
  expect((screen.getByLabelText('Nome completo') as HTMLInputElement).value).toBe('Cliente Exemplo')
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  await screen.findByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })
  const sent = mock.mock.calls.filter(([url]) => url.endsWith('/api/bookings')).map(([, init]) => JSON.parse(String(init!.body)))
  expect(sent.map(input => input.reviewedServices[0].priceCents)).toEqual([4500, 5000])
})

it('never resends after an offer rejection followed by a failed catalogue reload', async () => {
  let rejected = false
  const mock = mockApi(url => {
    if (url.pathname === '/api/services' && rejected) throw new TypeError('network')
    if (url.pathname === '/api/bookings') {
      rejected = true
      return json({ code: 'BOOKING_OFFER_CHANGED' }, 409)
    }
  })
  open()
  await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  await screen.findByRole('button', { name: 'Atualizar serviços' })
  expect(postCount(mock)).toBe(1)
  expect(screen.queryByRole('button', { name: 'Confirmar agendamento' })).toBeNull()
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
})


it('treats an inconsistent 201 offer as an uncertain outcome instead of accepting a different price', async () => {
  const mock = mockApi(url => url.pathname === '/api/bookings' ? json({ data: { ...confirmation, priceCents: 5000 } }, 201) : undefined)
  open()
  await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain('pode ter sido criada')
  expect(postCount(mock)).toBe(1)
  expect((screen.getByRole('button', { name: 'Confirmar agendamento' }) as HTMLButtonElement).disabled).toBe(true)
  expect(screen.queryByRole('heading', { name: 'Seu agendamento foi realizado com sucesso!' })).toBeNull()
})
