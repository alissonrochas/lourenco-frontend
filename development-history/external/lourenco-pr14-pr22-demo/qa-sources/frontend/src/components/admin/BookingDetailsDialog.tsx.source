import { useRef, type RefObject } from 'react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useModalDialog } from '@/hooks/useModalDialog'
import { bookingState, type AdminBooking } from '@/lib/adminBooking'
import { BOOKING_TIMEZONE, formatDate, formatPrice, formatTime } from '@/lib/booking'
import { BookingStateBadge } from './BookingStateBadge'

const formatInstant = (instant: number) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: BOOKING_TIMEZONE,
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(instant))

/** Every detail of a booking, with the same actions as the swipes. */
export function BookingDetailsDialog({
  booking,
  blocked,
  error,
  onClose,
  onComplete,
  onReopen,
  onCancel,
  triggerFocus,
  fallbackFocus,
}: {
  booking: AdminBooking
  blocked: boolean
  error: string | null
  onClose: () => void
  onComplete: () => void
  onReopen: () => void
  onCancel: () => void
  triggerFocus: RefObject<HTMLElement | null>
  fallbackFocus: RefObject<HTMLElement | null>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog, triggerFocus, fallbackFocus)
  const state = bookingState(booking)
  return (
    <dialog
      ref={dialog}
      className="cancel-dialog"
      aria-labelledby="booking-details-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="booking-details-heading">
        <h3 id="booking-details-title" tabIndex={-1}>{booking.customer.name}</h3>
        <BookingStateBadge state={state} />
      </div>
      <dl className="agenda-details">
        <div>
          <dt>Horário</dt>
          <dd>
            {formatDate(booking.localDate)}, {formatTime(booking.startsAtMinute)} até{' '}
            {booking.endsAtLocal.slice(11, 16)}
          </dd>
        </div>
        <div>
          <dt>Telefone</dt>
          <dd>
            <a href={`tel:${booking.customer.phone}`}>{booking.customer.phone}</a>
          </dd>
        </div>
        <div>
          <dt>Serviço</dt>
          <dd>{booking.serviceName}</dd>
        </div>
        <div>
          <dt>Preço</dt>
          <dd>{formatPrice(booking.priceCents)}</dd>
        </div>
        <div>
          <dt>Reserva</dt>
          <dd>#{booking.id}</dd>
        </div>
        {booking.completedAtUtc !== null && (
          <div>
            <dt>Concluído em</dt>
            <dd>{formatInstant(booking.completedAtUtc)}</dd>
          </div>
        )}
        {booking.cancellation && (
          <>
            <div>
              <dt>Cancelado em</dt>
              <dd>
                {formatInstant(booking.cancellation.cancelledAtUtc)}, por administrador #
                {booking.cancellation.cancelledByUserId}
              </dd>
            </div>
            <div>
              <dt>Motivo</dt>
              <dd>{booking.cancellation.reason}</dd>
            </div>
          </>
        )}
      </dl>
      <Feedback message={error} error />
      <div className="booking-details-actions">
        {state === 'pending' && (
          <>
            <Button type="button" disabled={blocked} onClick={onComplete}>
              Concluir atendimento
            </Button>
            <Button type="button" variant="destructive" disabled={blocked} onClick={onCancel}>
              Cancelar reserva
            </Button>
          </>
        )}
        {state === 'completed' && (
          <Button type="button" variant="secondary" disabled={blocked} onClick={onReopen}>
            Desfazer conclusão
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          Fechar
        </Button>
      </div>
    </dialog>
  )
}
