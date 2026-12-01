import { useRef, type RefObject } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AdminBookingsFlow } from '@/hooks/useAdminBookings'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import type { AdminBooking } from '@/lib/adminBooking'
import { BookingDetailsDialog } from './BookingDetailsDialog'
import { BookingRow } from './BookingRow'
import { CancelBookingDialog } from './CancelBookingDialog'

/** Booking rows with their swipes, dialogs and the result of the last action. */
export function BookingList({
  flow,
  bookings,
  label,
  fallbackFocus,
}: {
  flow: AdminBookingsFlow
  bookings: AdminBooking[]
  label: string
  fallbackFocus: RefObject<HTMLElement | null>
}) {
  const trigger = useRef<HTMLElement | null>(null)
  const wait = useRetryCountdown(flow.writeRetryAt)
  const blocked = flow.pending || flow.needsRefresh || wait > 0
  const { selected, undoable } = flow
  const message = flow.error ?? flow.notice
  function open(booking: AdminBooking, mode: 'details' | 'cancel', element: HTMLElement | null) {
    trigger.current = element
    flow.open(booking, mode)
  }
  return (
    <>
      {bookings.length > 0 && (
        <ul className="booking-list" aria-label={label} aria-busy={flow.pending}>
          {bookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              blocked={blocked}
              onOpen={(element) => open(booking, 'details', element)}
              onComplete={() => void flow.complete(booking)}
              onCancel={(element) => open(booking, 'cancel', element)}
            />
          ))}
        </ul>
      )}
      {flow.needsRefresh && (
        <p className="booking-note">
          Atualize a lista antes de outra ação. Nada será reenviado automaticamente.
        </p>
      )}
      {wait > 0 && !selected && <p role="status">Aguarde {wait}s antes de outra ação.</p>}
      {!selected && message && (
        <div className="booking-toast" data-error={flow.error ? true : undefined}>
          <p role={flow.error ? 'alert' : 'status'}>{message}</p>
          {undoable && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={blocked}
              onClick={() => void flow.reopen(undoable)}
            >
              Desfazer
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Fechar aviso"
            onClick={flow.dismiss}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      {selected && flow.mode === 'details' && (
        <BookingDetailsDialog
          booking={selected}
          blocked={blocked}
          error={flow.error}
          onClose={flow.close}
          onComplete={() => void flow.complete(selected)}
          onReopen={() => void flow.reopen(selected)}
          onCancel={() => flow.open(selected, 'cancel')}
          triggerFocus={trigger}
          fallbackFocus={fallbackFocus}
        />
      )}
      {selected && flow.mode === 'cancel' && (
        <CancelBookingDialog
          booking={selected}
          pending={flow.pending}
          wait={wait}
          error={flow.error}
          onClose={flow.close}
          onConfirm={flow.cancel}
          triggerFocus={trigger}
          fallbackFocus={fallbackFocus}
        />
      )}
    </>
  )
}
