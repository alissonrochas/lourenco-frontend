import { validWeekly, validExceptions, type DayPatch, type ExceptionInput, type WeeklySchedule } from './adminSchedule'
import { isAdminService, type ServiceInput } from './adminService'
import { bookingState, isAdminBooking, type AdminBooking, type BookingFilters, type BookingState, type AdminBookingList } from './adminBooking'
import { readBookingPolicy, dateWithinPolicy, type BookingPolicy, BOOKING_TIMEZONE, isBookingDuration, isLocalDate, isStartMinute, type PublicService, type Availability, type BookingInput, type BookingConfirmation } from './booking'

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? ''

type ApiPayload = {
  code?: string
  policy?: unknown
  message?: string
  errors?: Record<string, string[]> | Array<{ message: string }>
}

export type AdminUser = {
  id: number
  fullName: string | null
  email: string
  role: 'admin'
  setupCompleted?: boolean
}

export type AdminCustomer = { id: number; name: string; phone: string }
function isAdminCustomer(value: unknown): value is AdminCustomer {
  if (!value || typeof value !== 'object') return false
  const customer = value as AdminCustomer
  return (
    Number.isSafeInteger(customer.id) &&
    typeof customer.name === 'string' &&
    typeof customer.phone === 'string'
  )
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly retryAfterSeconds?: number

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export class BookingDateOutOfRangeError extends ApiError {
  readonly policy: BookingPolicy
  constructor(policy: BookingPolicy) {
    super('A data escolhida não está mais disponível para agendamento. Escolha outra data.', 422, 'BOOKING_DATE_OUT_OF_RANGE')
    this.policy = policy
  }
}
export const BOOKING_REFUSED_MESSAGE = 'Não foi possível concluir a reserva pelo site. Entre em contato com a barbearia.'
export class PublicBookingNotAcceptedError extends ApiError {
  constructor() { super(BOOKING_REFUSED_MESSAGE, 422, 'PUBLIC_BOOKING_NOT_ACCEPTED') }
}
function publicBookingError(response: Response, payload: ApiPayload, date: string, fallback: string) {
  const validMessage = typeof payload.message === 'string' && payload.message.trim().length > 0
  if (payload.code === 'BOOKING_DATE_OUT_OF_RANGE' && response.status === 422) {
    const policy = readBookingPolicy(payload.policy)
    if (validMessage && policy && !dateWithinPolicy(date, policy)) return new BookingDateOutOfRangeError(policy)
    return new ApiError('Não foi possível validar os limites de datas. Atualize os horários antes de continuar.', 422, 'INVALID_BOOKING_POLICY')
  }
  if (payload.code === 'PUBLIC_BOOKING_NOT_ACCEPTED' && response.status === 422) {
    if (validMessage) return new PublicBookingNotAcceptedError()
    return new ApiError('Resposta de reserva inválida. Atualize a página antes de tentar novamente.', 422, 'INVALID_BOOKING_RESPONSE')
  }
  // Public reads/writes never trust arbitrary JSON types as codes or messages.
  return apiError(response, {
    code: typeof payload.code === 'string' ? payload.code : undefined,
    message: typeof payload.message === 'string' ? payload.message : undefined,
  }, fallback)
}

export function isSessionDenied(error: unknown) {
  return error instanceof ApiError && (
    error.status === 401 || (error.status === 403 && error.code !== 'E_BAD_CSRF_TOKEN')
  )
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Erro inesperado.'
}

async function readPayload(response: Response): Promise<ApiPayload> {
  try {
    const payload: unknown = await response.json()
    return payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  } catch {
    return {}
  }
}

function apiError(response: Response, payload: ApiPayload, fallback: string) {
  let message = fallback
  let retryAfterSeconds: number | undefined
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After')
    const numeric = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : NaN
    const date = retryAfter ? Date.parse(retryAfter) : NaN
    retryAfterSeconds = Number.isFinite(numeric) ? numeric : Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : 60
    message = retryAfter
      ? `Muitas tentativas. Tente novamente em ${retryAfterSeconds} segundos.`
      : 'Muitas tentativas. Aguarde antes de tentar novamente.'
  } else if (response.status === 419 || (response.status === 403 && payload.code === 'E_BAD_CSRF_TOKEN')) {
    message = 'Sessão CSRF expirada. Atualize a página e tente novamente.'
  } else if (response.status === 401) {
    message = payload.message || 'Credenciais inválidas ou sessão expirada.'
  } else {
    const validationError = Array.isArray(payload.errors)
      ? payload.errors[0]?.message
      : payload.errors && Object.values(payload.errors)[0]?.[0]
    message = validationError || payload.message || fallback
  }
  return new ApiError(message, response.status, payload.code, retryAfterSeconds)
}

function xsrfToken() {
  const cookie = document.cookie.split(/;\s*/).find((item) => item.startsWith('XSRF-TOKEN='))
  try {
    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : undefined
  } catch {
    return undefined
  }
}

let csrfRequest: Promise<void> | null = null

async function primeCsrf() {
  // Share only an in-flight bootstrap, never cache a session token or a failed response.
  if (!csrfRequest) {
    csrfRequest = (async () => {
      const response = await fetch(`${API_URL}/api/csrf`, { credentials: 'include' })
      if (!response.ok) {
        throw apiError(response, await readPayload(response), 'Não foi possível preparar a proteção CSRF.')
      }
    })().finally(() => { csrfRequest = null })
  }
  return csrfRequest
}

export async function apiFetch(path: string, init: RequestInit = {}, onDispatch?: () => void) {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    let token = xsrfToken()
    if (!token) {
      await primeCsrf()
      token = xsrfToken()
    }
    if (!token) {
      throw new Error('Não foi possível preparar a proteção CSRF. Atualize a página e tente novamente.')
    }
    headers.set('X-XSRF-TOKEN', token)
  } else {
    // Session reads must not depend on a readable CSRF cookie or forward its token.
    headers.delete('X-XSRF-TOKEN')
  }

  init.signal?.throwIfAborted()
  onDispatch?.()
  return fetch(`${API_URL}${path}`, { ...init, method, headers, credentials: 'include' })
}

async function requestJson<T>(path: string, fallback: string, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, init)
  const payload = await readPayload(response)
  if (!response.ok) throw apiError(response, payload, fallback)
  return payload as T
}

const jsonBody = (data: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export async function submitCustomer(name: string, phone: string) {
  const payload = await requestJson<ApiPayload>(
    '/api/customers', 'Não foi possível cadastrar o cliente.', jsonBody({ name, phone }),
  )
  return payload.message || 'Solicitação recebida.'
}

function adminUser(payload: { user?: AdminUser }) {
  if (!payload.user || payload.user.role !== 'admin') {
    throw new Error('Não foi possível confirmar a sessão administrativa.')
  }
  return payload.user
}

export async function getAdminSession(signal?: AbortSignal) {
  const payload = await requestJson<{ user?: AdminUser }>(
    '/api/admin/me', 'Não foi possível verificar a sessão.', { signal },
  )
  return adminUser(payload)
}

export async function loginAdmin(email: string, password: string) {
  const payload = await requestJson<{ user?: AdminUser }>(
    '/api/admin/login', 'Credenciais inválidas.', jsonBody({ email, password }),
  )
  return adminUser(payload)
}

export async function logoutAdmin() {
  await requestJson('/api/admin/logout', 'Não foi possível sair da gestão.', { method: 'POST' })
}

export async function completeAdminSetup(signal?: AbortSignal) {
  const payload = await requestJson<{ user?: AdminUser }>(
    '/api/admin/setup/complete', 'Não foi possível concluir a configuração.', { method: 'POST', signal },
  )
  return adminUser(payload)
}

export async function getPublicServices(signal?: AbortSignal) {
  const payload = await requestJson<{ data: PublicService[] }>(
    '/api/services',
    'Não foi possível carregar os serviços.',
    { signal },
  )
  if (
    !Array.isArray(payload.data) ||
    !payload.data.every(
      (item) =>
        item &&
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.name === 'string' &&
        (item.description === null || typeof item.description === 'string') &&
        Number.isSafeInteger(item.priceCents) &&
        item.priceCents >= 0 &&
        typeof item.isActive === 'boolean' &&
        Number.isInteger(item.durationMinutes) && item.durationMinutes >= 5 && item.durationMinutes <= 480,
    )
  )
    throw new Error('Resposta de serviços inválida. Tente atualizar a lista.')
  return payload.data.filter((item) => item.isActive)
}
export async function getPublicAvailability(
  date: string,
  /** Only times where all of these fit are returned. One 30-minute slot when empty. */
  serviceIds: number[] = [],
  signal?: AbortSignal,
) {
  const services = serviceIds.length ? `&serviceIds=${serviceIds.join(',')}` : ''
  const response = await apiFetch(`/api/availability?date=${encodeURIComponent(date)}${services}`, { signal, cache: 'no-store' })
  const payload = await readPayload(response)
  if (!response.ok) throw publicBookingError(response, payload, date, 'Não foi possível consultar os horários.')
  const data = (payload as { data?: Availability }).data
  const policy = readBookingPolicy(data?.policy)
  if (
    !data ||
    data.localDate !== date ||
    !policy || !dateWithinPolicy(date, policy) ||
    data.timezone !== BOOKING_TIMEZONE ||
    data.slotDurationMinutes !== 30 ||
    !isBookingDuration(data.durationMinutes) ||
    !Array.isArray(data.slots) ||
    data.slots.length > 48 ||
    !data.slots.every(
      (slot) =>
        slot &&
        typeof slot === 'object' &&
        isStartMinute(slot.startsAtMinute) &&
        slot.endsAtMinute === slot.startsAtMinute + data.durationMinutes &&
        typeof slot.startsAtLocal === 'string' &&
        typeof slot.endsAtLocal === 'string' &&
        typeof slot.startsAtUtc === 'string' &&
        typeof slot.endsAtUtc === 'string' &&
        Number.isFinite(slot.startOffsetMinutes) &&
        Number.isFinite(slot.endOffsetMinutes),
    ) ||
    new Set(data.slots.map((slot) => slot.startsAtMinute)).size !==
      data.slots.length
  )
    throw new Error(
      'Resposta de horários inválida. Atualize a disponibilidade.',
    )
  return { localDate: data.localDate, weekday: data.weekday, timezone: data.timezone,
    slotDurationMinutes: data.slotDurationMinutes, durationMinutes: data.durationMinutes, policy: policy!, slots: data.slots.map(slot => ({
      startsAtMinute: slot.startsAtMinute, endsAtMinute: slot.endsAtMinute, startsAtLocal: slot.startsAtLocal,
      endsAtLocal: slot.endsAtLocal, startsAtUtc: slot.startsAtUtc, endsAtUtc: slot.endsAtUtc,
      startOffsetMinutes: slot.startOffsetMinutes, endOffsetMinutes: slot.endOffsetMinutes,
    })) }
}
export class BookingOutcomeUnknownError extends Error {
  constructor() {
    super(
      'Não recebemos uma confirmação. A reserva pode ter sido criada. Não envie novamente: entre em contato com a barbearia para verificar seu agendamento.',
    )
    this.name = 'BookingOutcomeUnknownError'
  }
}
export async function createPublicBooking(
  input: BookingInput,
  signal?: AbortSignal,
) {
  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      '/api/bookings',
      {
        ...jsonBody({
          serviceIds: input.serviceIds,
          reviewedServices: input.reviewedServices,
          localDate: input.localDate,
          startsAtMinute: input.startsAtMinute,
          name: input.name,
          phone: input.phone,
        }),
        signal: signal
          ? AbortSignal.any([signal, timeout.signal])
          : timeout.signal,
      },
      () => {
        dispatched = true
      },
    )
    const payload = await readPayload(response)
    if (!response.ok)
      throw publicBookingError(response, payload, input.localDate, 'Não foi possível confirmar a reserva.')
    const data = (payload as ApiPayload & { data?: BookingConfirmation }).data
    if (
      response.status !== 201 ||
      !data ||
      !Number.isSafeInteger(data.id) ||
      data.id < 1 ||
      data.status !== 'confirmed' ||
      data.localDate !== input.localDate ||
      data.startsAtMinute !== input.startsAtMinute ||
      data.serviceName !== input.reviewedServices.map(item => item.name).join(' + ') ||
      data.priceCents !== input.reviewedServices.reduce((total, item) => total + item.priceCents, 0) ||
      data.durationMinutes !== Math.ceil(input.reviewedServices.reduce((total, item) => total + item.durationMinutes, 0) / 30) * 30 ||
      data.timezone !== BOOKING_TIMEZONE ||
      !isBookingDuration(data.durationMinutes) ||
      !isLocalDate(data.localDate) ||
      !isStartMinute(data.startsAtMinute) ||
      typeof data.serviceName !== 'string' ||
      data.serviceName.trim().length < 2 ||
      !Number.isSafeInteger(data.priceCents) ||
      data.priceCents < 0 ||
      typeof data.startsAtLocal !== 'string' ||
      !data.startsAtLocal.startsWith(`${data.localDate}T`) ||
      typeof data.endsAtLocal !== 'string' ||
      !Number.isFinite(Date.parse(data.startsAtLocal)) ||
      Date.parse(data.endsAtLocal) - Date.parse(data.startsAtLocal) !==
        data.durationMinutes * 60000
    )
      throw new BookingOutcomeUnknownError()
    return data
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (!dispatched)
      throw new Error(
        'Não foi possível preparar o envio. Nenhuma reserva foi enviada. Atualize a página e tente novamente.',
      )
    throw new BookingOutcomeUnknownError()
  } finally {
    clearTimeout(timer)
  }
}

export async function getAdminBookings(
  filters: BookingFilters,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    from: filters.from,
    to: filters.to,
    page: String(filters.page),
    perPage: String(filters.perPage),
  })
  const payload = await requestJson<AdminBookingList>(
    `/api/admin/bookings?${query}`,
    'Não foi possível consultar as reservas.',
    { signal, cache: 'no-store' },
  )
  const meta = payload.meta
  if (
    !Array.isArray(payload.data) ||
    !payload.data.every(isAdminBooking) ||
    !meta ||
    ![meta.page, meta.perPage, meta.total, meta.lastPage].every(
      Number.isSafeInteger,
    ) ||
    meta.page !== filters.page ||
    meta.perPage !== filters.perPage ||
    meta.total < 0 ||
    meta.perPage < 1 ||
    meta.perPage > 100 ||
    meta.lastPage !== Math.max(1, Math.ceil(meta.total / meta.perPage)) ||
    payload.data.length > meta.perPage
  )
    throw new Error('Resposta de reservas inválida. Atualize a consulta.')
  return payload
}
/** Reads every page of a period as one list. */
export async function getAllAdminBookings(
  filters: BookingFilters,
  signal?: AbortSignal,
): Promise<AdminBookingList> {
  const bookings = new Map<number, AdminBooking>()
  for (let page = 1, lastPage = 1; page <= lastPage; page++) {
    const result = await getAdminBookings({ ...filters, page }, signal)
    for (const booking of result.data) bookings.set(booking.id, booking)
    lastPage = result.meta.lastPage
  }
  const data = [...bookings.values()]
  return {
    data,
    meta: { page: 1, perPage: filters.perPage, total: data.length, lastPage: 1 },
  }
}
export class BookingActionUnknownError extends Error {
  constructor() {
    super(
      'Não foi possível confirmar o resultado da ação. Atualize a lista antes de tentar novamente.',
    )
    this.name = 'BookingActionUnknownError'
  }
}
export type BookingAction = 'cancel' | 'complete' | 'reopen'
const resultingState: Record<BookingAction, BookingState> = {
  cancel: 'cancelled',
  complete: 'completed',
  reopen: 'pending',
}
export async function changeAdminBooking(
  id: number,
  action: BookingAction,
  body: { reason?: string } = {},
  signal?: AbortSignal,
) {
  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      `/api/admin/bookings/${id}/${action}`,
      {
        ...jsonBody(body),
        signal: signal
          ? AbortSignal.any([signal, timeout.signal])
          : timeout.signal,
      },
      () => {
        dispatched = true
      },
    )
    const payload = await readPayload(response)
    if (!response.ok)
      throw apiError(response, payload, 'Não foi possível alterar a reserva.')
    const booking = (payload as { data?: unknown }).data
    if (
      response.status !== 200 ||
      !isAdminBooking(booking) ||
      booking.id !== id ||
      bookingState(booking) !== resultingState[action]
    )
      throw new BookingActionUnknownError()
    return booking
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (!dispatched)
      throw new Error(
        'Não foi possível preparar o envio. Atualize a página e tente novamente.',
      )
    throw new BookingActionUnknownError()
  } finally {
    clearTimeout(timer)
  }
}

export async function getAdminCustomers(signal?: AbortSignal) {
  const response = await apiFetch('/api/customers', { signal, cache: 'no-store' })
  if (!response.ok)
    throw apiError(
      response,
      await readPayload(response),
      'Não foi possível consultar os clientes.',
    )
  // This endpoint answers with a plain array.
  const customers: unknown = await response.json().catch(() => null)
  if (!Array.isArray(customers) || !customers.every(isAdminCustomer))
    throw new Error('Resposta de clientes inválida. Atualize a lista.')
  return customers.map(({ id, name, phone }) => ({ id, name, phone }))
}

/** The server may have saved it, so sending it again could repeat it. */
export class AdminCreateUnknownError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminCreateUnknownError'
  }
}
async function createAdminRecord<T>(
  path: string,
  body: object,
  messages: { failed: string; unknown: string },
  isValid: (value: unknown) => value is T,
  signal?: AbortSignal,
) {
  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      path,
      {
        ...jsonBody(body),
        signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
      },
      () => {
        dispatched = true
      },
    )
    const payload = await readPayload(response)
    if (response.status >= 500) throw new AdminCreateUnknownError(messages.unknown)
    if (!response.ok) throw apiError(response, payload, messages.failed)
    const saved = (payload as { data?: unknown }).data
    if (response.status !== 201 || !isValid(saved))
      throw new AdminCreateUnknownError(messages.unknown)
    return saved
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    if (dispatched) throw new AdminCreateUnknownError(messages.unknown)
    throw new Error('Não foi possível preparar o envio. Nada foi salvo. Tente novamente.')
  } finally {
    clearTimeout(timer)
  }
}
export function createAdminCustomer(
  { name, phone }: { name: string; phone: string },
  signal?: AbortSignal,
) {
  return createAdminRecord(
    '/api/admin/customers',
    { name, phone },
    {
      failed: 'Não foi possível cadastrar o cliente.',
      unknown:
        'Resultado não confirmado. O cliente pode ter sido cadastrado. Volte e confira a lista antes de tentar de novo.',
    },
    isAdminCustomer,
    signal,
  )
}
export function createAdminBooking(
  input: { customerId: number; serviceIds: number[]; localDate: string; startsAtMinute: number },
  signal?: AbortSignal,
) {
  return createAdminRecord(
    '/api/admin/bookings',
    input,
    {
      failed: 'Não foi possível criar o agendamento.',
      unknown:
        'Resultado não confirmado. O agendamento pode ter sido criado. Confira a Agenda antes de tentar de novo.',
    },
    (value): value is AdminBooking =>
      isAdminBooking(value) &&
      value.localDate === input.localDate &&
      value.startsAtMinute === input.startsAtMinute,
    signal,
  )
}

export async function getAdminServices(signal?: AbortSignal) {
  const payload = await requestJson<{ data?: unknown }>(
    '/api/admin/services',
    'Não foi possível consultar os serviços.',
    { signal, cache: 'no-store' },
  )
  if (
    !Array.isArray(payload.data) ||
    !payload.data.every(isAdminService) ||
    new Set(payload.data.map((s) => s.id)).size !== payload.data.length
  )
    throw new Error('Resposta de serviços inválida. Atualize a lista.')
  return payload.data
}
export class ServiceOutcomeUnknownError extends Error {
  constructor(action = 'salvo') {
    super(
      `Resultado não confirmado. O serviço pode ter sido ${action}. Atualize a lista e confira os dados antes de uma nova operação; não há reenvio automático.`,
    )
    this.name = 'ServiceOutcomeUnknownError'
  }
}
export async function saveAdminService(
  id: number | null,
  input: Partial<ServiceInput>,
  signal?: AbortSignal,
) {
  const body: Partial<ServiceInput> = {}
  // Never serialize the model, ID, timestamps or arbitrary caller fields.
  for (const key of [
    'name',
    'icon',
    'description',
    'priceCents',
    'durationMinutes',
    'isActive',
  ] as const) {
    if (Object.hasOwn(input, key)) Object.assign(body, { [key]: input[key] })
  }
  const timeout = new AbortController(),
    timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      id === null ? '/api/admin/services' : `/api/admin/services/${id}`,
      {
        ...jsonBody(body),
        method: id === null ? 'POST' : 'PATCH',
        signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
      },
      () => {
        dispatched = true
      },
    )
    const payload = await readPayload(response)
    if (!response.ok) throw apiError(response, payload, 'Não foi possível salvar o serviço.')
    const service = (payload as { data?: unknown }).data
    if (
      response.status !== (id === null ? 201 : 200) ||
      !isAdminService(service) ||
      (id !== null && service.id !== id)
    )
      throw new ServiceOutcomeUnknownError()
    return service
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    if (dispatched) throw new ServiceOutcomeUnknownError()
    throw new Error(
      'Não foi possível preparar o envio. Nenhum serviço foi enviado. Atualize a página e tente novamente.',
    )
  } finally {
    clearTimeout(timer)
  }
}
/** The server refuses with 409 when the service has bookings. */
export async function deleteAdminService(id: number, signal?: AbortSignal) {
  const timeout = new AbortController(),
    timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      `/api/admin/services/${id}`,
      {
        method: 'DELETE',
        signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
        headers: { Accept: 'application/json' },
      },
      () => {
        dispatched = true
      },
    )
    if (!response.ok)
      throw apiError(response, await readPayload(response), 'Não foi possível excluir o serviço.')
    if (response.status !== 204) throw new ServiceOutcomeUnknownError('excluído')
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    if (dispatched) throw new ServiceOutcomeUnknownError('excluído')
    throw new Error(
      'Não foi possível preparar o envio. Nada foi excluído. Atualize a página e tente novamente.',
    )
  } finally {
    clearTimeout(timer)
  }
}

export class ScheduleOutcomeUnknownError extends Error {
  constructor() {
    super(
      'Resultado não confirmado. A configuração pode ter sido salva. Recarregue o calendário antes de outra operação.',
    )
    this.name = 'ScheduleOutcomeUnknownError'
  }
}
const validTag = (tag: string | null): tag is string => !!tag && /^"[a-f0-9]{64}"$/.test(tag)
async function readSchedule<T>(
  path: string,
  validate: (value: unknown) => value is T,
  signal?: AbortSignal,
) {
  const response = await apiFetch(path, { signal, cache: 'no-store' })
  const payload = await readPayload(response)
  if (!response.ok) throw apiError(response, payload, 'Não foi possível consultar o calendário.')
  const data = (payload as { data?: unknown }).data,
    tag = response.headers.get('ETag')
  if (!validate(data) || !validTag(tag))
    throw new Error(
      'Resposta ou revisão de calendário inválida. Recarregue; se persistir, contate o suporte.',
    )
  return { data, tag }
}
export const getWeeklySchedule = (signal?: AbortSignal) =>
  readSchedule('/api/admin/booking-settings', validWeekly, signal)
export const getDateExceptions = (date: string, signal?: AbortSignal) =>
  readSchedule(
    `/api/admin/calendar-exceptions?${new URLSearchParams({ from: date, to: date })}`,
    (value): value is import('./adminSchedule').DateExceptions => validExceptions(value, date),
    signal,
  )
export async function saveSchedule(
  kind: 'weekly' | 'date',
  input: DayPatch | DayPatch[] | ExceptionInput,
  tag: string,
  signal?: AbortSignal,
) {
  if (!validTag(tag)) throw new Error('Recarregue a revisão do calendário antes de salvar.')
  const timeout = new AbortController(),
    timer = setTimeout(() => timeout.abort(), 20000)
  let dispatched = false
  try {
    const response = await apiFetch(
      kind === 'weekly' ? '/api/admin/booking-settings' : '/api/admin/calendar-exceptions',
      {
        ...jsonBody(kind === 'weekly' ? { days: Array.isArray(input) ? input : [input] } : input),
        method: kind === 'weekly' ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'If-Match': tag },
        signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
      },
      () => {
        dispatched = true
      },
    )
    const payload = await readPayload(response)
    if (!response.ok) throw apiError(response, payload, 'Não foi possível salvar o calendário.')
    const data = (payload as { data?: unknown }).data,
      nextTag = response.headers.get('ETag')
    if (
      response.status !== 200 ||
      !validTag(nextTag) ||
      (kind === 'weekly'
        ? !validWeekly(data)
        : !validExceptions(data, (input as ExceptionInput).localDate))
    )
      throw new ScheduleOutcomeUnknownError()
    return { data, tag: nextTag }
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    if (dispatched) throw new ScheduleOutcomeUnknownError()
    throw failure
  } finally {
    clearTimeout(timer)
  }
}

/** Saves several weekdays atomically and returns the revision for the next write. */
export async function saveWeeklyDays(days: DayPatch[], tag: string, signal?: AbortSignal) {
  // saveSchedule already validated the weekly response.
  return (await saveSchedule('weekly', days, tag, signal)) as { data: WeeklySchedule; tag: string }
}
