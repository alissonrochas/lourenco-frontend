import type { ServiceIconName } from './serviceIcon'

export const BOOKING_TIMEZONE = 'America/Sao_Paulo'
export type PublicService = {
  id: number
  name: string
  description: string | null
  /** Missing or null when no icon was chosen. */
  icon?: ServiceIconName | null
  priceCents: number
  durationMinutes: number
  isActive: boolean
  createdAt: string
  updatedAt: string | null
}
export type AvailabilitySlot = {
  startsAtMinute: number
  endsAtMinute: number
  startsAtLocal: string
  endsAtLocal: string
  startsAtUtc: string
  endsAtUtc: string
  startOffsetMinutes: number
  endOffsetMinutes: number
}
export type BookingPolicy = {
  minDate: string
  maxDate: string
  timezone: typeof BOOKING_TIMEZONE
}
export function readBookingPolicy(value: unknown): BookingPolicy | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const p = value as Record<string, unknown>
  if (!isLocalDate(p.minDate) || !isLocalDate(p.maxDate) || p.minDate > p.maxDate || p.timezone !== BOOKING_TIMEZONE) return null
  return { minDate: p.minDate, maxDate: p.maxDate, timezone: BOOKING_TIMEZONE }
}
export function dateWithinPolicy(date: string, policy: BookingPolicy) {
  return isLocalDate(date) && date >= policy.minDate && date <= policy.maxDate
}
export type Availability = {
  localDate: string
  weekday: number
  timezone: typeof BOOKING_TIMEZONE
  /** Start times are offered every 30 minutes. */
  slotDurationMinutes: 30
  /** What the chosen services take, in whole slots. */
  durationMinutes: number
  policy: BookingPolicy
  slots: AvailabilitySlot[]
}
export type ReviewedService = Pick<PublicService, 'id' | 'name' | 'priceCents' | 'durationMinutes'>
export type BookingInput = {
  reviewedServices: ReviewedService[]
  serviceIds: number[]
  localDate: string
  startsAtMinute: number
  name: string
  phone: string
}
export type BookingConfirmation = {
  id: number
  serviceName: string
  priceCents: number
  localDate: string
  startsAtMinute: number
  startsAtLocal: string
  endsAtLocal: string
  timezone: typeof BOOKING_TIMEZONE
  durationMinutes: number
  status: 'confirmed'
}
export const MAX_BOOKING_SERVICES = 10
export function todayInSaoPaulo() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: BOOKING_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = (type: string) =>
    parts.find((part) => part.type === type)!.value
  return `${value('year')}-${value('month')}-${value('day')}`
}
export function isLocalDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return (
    year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
  )
}
export const formatDate = (value: string) =>
  value.split('-').reverse().join('/')
/** Bookings start every 30 minutes from the opening time, which follows a ten-minute grid. */
export const isStartMinute = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 1410 && Number(value) % 10 === 0
/** Bookings take one or more whole slots of 30 minutes. */
export const isBookingDuration = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 30 && Number(value) <= 1440 && Number(value) % 30 === 0
export const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
export const formatPrice = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    cents / 100,
  )
export const phoneDigits = (phone: string) => phone.replace(/\D/g, '')
export function isValidPhone(phone: string) {
  const { length } = phoneDigits(phone)
  return (
    phone.trim().length <= 30 &&
    /^[0-9()+\-\s]+$/.test(phone) &&
    length >= 10 &&
    length <= 15
  )
}
/** In the order of the fields. */
export function contactError(name: string, phone: string) {
  if (!isValidPhone(phone))
    return 'Informe um telefone válido com 10 a 15 dígitos.'
  if (name.trim().length < 2 || name.trim().length > 120)
    return 'Informe um nome com 2 a 120 caracteres.'
  return null
}
