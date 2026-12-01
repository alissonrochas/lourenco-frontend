import { useState, type FormEvent, type RefObject } from 'react'
import { Phone, Save, User } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useAdminWrite } from '@/hooks/useAdminWrite'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { createAdminCustomer, type AdminCustomer } from '@/lib/api'
import { contactError } from '@/lib/booking'
import { PanelFormHeader } from './PanelFormHeader'

/** The screen that registers a customer. */
export function CustomerForm({
  titleRef,
  onSaved,
  onClose,
  onDenied,
  onBusy,
}: {
  titleRef: RefObject<HTMLHeadingElement | null>
  onSaved: (customer: AdminCustomer) => void
  onClose: () => void
  onDenied: (error: unknown) => void
  onBusy: (busy: boolean) => void
}) {
  const write = useAdminWrite(onDenied, onBusy)
  const wait = useRetryCountdown(write.retryAt)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const blocked = write.pending || write.uncertain || wait > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (blocked) return
    const invalid = contactError(name, phone)
    if (invalid) return write.setError(invalid)
    void write.send(
      (signal) => createAdminCustomer({ name: name.trim(), phone: phone.trim() }, signal),
      onSaved,
    )
  }

  return (
    <section className="panel-form" aria-labelledby="customer-form-title">
      <PanelFormHeader
        id="customer-form-title"
        title="Novo cliente"
        intro="Cadastre um novo cliente da sua barbearia."
        back="Voltar para Clientes"
        disabled={write.pending}
        titleRef={titleRef}
        onClose={onClose}
      />
      <form aria-label="Cadastrar cliente" onSubmit={submit} noValidate>
        <fieldset disabled={blocked}>
          <legend className="sr-only">Dados do cliente</legend>
          <div className="panel-field">
            <label htmlFor="customer-name" data-required>
              Nome do cliente
            </label>
            <div className="panel-input">
              <User aria-hidden="true" />
              <input
                id="customer-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Carlos Ferreira"
                maxLength={120}
                autoComplete="off"
                required
              />
            </div>
          </div>
          <div className="panel-field">
            <label htmlFor="customer-phone" data-required>
              Telefone com DDD
            </label>
            <div className="panel-input">
              <Phone aria-hidden="true" />
              <input
                id="customer-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(00) 9 0000-0000"
                maxLength={30}
                autoComplete="off"
                required
              />
            </div>
          </div>
        </fieldset>
        <Feedback message={write.error} error />
        <Button type="submit" className="panel-action" disabled={blocked}>
          {!write.pending && !wait && <Save aria-hidden="true" />}
          {write.pending ? 'Salvando…' : wait ? `Aguarde ${wait}s` : 'Salvar cliente'}
        </Button>
      </form>
    </section>
  )
}
