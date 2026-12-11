import { useRef, useState, type PointerEvent } from 'react'
import { Check, Ellipsis, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { bookingState, type AdminBooking } from '@/lib/adminBooking'
import { formatTime } from '@/lib/booking'
import { BookingStateBadge } from './BookingStateBadge'

/** How far a row must be dragged to act, and how far it can move. */
const actAt = 96
const limit = 136

/** Dragging a pending booking right completes it and left cancels it; the menu does the same. */
export function BookingRow({
  booking,
  blocked,
  onOpen,
  onComplete,
  onCancel,
}: {
  booking: AdminBooking
  blocked: boolean
  onOpen: (trigger: HTMLElement | null) => void
  onComplete: () => void
  onCancel: (trigger: HTMLElement | null) => void
}) {
  const [offset, setOffset] = useState(0)
  const drag = useRef<{ x: number; y: number; horizontal: boolean } | null>(null)
  const menu = useRef<HTMLButtonElement>(null)
  const state = bookingState(booking)
  const swipeable = state === 'pending' && !blocked
  const time = formatTime(booking.startsAtMinute)

  function reset() {
    drag.current = null
    setOffset(0)
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    if (!swipeable || !event.isPrimary || event.button !== 0) return
    if ((event.target as Element).closest('button')) return
    drag.current = { x: event.clientX, y: event.clientY, horizontal: false }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || !event.isPrimary) return
    // The mouse button was released outside the row.
    if (!swipeable || (event.pointerType === 'mouse' && event.buttons === 0)) return reset()
    const x = event.clientX - start.x
    const y = Math.abs(event.clientY - start.y)
    if (!start.horizontal) {
      if (y > 8 && y >= Math.abs(x)) return reset()
      if (Math.abs(x) < 8) return
      start.horizontal = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
    }
    setOffset(Math.max(-limit, Math.min(limit, x)))
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || !event.isPrimary) return
    const x = start.horizontal && swipeable ? event.clientX - start.x : 0
    reset()
    if (x >= actAt) onComplete()
    else if (x <= -actAt) onCancel(menu.current)
  }

  return (
    <li className="booking-row" data-state={state}>
      {offset !== 0 && (
        <div
          className="booking-swipe"
          data-action={offset > 0 ? 'complete' : 'cancel'}
          data-ready={Math.abs(offset) >= actAt || undefined}
          aria-hidden="true"
        >
          {offset < 0 ? (
            <>
              <X /> Cancelar
            </>
          ) : (
            <>
              <Check /> Concluir
            </>
          )}
        </div>
      )}
      <div
        className="booking-row-content"
        data-swipeable={swipeable || undefined}
        data-dragging={offset !== 0 || undefined}
        style={offset ? { transform: `translateX(${offset}px)` } : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={reset}
        onLostPointerCapture={(event) => {
          // Touch first captures the text under the finger, which then loses it to the row.
          if (event.target === event.currentTarget) reset()
        }}
      >
        <time className="booking-time" dateTime={booking.startsAtLocal}>
          {time}
        </time>
        <div className="booking-who">
          <strong>{booking.customer.name}</strong>
          <span>{booking.serviceName}</span>
        </div>
        <BookingStateBadge state={state} />
        <Button
          ref={menu}
          type="button"
          variant="ghost"
          size="icon-sm"
          className="booking-menu"
          aria-label={`Ações da reserva #${booking.id}, ${booking.customer.name}`}
          aria-haspopup="dialog"
          onClick={() => onOpen(menu.current)}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </div>
    </li>
  )
}
