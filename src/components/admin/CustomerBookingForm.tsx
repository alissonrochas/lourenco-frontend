import { useEffect, useState, type FormEvent, type RefObject } from 'react'
import { CalendarPlus, ChevronDown, Scissors } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useAdminWrite } from '@/hooks/useAdminWrite'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import type { AdminBooking } from '@/lib/adminBooking'
import { formatServicePrice, type AdminService } from '@/lib/adminService'
import {
  ApiError,
  BookingDateOutOfRangeError,
  createAdminBooking,
  errorMessage,
  getAdminServices,
  getPublicAvailability,
  isSessionDenied,
  type AdminCustomer,
} from '@/lib/api'
import {
  formatTime,
  todayInSaoPaulo,
  type AvailabilitySlot,
  type BookingPolicy,
} from '@/lib/booking'
import { longDate, monthLabel } from '@/lib/dateLabels'
import { CustomerIdentity } from './CustomerIdentity'
import { DatePicker } from './DatePicker'
import { DayStrip } from '@/components/DayStrip'
import { PanelFormHeader } from './PanelFormHeader'

type Reading<T> = { data?: T; error?: string }

function readingError(failure: unknown, offline: string) {
  return failure instanceof TypeError ? offline : errorMessage(failure)
}

/** The screen that books a service for one customer. */
export function CustomerBookingForm({
  customer,
  titleRef,
  onSaved,
  onClose,
  onDenied,
  onBusy,
}: {
  customer: AdminCustomer
  titleRef: RefObject<HTMLHeadingElement | null>
  onSaved: (booking: AdminBooking) => void
  onClose: () => void
  onDenied: (error: unknown) => void
  onBusy: (busy: boolean) => void
}) {
  const write = useAdminWrite(onDenied, onBusy)
  const [services, setServices] = useState<Reading<AdminService[]> | null>(null)
  const [slots, setSlots] = useState<Reading<AvailabilitySlot[]> | null>(null)
  const [policy, setPolicy] = useState<BookingPolicy | null>(null)
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState(todayInSaoPaulo)
  const [minute, setMinute] = useState<number | null>(null)
  const [servicesAttempt, setServicesAttempt] = useState(0)
  const [slotsAttempt, setSlotsAttempt] = useState(0)
  const [slotsRetryAt, setSlotsRetryAt] = useState(0)
  const slotsWait = useRetryCountdown(slotsRetryAt)
  const wait = useRetryCountdown(write.retryAt)
  const blocked = write.pending || write.uncertain || wait > 0
  const dates = {
    min: policy?.minDate ?? todayInSaoPaulo(),
    max: policy?.maxDate,
    disabled: blocked || slotsWait > 0,
  }

  useEffect(() => {
    const controller = new AbortController()
    getAdminServices(controller.signal)
      .then((found) => {
        if (!controller.signal.aborted)
          setServices({ data: found.filter((service) => service.isActive) })
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        if (isSessionDenied(failure)) return onDenied(failure)
        setServices({ error: readingError(failure, 'Não foi possível carregar os serviços.') })
      })
    return () => controller.abort()
  }, [servicesAttempt, onDenied])

  useEffect(() => {
    const controller = new AbortController()
    // Without a service, this only reads the accepted dates.
    getPublicAvailability(date, serviceId ? [Number(serviceId)] : [], controller.signal)
      .then((found) => {
        if (controller.signal.aborted) return
        setPolicy(found.policy)
        setSlots({ data: found.slots })
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        if (failure instanceof BookingDateOutOfRangeError) setPolicy(failure.policy)
        if (failure instanceof ApiError && failure.code === 'BOOKING_SERVICE_UNAVAILABLE') {
          setServiceId('')
          setServices({ error: failure.message })
          return
        }
        if (failure instanceof ApiError && failure.status === 429)
          setSlotsRetryAt(Date.now() + (failure.retryAfterSeconds ?? 60) * 1000)
        setSlots({ error: readingError(failure, 'Não foi possível carregar os horários.') })
      })
    return () => controller.abort()
  }, [date, serviceId, slotsAttempt])

  function readServices() {
    setServices(null)
    chooseService('')
    setServicesAttempt((value) => value + 1)
  }
  function chooseService(id: string) {
    if (id === serviceId) return
    setServiceId(id)
    setSlots(null)
    setMinute(null)
  }
  /** Choosing the same day again reads its times again. */
  function readSlots(next = date) {
    setSlots(null)
    setMinute(null)
    setDate(next)
    setSlotsAttempt((value) => value + 1)
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (blocked) return
    if (!serviceId) return write.setError('Selecione um serviço.')
    if (minute === null) return write.setError('Selecione um horário disponível.')
    const input = {
      customerId: customer.id,
      serviceIds: [Number(serviceId)],
      localDate: date,
      startsAtMinute: minute,
    }
    void write.send(
      (signal) => createAdminBooking(input, signal),
      onSaved,
      (failure) => {
        if (!(failure instanceof ApiError)) return
        // The time was taken, or the service or the accepted dates changed meanwhile.
        if (failure.status === 422) readServices()
        if ([409, 422].includes(failure.status)) readSlots()
      },
    )
  }

  return (
    <section className="panel-form" aria-labelledby="customer-booking-title">
      <PanelFormHeader
        id="customer-booking-title"
        title="Novo agendamento"
        intro="Escolha o serviço, a data e o horário."
        back="Voltar para Clientes"
        disabled={write.pending}
        titleRef={titleRef}
        onClose={onClose}
      />
      <div className="customer-card" role="group" aria-label="Cliente">
        <CustomerIdentity customer={customer} />
      </div>
      <form aria-labelledby="customer-booking-title" onSubmit={submit} noValidate>
        <fieldset disabled={blocked}>
          <legend className="sr-only">Dados do agendamento</legend>
          <div className="panel-field">
            <label htmlFor="booking-service" data-required>
              Serviço
            </label>
            <div className="panel-input">
              <Scissors aria-hidden="true" />
              <select
                id="booking-service"
                value={serviceId}
                disabled={!services?.data?.length}
                onChange={(event) => chooseService(event.target.value)}
              >
                <option value="">
                  {!services
                    ? 'Carregando serviços…'
                    : services.data?.length === 0
                      ? 'Nenhum serviço ativo'
                      : 'Selecione um serviço'}
                </option>
                {services?.data?.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} · {formatServicePrice(service.priceCents)}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </div>
            <Feedback message={services?.error ?? null} error />
            {services?.error && (
              <Button type="button" variant="outline" onClick={readServices}>
                Atualizar serviços
              </Button>
            )}
          </div>
          <div className="panel-field" role="group" aria-labelledby="booking-date">
            <div className="customer-booking-date">
              <span id="booking-date">Data</span>
              <DatePicker
                {...dates}
                label="Escolher data"
                text={monthLabel(date)}
                value={date}
                onChange={readSlots}
              />
            </div>
            <DayStrip {...dates} date={date} onChoose={readSlots} />
          </div>
          <div className="panel-field" role="radiogroup" aria-labelledby="booking-time">
            <span id="booking-time">Horário disponível</span>
            <p className="panel-intro" role="status">
              {longDate(date)}
              {!serviceId && ': selecione um serviço para ver os horários.'}
              {serviceId && !slots && ': carregando horários…'}
              {serviceId && slots?.data?.length === 0 && ': nenhum horário disponível. Escolha outro dia.'}
            </p>
            {serviceId && !!slots?.data?.length && (
              <div className="customer-slots">
                {slots.data.map(({ startsAtMinute }) => (
                  <label key={startsAtMinute}>
                    <input
                      type="radio"
                      name="booking-time"
                      checked={minute === startsAtMinute}
                      onChange={() => setMinute(startsAtMinute)}
                    />
                    {formatTime(startsAtMinute)}
                  </label>
                ))}
              </div>
            )}
            <Feedback message={slots?.error ?? null} error />
            {slots?.error && (
              <Button
                type="button"
                variant="outline"
                disabled={slotsWait > 0}
                onClick={() => readSlots()}
              >
                {slotsWait ? `Aguarde ${slotsWait}s` : 'Atualizar horários'}
              </Button>
            )}
          </div>
        </fieldset>
        <Feedback message={write.error} error />
        <Button type="submit" className="panel-action" disabled={blocked}>
          {!write.pending && !wait && <CalendarPlus aria-hidden="true" />}
          {write.pending ? 'Agendando…' : wait ? `Aguarde ${wait}s` : 'Agendar'}
        </Button>
      </form>
    </section>
  )
}
