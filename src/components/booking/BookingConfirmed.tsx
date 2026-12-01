import { useState, type ReactNode, type RefObject } from 'react'
import { Calendar, ChevronRight, Clock, MapPin, Scissors } from 'lucide-react'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { formatTime, type BookingConfirmation } from '@/lib/booking'
import { playClick } from '@/lib/clickSound'
import { contact } from '@/lib/contact'
import { shortWeekdayDate } from '@/lib/dateLabels'

type Props = {
  booking: BookingConfirmation
  title: RefObject<HTMLHeadingElement | null>
  onRestart: () => void
}
/** Replaces the booking form after the server confirms the booking. */
export function BookingConfirmed({ booking, title, onRestart }: Props) {
  const [missing, setMissing] = useState('')
  const contactButton = (
    icon: ReactNode,
    name: string,
    hint: string,
    href: string,
    unavailable: string,
  ) => {
    const content = (
      <>
        {icon}
        <span>
          <strong>{name}</strong>
          <small>{hint}</small>
        </span>
        <ChevronRight aria-hidden="true" />
      </>
    )
    return href ? (
      <a
        className="confirmed-contact"
        href={href}
        target="_blank"
        rel="noreferrer"
        onClick={playClick}
      >
        {content}
      </a>
    ) : (
      <button
        type="button"
        className="confirmed-contact"
        onClick={() => {
          playClick()
          setMissing(unavailable)
        }}
      >
        {content}
      </button>
    )
  }
  return (
    <div className="public-booking booking-confirmed">
      <h1 id="public-booking-title" ref={title} tabIndex={-1}>
        Seu agendamento foi realizado com sucesso!
      </h1>
      <dl className="confirmed-summary">
        <div>
          <dt>
            <Scissors aria-hidden="true" />
            Serviço
          </dt>
          <dd>{booking.serviceName}</dd>
        </div>
        <div>
          <dt>
            <Calendar aria-hidden="true" />
            Data
          </dt>
          <dd>{shortWeekdayDate(booking.localDate)}</dd>
        </div>
        <div>
          <dt>
            <Clock aria-hidden="true" />
            Horário
          </dt>
          <dd>{formatTime(booking.startsAtMinute)}</dd>
        </div>
      </dl>
      <h2 className="confirmed-help">Precisa de algo?</h2>
      {contactButton(
        <WhatsAppIcon />,
        'Fale comigo',
        'Clique para conversar no WhatsApp',
        contact.whatsapp && `https://wa.me/${contact.whatsapp}`,
        'O WhatsApp ainda não está disponível por aqui.',
      )}
      {contactButton(
        <MapPin aria-hidden="true" />,
        'Estamos aqui',
        'Abrir localização no Maps',
        contact.maps,
        'A localização ainda não está disponível por aqui.',
      )}
      <p role="status" className="booking-note" hidden={!missing}>
        {missing}
      </p>
      <button
        type="button"
        className="booking-secondary confirmed-home"
        onClick={() => {
          playClick()
          onRestart()
        }}
      >
        Voltar ao início
      </button>
    </div>
  )
}
