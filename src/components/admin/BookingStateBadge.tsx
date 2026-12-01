import { CircleCheck, CircleX, Clock } from 'lucide-react'
import type { BookingState } from '@/lib/adminBooking'

const states = {
  pending: { label: 'Pendente', Icon: Clock },
  completed: { label: 'Concluída', Icon: CircleCheck },
  cancelled: { label: 'Cancelada', Icon: CircleX },
}

export function BookingStateBadge({ state }: { state: BookingState }) {
  const { label, Icon } = states[state]
  return (
    <span className="booking-state" data-state={state}>
      <Icon aria-hidden="true" />
      {label}
    </span>
  )
}
