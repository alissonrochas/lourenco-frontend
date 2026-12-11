import { beforeEach, expect, it, vi } from 'vitest'
import {
  adjacentDate,
  bookingState,
  isAdminBooking,
  daysAroundMonth,
  summarizeBookings,
} from './adminBooking'
import { longDate, monthLabel, shortDate } from './dateLabels'
import {
  ApiError,
  BookingActionUnknownError,
  changeAdminBooking,
  getAdminBookings,
  getAllAdminBookings,
  isSessionDenied,
} from './api'
import { booking, day, json, list } from '@/test/adminBookingFixtures'
const filters = { from: day, to: day, page: 1, perPage: 50 }
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=test%3Dtoken; path=/'
})

it('uses Gregorian date arithmetic for leap days, month/year transitions and the 31-day limit', () => {
  expect(adjacentDate('2028-02-28', 1)).toBe('2028-02-29')
  expect(adjacentDate('2028-03-01', -1)).toBe('2028-02-29')
  expect(adjacentDate('2026-12-31', 1)).toBe('2027-01-01')
  expect(adjacentDate('2027-01-01', -1)).toBe('2026-12-31')
  expect(adjacentDate('0001-01-01', -1)).toBeNull()
  expect(adjacentDate('9999-12-31', 1)).toBeNull()
})
it('lists the whole month of a date with ten days on each side', () => {
  const days = daysAroundMonth('2028-02-29')
  expect(days).toHaveLength(49)
  expect([days[0], days[10], days[38], days.at(-1)]).toEqual([
    '2028-01-22',
    '2028-02-01',
    '2028-02-29',
    '2028-03-10',
  ])
  expect(daysAroundMonth('2026-12-01').at(-1)).toBe('2027-01-10')
  expect(daysAroundMonth('9999-12-31').at(-1)).toBe('9999-12-31')
  expect(daysAroundMonth('0001-01-05')[0]).toBe('0001-01-01')
})
it('writes dates in Portuguese without shifting them', () => {
  expect(shortDate('2026-12-01')).toBe('Ter, 01 de Dez')
  expect(longDate('2026-12-01')).toBe('Terça-feira, 01 de Dezembro')
  expect(longDate('2026-12-05')).toBe('Sábado, 05 de Dezembro')
  expect(monthLabel('2026-03-31')).toBe('Março / 2026')
})
it('counts each state and takes revenue only from completed records', () => {
  const completed = { ...booking(12), completedAtUtc: Date.now() }
  const all = [booking(), completed, { ...completed, id: 13 }, booking(14, 'cancelled')]
  expect(all.map(bookingState)).toEqual(['pending', 'completed', 'completed', 'cancelled'])
  expect(summarizeBookings(all)).toEqual({
    pending: 1,
    completed: 2,
    cancelled: 1,
    revenueCents: 9000,
  })
  expect(all.every(isAdminBooking)).toBe(true)
  expect(isAdminBooking({ ...booking(), completedAtUtc: undefined })).toBe(false)
  expect(isAdminBooking({ ...booking(14, 'cancelled'), completedAtUtc: 1 })).toBe(false)
})
it('reads every page of a period once', async () => {
  const mock = vi.fn(async (url: string) => {
    const page = Number(new URL(url, location.origin).searchParams.get('page'))
    return json(list(page === 1 ? [booking(1), booking(2)] : [booking(2), booking(3)], page, 2, 4))
  })
  vi.stubGlobal('fetch', mock)
  const result = await getAllAdminBookings({ ...filters, perPage: 2 })
  expect(result.data.map(({ id }) => id)).toEqual([1, 2, 3])
  expect(result.meta).toEqual({ page: 1, perPage: 2, total: 3, lastPage: 1 })
  expect(mock).toHaveBeenCalledTimes(2)
})
it('reads an explicitly paginated protected URL with cookies and no CSRF preparation', async () => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  const mock = vi.fn().mockResolvedValue(json(list([booking()])))
  vi.stubGlobal('fetch', mock)
  await expect(getAdminBookings(filters)).resolves.toEqual(list([booking()]))
  expect(mock).toHaveBeenCalledTimes(1)
  const [url, init] = mock.mock.calls[0]
  expect(url).toMatch(/\/api\/admin\/bookings\?from=/)
  expect(
    Object.fromEntries(new URL(url, location.origin).searchParams),
  ).toEqual({ from: day, to: day, page: '1', perPage: '50' })
  expect(init.credentials).toBe('include')
  expect(init.cache).toBe('no-store')
  expect(new Headers(init.headers).has('X-XSRF-TOKEN')).toBe(false)
})
it('prepares shared CSRF and sends only reason; accepts the original server audit on idempotent cancellation', async () => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  const first = booking(11, 'cancelled')
  const mock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/api/csrf')) {
      document.cookie = 'XSRF-TOKEN=fresh%3Dtoken; path=/'
      return json({ ok: true })
    }
    expect(init?.credentials).toBe('include')
    expect(new Headers(init?.headers).get('X-XSRF-TOKEN')).toBe('fresh=token')
    expect(JSON.parse(init?.body as string)).toEqual({ reason: 'Outro motivo' })
    return json({ data: first })
  })
  vi.stubGlobal('fetch', mock)
  const result = await changeAdminBooking(11, 'cancel', { reason: 'Outro motivo' })
  expect(result.cancellation).toEqual(first.cancellation)
  expect(
    mock.mock.calls.filter(([url]) => url.endsWith('/cancel')),
  ).toHaveLength(1)
})
it.each([401, 403, 404, 409, 422, 429, 503])(
  'preserves HTTP %s without retrying cancellation',
  async (status) => {
    const mock = vi.fn().mockResolvedValue(json({}, status))
    vi.stubGlobal('fetch', mock)
    await expect(changeAdminBooking(11, 'cancel', { reason: 'Motivo' })).rejects.toMatchObject({
      status,
    })
    expect(mock).toHaveBeenCalledTimes(1)
  },
)
it('never confuses CSRF denial with loss of administrative permission', () => {
  expect(isSessionDenied(new ApiError('CSRF', 403, 'E_BAD_CSRF_TOKEN'))).toBe(
    false,
  )
  expect(isSessionDenied(new ApiError('Sem permissão', 403))).toBe(true)
  expect(isSessionDenied(new ApiError('Sessão expirada', 401))).toBe(true)
})
it.each([
  { data: {}, meta: {} },
  {
    data: [booking()],
    meta: { page: 1, perPage: 1000, total: 1, lastPage: 1 },
  },
  { data: [booking()], meta: { page: 1, perPage: 50, total: 1, lastPage: 7 } },
])(
  'rejects an unexpected list contract instead of displaying private garbage',
  async (payload) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(payload)))
    await expect(getAdminBookings(filters)).rejects.toThrow(
      'Resposta de reservas inválida',
    )
  },
)
it.each(['network', 'wrong-id', 'confirmed', 'malformed'])(
  'requires reconciliation after %s cancellation outcome without retry',
  async (mode) => {
    const mock = vi
      .fn()
      .mockImplementation(() =>
        mode === 'network'
          ? Promise.reject(new TypeError('Offline'))
          : Promise.resolve(
              json({
                data:
                  mode === 'malformed'
                    ? {}
                    : booking(
                        mode === 'wrong-id' ? 99 : 11,
                        mode === 'confirmed' ? 'confirmed' : 'cancelled',
                      ),
              }),
            ),
      )
    vi.stubGlobal('fetch', mock)
    await expect(changeAdminBooking(11, 'cancel', { reason: 'Motivo' })).rejects.toBeInstanceOf(
      BookingActionUnknownError,
    )
    expect(mock).toHaveBeenCalledTimes(1)
  },
)
