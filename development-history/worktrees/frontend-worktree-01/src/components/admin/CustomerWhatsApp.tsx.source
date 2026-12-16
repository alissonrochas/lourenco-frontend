import { useRef, useState, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { useModalDialog } from '@/hooks/useModalDialog'
import { internationalPhone, whatsappHref } from '@/lib/contactConfig'
import type { AdminCustomer } from '@/lib/api'

/** Read-only handoff: no guessing country, no API send, no message content in URLs/storage. */
export function CustomerWhatsApp({ customer }: { customer: AdminCustomer }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="ghost"
        size="icon-sm"
        className="customer-whatsapp"
        aria-label={`WhatsApp de ${customer.name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <WhatsAppIcon />
      </Button>
      {open && (
        <Conversation
          customer={customer}
          trigger={trigger}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
function Conversation({
  customer,
  trigger,
  onClose,
}: {
  customer: AdminCustomer
  trigger: RefObject<HTMLButtonElement | null>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [phone, setPhone] = useState(
    () => internationalPhone(customer.phone) ?? customer.phone,
  )
  const [checked, setChecked] = useState(false)
  const href = whatsappHref(phone)
  useModalDialog(dialog, trigger, trigger)
  return (
    <dialog
      ref={dialog}
      className="cancel-dialog customer-contact-dialog"
      aria-labelledby="customer-whatsapp-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <h3 id="customer-whatsapp-title">Conferir WhatsApp de {customer.name}</h3>
      <p>
        Telefone cadastrado: {customer.phone}. Confira o código do país antes de
        abrir a conversa.
      </p>
      <label htmlFor="customer-whatsapp-number">
        Número internacional do WhatsApp
      </label>
      <div className="panel-input">
        <input
          id="customer-whatsapp-number"
          type="tel"
          autoComplete="off"
          inputMode="tel"
          maxLength={30}
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value)
            setChecked(false)
          }}
          onBlur={() => setChecked(true)}
          aria-invalid={checked && !href}
          aria-describedby="customer-whatsapp-hint"
        />
      </div>
      <p id="customer-whatsapp-hint">
        Use +, código do país, DDD e número. O site não presume o país, não
        salva esta correção e não envia mensagens automaticamente.
      </p>
      {checked && !href && (
        <p role="alert">
          Informe um número internacional válido com o código do país.
        </p>
      )}
      <div className="booking-actions">
        {href ? (
          <a
            className="booking-primary"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir conversa no WhatsApp
          </a>
        ) : (
          <Button type="button" disabled>
            Abrir conversa no WhatsApp
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          Voltar sem abrir
        </Button>
      </div>
      <p>
        A conta precisa existir no WhatsApp. Abrir a conversa não confirma envio
        ou entrega; confira o destinatário antes de enviar.
      </p>
    </dialog>
  )
}
