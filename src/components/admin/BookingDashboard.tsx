import { useRef } from 'react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useAdminBookings } from '@/hooks/useAdminBookings'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { summarizeBookings, type AdminBooking } from '@/lib/adminBooking'
import { longDate, monthLabel } from '@/lib/dateLabels'
import { BookingList } from './BookingList'
import { DatePicker } from './DatePicker'
import { DayStrip } from '@/components/DayStrip'

const period = (date: string) => ({ from: date, to: date, page: 1, perPage: 100 })
const plural = (value: number, word: string) => `${value} ${word}${value === 1 ? '' : 's'}`
/** As on Início, cancelled bookings are counted on their own. */
function total(bookings: AdminBooking[]) {
  if (!bookings.length) return 'Nenhuma reserva neste dia.'
  const { pending, completed, cancelled } = summarizeBookings(bookings)
  const active = plural(pending + completed, 'reserva')
  return cancelled ? `${active} · ${plural(cancelled, 'cancelada')}` : active
}

/** Every booking of one day. Choosing the same day again updates the list. */
export function BookingDashboard({
  date,
  onDate,
  onDenied,
}: {
  date: string
  onDate: (date: string) => void
  onDenied: (error: unknown) => void
}) {
  const flow = useAdminBookings(onDenied, period(date))
  const wait = useRetryCountdown(flow.listRetryAt)
  const dayTitle = useRef<HTMLHeadingElement>(null)
  const blocked = flow.pending || wait > 0
  const bookings = flow.data?.data

  function choose(next: string) {
    if (flow.refresh(period(next))) onDate(next)
  }

  return (
    <section className="day-agenda" aria-labelledby="agenda-title">
      <header className="day-agenda-heading">
        <h3 id="agenda-title" className="panel-title">
          Agenda
        </h3>
        <DatePicker
          label="Escolher data"
          text={monthLabel(date)}
          value={date}
          disabled={blocked}
          onChange={choose}
        />
      </header>
      <DayStrip date={date} disabled={blocked} onChoose={choose} />
      <div className="day-agenda-day">
        <h4 ref={dayTitle} tabIndex={-1}>
          {longDate(date)}
        </h4>
        <p role="status">
          {flow.loading ? 'Carregando reservas…' : bookings && total(bookings)}
        </p>
      </div>
      <Feedback message={flow.loadError} error />
      <BookingList
        flow={flow}
        bookings={bookings ?? []}
        label="Reservas do dia"
        fallbackFocus={dayTitle}
      />
      {(flow.loadError || flow.needsRefresh) && (
        <Button
          type="button"
          variant="outline"
          disabled={blocked || flow.loading}
          onClick={() => flow.refresh()}
        >
          {wait ? `Aguarde ${wait}s para atualizar` : 'Atualizar lista'}
        </Button>
      )}
    </section>
  )
}
