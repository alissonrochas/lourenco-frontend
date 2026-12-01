import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { dayNames, useDaySelection } from '@/hooks/useDaySelection'
import type { SetupWeek } from '@/hooks/useSetupWeek'
import { errorMessage } from '@/lib/api'
import { weeklyPatch, type WeeklyDraft } from '@/lib/adminSchedule'
import { SetupIntro, type SetupBack } from './SetupIntro'
import { SetupWeekCalendar } from './SetupWeekCalendar'
import { TimeRangeSlider } from './TimeRangeSlider'

export function SetupScheduleStep({
  flow,
  back,
  onContinue,
}: {
  flow: SetupWeek
  back: SetupBack
  onContinue: () => void
}) {
  const { week, blocked } = flow
  const selection = useDaySelection(flow)
  const selected = selection.days
  // A starting point for the form only: nothing changes until it is applied to a day.
  const [hours, setHours] = useState({ opens: '540', closes: '1080' })
  const [continueError, setContinueError] = useState<string | null>(null)
  const unapplied = selected.some(
    (day) =>
      !week[day].isActive || week[day].opens !== hours.opens || week[day].closes !== hours.closes,
  )

  function toggle(day: number) {
    setContinueError(null)
    // Starting from an open day edits its hours; a closed day reuses the current ones.
    if (!selected.length && week[day].isActive)
      setHours({ opens: week[day].opens, closes: week[day].closes })
    selection.toggle(day)
  }
  function clear() {
    setContinueError(null)
    selection.clear()
  }
  function update(change: (day: WeeklyDraft) => WeeklyDraft, message: string) {
    flow.setWeek(week.map((day, index) => (selected.includes(index) ? change(day) : day)))
    setContinueError(null)
    selection.applied(message)
  }
  function apply() {
    selection.clearMessages()
    const opens = Number(hours.opens)
    const closes = Number(hours.closes)
    const fits = (pause: WeeklyDraft['breaks'][number]) =>
      Number(pause.start) >= opens && Number(pause.end) <= closes
    // Breaks and hourly blocks made earlier are kept while they still fit.
    const changed = (day: WeeklyDraft): WeeklyDraft => ({
      ...hours,
      isActive: true,
      breaks: day.breaks.filter(fits),
      slots: day.slots.filter((slot) => slot >= opens && slot + 60 <= closes),
    })
    try {
      for (const day of selected) weeklyPatch(day + 1, changed(week[day]))
    } catch (failure) {
      selection.setError(errorMessage(failure))
      return
    }
    const removed = selected.filter((day) => !week[day].breaks.every(fits))
    const message = `Horário aplicado: ${dayNames(selected)}.`
    update(
      changed,
      removed.length
        ? `${message} Intervalos fora do novo horário foram removidos: ${dayNames(removed)}.`
        : message,
    )
  }
  function close() {
    // Like the panel, closing a day keeps its hours for when it reopens.
    update((day) => ({ ...day, isActive: false }), `Sem atendimento: ${dayNames(selected)}.`)
  }
  function proceed() {
    if (unapplied) {
      setContinueError(
        `O horário ainda não foi aplicado: ${dayNames(selected)}. Aplique ou limpe a seleção para continuar.`,
      )
      return
    }
    clear()
    onContinue()
  }

  return (
    <section className="setup-step" aria-labelledby="setup-schedule-step">
      <SetupIntro id="setup-schedule-step" title="Atendimento" back={back}>
        Selecione os dias, defina o horário e aplique. Para repetir, selecione vários dias. Para
        personalizar, selecione só um.
      </SetupIntro>

      <SetupWeekCalendar
        flow={flow}
        calendar={selection.calendar}
        selected={selected}
        onToggle={toggle}
        onClear={clear}
      />
      <Feedback message={selection.notice} />

      {flow.ready && (
        <fieldset
          className="setup-hours"
          disabled={blocked || !selected.length}
          aria-labelledby="setup-hours-title"
        >
          <h3 id="setup-hours-title">
            {selected.length
              ? `Horário de ${dayNames(selected)}`
              : 'Selecione um ou mais dias no calendário'}
          </h3>
          {selected.length > 0 && (
            <>
              <TimeRangeSlider
                label="Horário de atendimento"
                labels={['Abertura', 'Encerramento']}
                start={hours.opens}
                end={hours.closes}
                minimumMinutes={60}
                disabled={blocked}
                onChange={(opens, closes) => {
                  setContinueError(null)
                  selection.clearMessages()
                  setHours({ opens, closes })
                }}
              />
              <p className="booking-note">
                Os clientes escolhem horários de 60 em 60 minutos, contados a partir da abertura.
              </p>
              <Feedback message={selection.error} error />
              <div className="setup-hours-actions">
                {selected.some((day) => week[day].isActive) && (
                  <Button type="button" variant="outline" onClick={close}>
                    Marcar como fechado
                  </Button>
                )}
                <Button type="button" onClick={apply}>
                  {selected.length === 1
                    ? `Aplicar a ${dayNames(selected)}`
                    : `Aplicar a ${selected.length} dias`}
                </Button>
              </div>
            </>
          )}
        </fieldset>
      )}

      <div className="setup-finish">
        <Feedback message={continueError} error />
        {flow.ready && !flow.hasOpenDay && (
          <p className="booking-note">Defina pelo menos um dia de atendimento para continuar.</p>
        )}
        <Button type="button" disabled={blocked || !flow.hasOpenDay} onClick={proceed}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  )
}
