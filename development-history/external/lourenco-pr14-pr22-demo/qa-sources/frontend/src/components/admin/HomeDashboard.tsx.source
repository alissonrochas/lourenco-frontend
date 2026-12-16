import { useRef, useState, type RefObject } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  CircleCheck,
  Clock,
  Database,
} from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useAdminBookings } from '@/hooks/useAdminBookings'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import {
  adjacentDate,
  bookingState,
  summarizeBookings,
  type BookingState,
} from '@/lib/adminBooking'
import { formatDate, formatPrice, todayInSaoPaulo } from '@/lib/booking'
import { shortDate } from '@/lib/dateLabels'
import { BookingList } from './BookingList'
import { DatePicker } from './DatePicker'

/** The chosen day and the one before it, which its revenue is compared with. */
const period = (date: string) => ({
  from: adjacentDate(date, -1) ?? date,
  to: date,
  page: 1,
  perPage: 100,
})
const filters: { value: BookingState | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'completed', label: 'Concluídos' },
  { value: 'cancelled', label: 'Cancelados' },
]
const visibleRows = 4

export function HomeDashboard({
  name,
  date,
  titleRef,
  onDate,
  onAgenda,
  onDenied,
}: {
  name: string | null
  date: string
  titleRef: RefObject<HTMLHeadingElement | null>
  onDate: (date: string) => void
  onAgenda: () => void
  onDenied: (error: unknown) => void
}) {
  const flow = useAdminBookings(onDenied, period(date))
  const wait = useRetryCountdown(flow.listRetryAt)
  const [filter, setFilter] = useState<BookingState | 'all'>('all')
  const agendaTitle = useRef<HTMLHeadingElement>(null)
  const isToday = date === todayInSaoPaulo()
  const loaded = flow.data?.data
  const bookings = loaded?.filter((booking) => booking.localDate === date) ?? []
  const day = summarizeBookings(bookings)
  const previous = summarizeBookings(
    loaded?.filter((booking) => booking.localDate !== date) ?? [],
  )
  const counts = { all: bookings.length, ...day }
  const shown = bookings.filter((booking) => filter === 'all' || bookingState(booking) === filter)
  const change = previous.revenueCents
    ? Math.round((day.revenueCents / previous.revenueCents - 1) * 100)
    : null
  const comparison =
    change === null
      ? `Sem receita ${isToday ? 'ontem' : 'no dia anterior'}`
      : `em relação ${isToday ? 'a ontem' : 'ao dia anterior'}`
  const count = (value: number) => (loaded ? value : '–')

  function choose(next: string) {
    if (!flow.refresh(period(next))) return
    setFilter('all')
    onDate(next)
  }

  return (
    <div className="home">
      <header className="home-heading">
        <p className="home-context">Área administrativa</p>
        <h2 ref={titleRef} tabIndex={-1}>
          {name ? `Olá, ${name}.` : 'Olá!'}
        </h2>
        <DatePicker
          label="Dia exibido"
          text={shortDate(date)}
          value={date}
          disabled={flow.pending || wait > 0}
          onChange={choose}
        />
        <p>Gerencie sua agenda, serviços e atendimentos.</p>
      </header>

      <ul className="home-stats" aria-label="Resumo do dia" aria-busy={flow.loading}>
        <li>
          <button type="button" className="home-stat home-stat-main" onClick={onAgenda}>
            <Calendar aria-hidden="true" />
            <span>Agendamentos</span>
            <span>
              <strong>{count(day.pending + day.completed)}</strong>{' '}
              <small>{isToday ? 'hoje' : 'no dia'}</small>
            </span>
            <ChevronRight aria-hidden="true" />
          </button>
        </li>
        <li className="home-stat">
          <CircleCheck aria-hidden="true" />
          <span>Concluídos</span>
          <strong>{count(day.completed)}</strong>
        </li>
        <li className="home-stat">
          <Clock aria-hidden="true" />
          <span>Pendentes</span>
          <strong>{count(day.pending)}</strong>
        </li>
      </ul>

      <section className="home-agenda" aria-labelledby="home-agenda-title">
        <header>
          <Calendar aria-hidden="true" />
          <h3 id="home-agenda-title" ref={agendaTitle} tabIndex={-1}>
            {isToday ? 'Agenda de Hoje' : `Agenda de ${formatDate(date).slice(0, 5)}`}
          </h3>
          <Button type="button" variant="ghost" size="sm" onClick={onAgenda}>
            Ver agenda
            <ChevronRight aria-hidden="true" />
          </Button>
        </header>
        <div className="home-filters" role="group" aria-label="Filtrar agenda">
          {filters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label} ({count(counts[value])})
            </button>
          ))}
        </div>
        <Feedback message={flow.loadError} error />
        {flow.loading && <p role="status">Carregando reservas…</p>}
        {loaded && !shown.length && (
          <p className="home-empty">
            {bookings.length
              ? 'Nenhuma reserva neste filtro.'
              : 'Nenhuma reserva neste dia. As novas reservas aparecem aqui ao abrir ou atualizar o painel.'}
          </p>
        )}
        {shown.slice(0, visibleRows).some((booking) => bookingState(booking) === 'pending') && (
          <p className="booking-swipe-hint">
            Arraste para a direita para concluir ou para a esquerda para cancelar.
          </p>
        )}
        <BookingList
          flow={flow}
          bookings={shown.slice(0, visibleRows)}
          label="Reservas do dia"
          fallbackFocus={agendaTitle}
        />
        {(flow.loadError || flow.needsRefresh) && (
          <Button
            type="button"
            variant="outline"
            disabled={flow.pending || flow.loading || wait > 0}
            onClick={() => flow.refresh()}
          >
            {wait ? `Aguarde ${wait}s para atualizar` : 'Atualizar lista'}
          </Button>
        )}
        <Button type="button" variant="secondary" className="home-all" onClick={onAgenda}>
          <Calendar aria-hidden="true" />
          Ver agenda completa
          <ChevronRight aria-hidden="true" />
        </Button>
      </section>

      <section className="home-revenue" aria-label="Receita">
        <Database aria-hidden="true" />
        <div>
          <h3>Receita do dia</h3>
          <strong>{loaded ? formatPrice(day.revenueCents) : '–'}</strong>
        </div>
        {loaded && (
          <div className="home-revenue-change">
            {change !== null && (
              <span data-trend={change < 0 ? 'down' : 'up'}>
                {change !== 0 &&
                  (change < 0 ? (
                    <ArrowDownRight aria-hidden="true" />
                  ) : (
                    <ArrowUpRight aria-hidden="true" />
                  ))}
                {change > 0 ? '+' : ''}
                {change}%
              </span>
            )}
            <p>{comparison}</p>
          </div>
        )}
      </section>
    </div>
  )
}
