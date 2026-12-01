import { useEffect, useRef, type FormEvent } from 'react'
import { ArrowRight, Clock } from 'lucide-react'
import { DayStrip } from '@/components/DayStrip'
import { FormField } from '@/components/FormField'
import { MonthPicker } from '@/components/MonthPicker'
import { Feedback } from '@/components/Feedback'
import { BookingConfirmed } from '@/components/booking/BookingConfirmed'
import { BookingSummary } from '@/components/booking/BookingSummary'
import { ServiceIcon } from '@/components/ServiceIcon'
import { usePublicBooking } from '@/hooks/usePublicBooking'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import {
  MAX_BOOKING_SERVICES,
  formatPrice,
  formatTime,
} from '@/lib/booking'
import { playClick } from '@/lib/clickSound'
import { suggestIcon } from '@/lib/serviceIcon'

const stages = ['Serviços', 'Data e horário', 'Seus dados', 'Revisão']
/** The steps shown to the customer, with the first and last stage of each one. */
const steps = [
  { label: 'Serviço', first: 0, last: 0 },
  { label: 'Data', first: 1, last: 1 },
  { label: 'Agendamento', first: 2, last: 3 },
]

export function PublicPage() {
  const flow = usePublicBooking()
  const servicesWait = useRetryCountdown(flow.servicesRetryAt)
  const slotsWait = useRetryCountdown(flow.slotsRetryAt)
  const postWait = useRetryCountdown(flow.postRetryAt)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus()
  }, [flow.step, flow.confirmation])
  function submit(event: FormEvent) {
    event.preventDefault()
    if (flow.step === 3) void flow.confirm()
    else flow.next()
  }

  if (flow.confirmation)
    return (
      <BookingConfirmed
        booking={flow.confirmation}
        title={title}
        onRestart={flow.restart}
      />
    )

  // Reading the catalogue again only helps when it is empty, failed or was refused.
  const needsServices =
    !flow.servicesLoading &&
    (flow.services.length === 0 || !!flow.servicesError || !!flow.error || servicesWait > 0)

  const full = flow.chosen.length >= MAX_BOOKING_SERVICES

  return (
    <div className="public-booking">
      <header className="booking-heading">
        <h1 id="public-booking-title" ref={title} tabIndex={-1}>
          {flow.step === 0 ? 'Escolha seu cuidado.' : 'Agende seu horário.'}
        </h1>
        <p id="public-booking-description">Nós preparamos o resto.</p>
      </header>
      <ol className="booking-progress" aria-label="Etapas do agendamento">
        {steps.map(({ label, first, last }, index) => {
          const done = flow.step > last
          return (
            <li
              key={label}
              data-done={done || undefined}
              aria-current={!done && flow.step >= first ? 'step' : undefined}
            >
              <button
                type="button"
                disabled={!done || flow.pending || flow.uncertain}
                onClick={() => {
                  playClick()
                  flow.back(first)
                }}
                aria-label={`${label}${done ? ', etapa concluída, voltar' : ''}`}
              >
                <span aria-hidden="true">{done ? '✓' : index + 1}</span>
                <span>{label}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <form
        aria-label="Agendamento público"
        aria-describedby="public-booking-description"
        onSubmit={submit}
        aria-busy={flow.pending}
      >
        <fieldset disabled={flow.pending} className="booking-stage">
          <legend className={flow.step <= 1 ? 'sr-only' : undefined}>{stages[flow.step]}</legend>
          {flow.step === 0 && (
            <>
              {flow.servicesLoading && (
                <p role="status">Carregando serviços…</p>
              )}
              <Feedback message={flow.servicesError} error />
              {!flow.servicesLoading &&
                !flow.servicesError &&
                flow.services.length === 0 && (
                  <p role="status">
                    Nenhum serviço disponível no momento. Tente novamente mais
                    tarde.
                  </p>
                )}
              <div
                className="service-options"
                role="group"
                aria-label="Serviços desejados"
                aria-describedby={
                  flow.services.length > 1 ? 'booking-services-hint' : undefined
                }
              >
                {flow.services.map((service) => (
                  <label className="service-option" key={service.id}>
                    <input
                      type="checkbox"
                      checked={flow.chosen.includes(service)}
                      disabled={full && !flow.chosen.includes(service)}
                      onClick={playClick}
                      onChange={() => flow.toggleService(service)}
                    />
                    <ServiceIcon icon={service.icon ?? suggestIcon(service.name)} />
                    <span className="service-copy">
                      <strong>{service.name}</strong>
                      {service.description && (
                        <span>{service.description}</span>
                      )}
                      <span className="service-duration">
                        <Clock aria-hidden="true" />
                        {service.durationMinutes} min
                      </span>
                    </span>
                    <strong className="service-price">
                      {formatPrice(service.priceCents)}
                    </strong>
                  </label>
                ))}
              </div>
              {flow.services.length > 1 && (
                <p id="booking-services-hint" className="booking-note">
                  {full
                    ? `Você já escolheu o máximo de ${MAX_BOOKING_SERVICES} serviços.`
                    : 'Você pode escolher mais de um serviço.'}
                </p>
              )}
              {needsServices && (
                <button
                  className="booking-text-button"
                  type="button"
                  disabled={servicesWait > 0}
                  onClick={() => void flow.loadServices()}
                >
                  {servicesWait
                    ? `Aguarde ${servicesWait}s para atualizar serviços`
                    : 'Atualizar serviços'}
                </button>
              )}
            </>
          )}
          {flow.step === 1 && (
            <>
              {flow.policy && flow.date && (
                <div className="booking-days">
                  <MonthPicker
                    date={flow.date}
                    min={flow.policy.minDate}
                    max={flow.policy.maxDate}
                    disabled={slotsWait > 0}
                    onChoose={flow.chooseDate}
                  />
                  <DayStrip
                    date={flow.date}
                    min={flow.policy.minDate}
                    max={flow.policy.maxDate}
                    disabled={slotsWait > 0}
                    onChoose={(day) => {
                      playClick()
                      flow.chooseDate(day)
                    }}
                  />
                </div>
              )}
              <Feedback message={flow.policyError} error />
              {flow.slotsLoading && <p role="status">Consultando horários…</p>}
              {flow.availability?.slots.length === 0 && (
                <p role="status" className="booking-empty">
                  Não há horários em que o atendimento caiba nesta data. Escolha
                  outro dia.
                </p>
              )}
              <div
                className="slot-options"
                role="radiogroup"
                aria-label="Horário disponível"
              >
                {flow.availability?.slots.map((slot) => (
                  <label className="slot-option" key={slot.startsAtMinute}>
                    <input
                      type="radio"
                      name="slot"
                      checked={
                        flow.slot?.startsAtMinute === slot.startsAtMinute
                      }
                      onClick={playClick}
                      onChange={() => flow.setSlot(slot)}
                    />
                    <span>{formatTime(slot.startsAtMinute)}</span>
                  </label>
                ))}
              </div>
              {/* Only to recover from a failed reading or a time that was taken. */}
              {!flow.slotsLoading && !flow.availability && (
                <button
                  type="button"
                  className="booking-text-button"
                  disabled={slotsWait > 0}
                  onClick={() => void flow.loadSlots(undefined, true)}
                >
                  {slotsWait
                    ? `Aguarde ${slotsWait}s para atualizar horários`
                    : 'Atualizar horários'}
                </button>
              )}
              <p className="booking-note">
                O horário é reservado somente após a confirmação.
              </p>
            </>
          )}
          {flow.step === 2 && (
            <>
              <p>
                Como podemos identificar seu atendimento? Você não precisa criar
                uma conta.
              </p>
              <FormField
                id="booking-phone"
                label="Telefone"
                type="tel"
                inputMode="tel"
                value={flow.phone}
                onChange={(event) => flow.setPhone(event.target.value)}
                autoComplete="tel"
                maxLength={30}
                required
              />
              <FormField
                id="booking-name"
                label="Nome completo"
                value={flow.name}
                onChange={(event) => flow.setName(event.target.value)}
                autoComplete="name"
                minLength={2}
                maxLength={120}
                required
              />
              <p className="sr-only" role="status">
                {flow.nameFound && 'Nome preenchido pelo telefone.'}
              </p>
            </>
          )}
          {flow.step === 3 && flow.slot && (
            <>
              <p>Confira os detalhes antes de reservar.</p>
              <BookingSummary
                serviceName={flow.chosen.map(({ name }) => name).join(' + ')}
                serviceCount={flow.chosen.length}
                priceCents={flow.chosen.reduce(
                  (total, { priceCents }) => total + priceCents,
                  0,
                )}
                localDate={flow.date}
                startsAtMinute={flow.slot.startsAtMinute}
                durationMinutes={
                  flow.slot.endsAtMinute - flow.slot.startsAtMinute
                }
                name={flow.name.trim()}
                phone={flow.phone.trim()}
              />
            </>
          )}
        </fieldset>
        <Feedback message={flow.error} error />
        <div className="booking-actions">
          {flow.step > 0 && (
            <button
              type="button"
              className="booking-secondary"
              disabled={flow.pending || flow.uncertain}
              onClick={() => {
                playClick()
                flow.back()
              }}
            >
              Voltar
            </button>
          )}
          <button
            className="booking-primary"
            type="submit"
            onClick={playClick}
            disabled={
              flow.pending ||
              flow.uncertain ||
              ((postWait > 0 || slotsWait > 0 || flow.policyRejected) &&
                flow.step === 3) ||
              (flow.step === 0 &&
                (flow.chosen.length === 0 || flow.servicesLoading)) ||
              (flow.step === 1 && (!flow.slot || flow.slotsLoading))
            }
          >
            {flow.pending
              ? 'Confirmando…'
              : flow.step === 3
                ? postWait || slotsWait
                  ? `Aguarde ${postWait || slotsWait}s para confirmar`
                  : 'Confirmar agendamento'
                : flow.step === 2
                  ? 'Revisar agendamento'
                  : 'Próximo'}
            {flow.step < 2 && <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </form>
    </div>
  )
}
