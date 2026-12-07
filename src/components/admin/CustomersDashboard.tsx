import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CalendarCheck, CalendarPlus, Plus, Search, Star, UserPlus, Users } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { monthPeriod, summarizeBookings } from '@/lib/adminBooking'
import {
  ApiError,
  errorMessage,
  getAdminCustomers,
  getAllAdminBookings,
  isSessionDenied,
  type AdminCustomer,
} from '@/lib/api'
import { formatTime, todayInSaoPaulo } from '@/lib/booking'
import { longDate } from '@/lib/dateLabels'
import { plain } from '@/lib/text'
import { CustomerBookingForm } from './CustomerBookingForm'
import { CustomerForm } from './CustomerForm'
import { CustomerIdentity } from './CustomerIdentity'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'

export function CustomersDashboard({
  onDenied,
  onBusy,
}: {
  onDenied: (error: unknown) => void
  onBusy: (busy: boolean) => void
}) {
  const [customers, setCustomers] = useState<AdminCustomer[] | null>(null)
  const [completed, setCompleted] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [retryAt, setRetryAt] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  // The screen shown instead of the list: a new customer, or a booking for this one.
  const [form, setForm] = useState<'customer' | AdminCustomer | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const shown = useRef(form)
  const wait = useRetryCountdown(retryAt)

  useEffect(() => {
    const controller = new AbortController()
    getAdminCustomers(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCustomers(result)
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        if (isSessionDenied(failure)) return onDenied(failure)
        if (failure instanceof ApiError && failure.status === 429)
          setRetryAt(Date.now() + (failure.retryAfterSeconds ?? 60) * 1000)
        setError(
          failure instanceof TypeError
            ? 'Não foi possível carregar os clientes. Tente novamente.'
            : errorMessage(failure),
        )
      })
    getAllAdminBookings(monthPeriod(todayInSaoPaulo()), controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setCompleted(summarizeBookings(data).completed)
      })
      .catch((failure: unknown) => {
        // The list works without this number, so other failures only leave it out.
        if (!controller.signal.aborted && isSessionDenied(failure)) onDenied(failure)
      })
    return () => controller.abort()
  }, [attempt, onDenied])

  // Commit focus before paint, rather than leaving it on the removed form control.
  useLayoutEffect(() => {
    if (shown.current === form) return
    shown.current = form
    // The list and the forms replace each other, so each one starts at its title.
    document.documentElement.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [form])

  function refresh() {
    setCustomers(null)
    setError(null)
    setAttempt((value) => value + 1)
  }
  function show(next: typeof form) {
    setNotice(null)
    setForm(next)
  }
  function close() {
    show(null)
    // A registration without a confirmed result may have been saved.
    if (form === 'customer') refresh()
  }

  if (form === 'customer')
    return (
      <CustomerForm
        titleRef={title}
        onSaved={(customer) => {
          setCustomers((current) => current && [customer, ...current])
          setSearch('')
          show(null)
          setNotice(`Cliente ${customer.name} cadastrado.`)
        }}
        onClose={close}
        onDenied={onDenied}
        onBusy={onBusy}
      />
    )
  if (form)
    return (
      <CustomerBookingForm
        customer={form}
        titleRef={title}
        onSaved={({ localDate, startsAtMinute }) => {
          show(null)
          setNotice(
            `Agendamento de ${form.name} criado: ${longDate(localDate)}, às ${formatTime(startsAtMinute)}.`,
          )
        }}
        onClose={close}
        onDenied={onDenied}
        onBusy={onBusy}
      />
    )

  const text = plain(search.trim())
  const digits = search.replace(/[^0-9]/g, '')
  const found = customers?.filter(
    ({ name, phone }) =>
      plain(name).includes(text) || (digits && phone.replace(/[^0-9]/g, '').includes(digits)),
  )
  return (
    <section className="customers" aria-labelledby="customers-title">
      <header>
        <h3 id="customers-title" className="panel-title" ref={title} tabIndex={-1}>
          Clientes
        </h3>
        <p className="panel-intro">Gerencie seu cadastro de clientes.</p>
      </header>
      <ul className="home-stats" aria-label="Resumo dos clientes">
        <li className="home-stat home-stat-main">
          <Users aria-hidden="true" />
          <strong>{customers?.length ?? '–'}</strong>
          <span>Clientes cadastrados</span>
        </li>
        <li className="home-stat">
          <CalendarCheck aria-hidden="true" />
          <strong>{completed ?? '–'}</strong>
          <span>Atendimentos no mês</span>
        </li>
        <li className="home-stat">
          <Star aria-hidden="true" />
          {/* Reviews are not collected yet, so there is no average to show. */}
          <strong>–</strong>
          <span>Avaliação média</span>
        </li>
      </ul>
      <div className="customer-search">
        <div className="panel-input">
          <Search aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar cliente por nome ou telefone"
            placeholder="Buscar cliente..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Button
          type="button"
          size="icon"
          aria-label="Adicionar cliente"
          disabled={!customers}
          onClick={() => show('customer')}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      <Feedback message={notice} />
      <Feedback message={error} error />
      {error && (
        <Button type="button" variant="outline" disabled={wait > 0} onClick={refresh}>
          {wait ? `Aguarde ${wait}s para atualizar` : 'Atualizar clientes'}
        </Button>
      )}
      {!customers && !error && <p role="status">Carregando clientes…</p>}
      {found?.length === 0 && (
        <p role="status" className="home-empty">
          {customers?.length
            ? 'Nenhum cliente encontrado.'
            : 'Nenhum cliente ainda. Cadastre o primeiro ou aguarde uma reserva pelo site.'}
        </p>
      )}
      {!!found?.length && (
        <ul className="customer-list" aria-label="Clientes">
          {found.map((customer) => (
            <li key={customer.id} className="customer-card">
              <CustomerIdentity customer={customer} />
              <div className="customer-actions">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Novo agendamento para ${customer.name}`}
                  onClick={() => show(customer)}
                >
                  <CalendarPlus aria-hidden="true" />
                </Button>
                {/* Opening the conversation is planned in TODO.md. */}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="customer-whatsapp"
                  aria-label={`WhatsApp de ${customer.name} (em breve)`}
                  disabled
                >
                  <WhatsAppIcon />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        className="panel-action"
        disabled={!customers}
        onClick={() => show('customer')}
      >
        <UserPlus aria-hidden="true" />
        Novo cliente
      </Button>
    </section>
  )
}
