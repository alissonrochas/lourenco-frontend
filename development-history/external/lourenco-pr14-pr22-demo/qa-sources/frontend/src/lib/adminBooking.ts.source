import { isBookingDuration, isLocalDate, isStartMinute, type BookingConfirmation } from './booking'

export type AdminBooking = Omit<BookingConfirmation, 'status'> & {
  status: 'confirmed' | 'cancelled'
  completedAtUtc: number | null
  customer: { name: string; phone: string }
  cancellation: {
    cancelledAtUtc: number
    cancelledByUserId: number
    reason: string
  } | null
}
export type BookingFilters = {
  from: string
  to: string
  page: number
  perPage: number
}
export type AdminBookingList = {
  data: AdminBooking[]
  meta: { page: number; perPage: number; total: number; lastPage: number }
}
function monthDays(year: number) {
  return [
    31,
    year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
}
export function adjacentDate(value: string, direction: -1 | 1) {
  if (!isLocalDate(value)) return null
  let [year, month, day] = value.split('-').map(Number)
  day += direction
  if (day < 1) {
    month--
    if (month < 1) {
      year--
      month = 12
    }
    if (year < 1) return null
    day = monthDays(year)[month - 1]
  }
  if (day > monthDays(year)[month - 1]) {
    day = 1
    month++
    if (month > 12) {
      year++
      month = 1
    }
  }
  return year > 9999
    ? null
    : `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
/** Every day of the month of a date, with ten more on each side when they exist. */
export function daysAroundMonth(date: string) {
  const month = date.slice(0, 7)
  let first = `${month}-01`
  for (let before = 0; before < 10; before++) first = adjacentDate(first, -1) ?? first
  const days: string[] = []
  let day: string | null = first
  for (let after = 0; day && after < 10; day = adjacentDate(day, 1)) {
    days.push(day)
    if (day.slice(0, 7) > month) after++
  }
  return days
}
/** The whole month of a date, as one query. */
export function monthPeriod(date: string): BookingFilters {
  const month = date.slice(0, 7)
  const last = monthDays(Number(date.slice(0, 4)))[Number(date.slice(5, 7)) - 1]
  return { from: `${month}-01`, to: `${month}-${last}`, page: 1, perPage: 100 }
}
export type BookingState = 'pending' | 'completed' | 'cancelled'
export function bookingState(booking: AdminBooking): BookingState {
  if (booking.status === 'cancelled') return 'cancelled'
  return booking.completedAtUtc === null ? 'pending' : 'completed'
}
/** Cancelled bookings are only counted on their own; revenue comes from completed ones. */
export function summarizeBookings(bookings: AdminBooking[]) {
  const summary = { pending: 0, completed: 0, cancelled: 0, revenueCents: 0 }
  for (const booking of bookings) {
    const state = bookingState(booking)
    summary[state]++
    if (state === 'completed') summary.revenueCents += booking.priceCents
  }
  return summary
}
export function isAdminBooking(value: unknown): value is AdminBooking {
  if (!value || typeof value !== 'object') return false
  const b = value as AdminBooking
  return (
    Number.isSafeInteger(b.id) &&
    b.id > 0 &&
    !!b.customer &&
    typeof b.customer.name === 'string' &&
    typeof b.customer.phone === 'string' &&
    typeof b.serviceName === 'string' &&
    Number.isSafeInteger(b.priceCents) &&
    b.priceCents >= 0 &&
    typeof b.localDate === 'string' &&
    isLocalDate(b.localDate) &&
    isStartMinute(b.startsAtMinute) &&
    typeof b.startsAtLocal === 'string' &&
    b.startsAtLocal.startsWith(`${b.localDate}T`) &&
    Number.isFinite(Date.parse(b.startsAtLocal)) &&
    typeof b.endsAtLocal === 'string' &&
    isBookingDuration(b.durationMinutes) &&
    Date.parse(b.endsAtLocal) - Date.parse(b.startsAtLocal) === b.durationMinutes * 60000 &&
    b.timezone === 'America/Sao_Paulo' &&
    ((b.status === 'confirmed' &&
      b.cancellation === null &&
      (b.completedAtUtc === null ||
        (Number.isSafeInteger(b.completedAtUtc) &&
          Number.isFinite(new Date(b.completedAtUtc).getTime())))) ||
      (b.status === 'cancelled' &&
        b.completedAtUtc === null &&
        !!b.cancellation &&
        Number.isSafeInteger(b.cancellation.cancelledAtUtc) &&
        Number.isFinite(new Date(b.cancellation.cancelledAtUtc).getTime()) &&
        Number.isSafeInteger(b.cancellation.cancelledByUserId) &&
        b.cancellation.cancelledByUserId > 0 &&
        typeof b.cancellation.reason === 'string'))
  )
}
