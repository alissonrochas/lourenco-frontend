import { formatDate, formatPrice, formatTime } from '@/lib/booking'

type Props = {
  serviceName: string
  /** How many services the name above lists. */
  serviceCount: number
  priceCents: number
  localDate: string
  startsAtMinute: number
  durationMinutes: number
  name?: string
  phone?: string
}
export function BookingSummary({
  serviceName,
  serviceCount,
  priceCents,
  localDate,
  startsAtMinute,
  durationMinutes,
  name,
  phone,
}: Props) {
  return (
    <dl className="booking-summary">
      <div>
        <dt>{serviceCount > 1 ? 'Serviços' : 'Serviço'}</dt>
        <dd>{serviceName}</dd>
      </div>
      <div>
        <dt>Valor</dt>
        <dd>{formatPrice(priceCents)}</dd>
      </div>
      <div>
        <dt>Data</dt>
        <dd>{formatDate(localDate)}</dd>
      </div>
      <div>
        <dt>Horário</dt>
        <dd>{formatTime(startsAtMinute)}</dd>
      </div>
      <div>
        <dt>Tempo reservado</dt>
        <dd>{durationMinutes} minutos</dd>
      </div>
      {name && (
        <div>
          <dt>Nome</dt>
          <dd>{name}</dd>
        </div>
      )}
      {phone && (
        <div>
          <dt>Telefone</dt>
          <dd>{phone}</dd>
        </div>
      )}
    </dl>
  )
}
