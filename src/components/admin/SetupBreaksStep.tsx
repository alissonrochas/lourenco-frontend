import { useState } from 'react'
import { Check } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { dayNames, useDaySelection } from '@/hooks/useDaySelection'
import type { SetupWeek } from '@/hooks/useSetupWeek'
import { errorMessage } from '@/lib/api'
import { suggestBreak, weeklyPatch, type WeeklyDraft } from '@/lib/adminSchedule'
import { SetupIntro, type SetupBack } from './SetupIntro'
import { SetupWeekCalendar } from './SetupWeekCalendar'
import { TimeRangeSlider } from './TimeRangeSlider'

type Breaks = WeeklyDraft['breaks']

export function SetupBreaksStep({ flow, back }: { flow: SetupWeek; back: SetupBack }) {
  const { week, blocked, wait } = flow
  const selection = useDaySelection(flow)
  const [breaks, setBreaks] = useState<Breaks>([])
  // A day selected here may have been closed after going back to Atendimento.
  const selected = selection.days.filter((day) => week[day].isActive)
  // The tracks show only the week's opening hours, so short breaks stay easy to adjust. They
  // also include breaks left outside after going back and changing those hours.
  const open = week.filter((day) => day.isActive)
  const from = Math.min(
    ...open.map((day) => Number(day.opens)),
    ...breaks.map((pause) => Number(pause.start)),
  )
  const to = Math.max(
    ...open.map((day) => Number(day.closes)),
    ...breaks.map((pause) => Number(pause.end)),
  )
  const unapplied = selected.some(
    (day) => JSON.stringify(week[day].breaks) !== JSON.stringify(breaks),
  )

  function toggle(day: number) {
    // Starting from a day with breaks edits them; any other day reuses the current ones.
    if (!selected.length && week[day].breaks.length) setBreaks(week[day].breaks)
    selection.toggle(day)
  }
  function change(next: Breaks) {
    selection.clearMessages()
    setBreaks(next)
  }
  function add() {
    const suggestion = suggestBreak(
      selected.map((day) => week[day]),
      breaks,
    )
    if (suggestion) change([...breaks, suggestion])
    else
      selection.setError(
        'Não há espaço livre para outro intervalo no horário em comum dos dias selecionados.',
      )
  }
  function apply() {
    selection.clearMessages()
    for (const day of selected) {
      try {
        weeklyPatch(day + 1, { ...week[day], breaks })
      } catch (failure) {
        selection.setError(`${errorMessage(failure)} Confira ${dayNames([day])}.`)
        return
      }
    }
    const sorted = [...breaks].sort((a, b) => Number(a.start) - Number(b.start))
    setBreaks(sorted)
    flow.setWeek(
      week.map((day, index) => (selected.includes(index) ? { ...day, breaks: sorted } : day)),
    )
    selection.applied(
      breaks.length
        ? `Intervalos aplicados: ${dayNames(selected)}.`
        : `Sem intervalos: ${dayNames(selected)}.`,
    )
  }
  function finish() {
    selection.clearMessages()
    if (unapplied) {
      flow.setFinishError(
        `Os intervalos ainda não foram aplicados: ${dayNames(selected)}. Aplique ou limpe a seleção para concluir.`,
      )
      return
    }
    void flow.finish()
  }

  return (
    <section className="setup-step" aria-labelledby="setup-breaks-step">
      <SetupIntro id="setup-breaks-step" title="Intervalos" back={back}>
        Selecione os dias, adicione os intervalos e aplique. Se não houver intervalos, é só
        concluir.
      </SetupIntro>

      <SetupWeekCalendar
        flow={flow}
        calendar={selection.calendar}
        selected={selected}
        openOnly
        onToggle={toggle}
        onClear={selection.clear}
      />
      <Feedback message={selection.notice} />

      {flow.ready && (
        <fieldset
          className="setup-hours"
          disabled={blocked || !selected.length}
          aria-labelledby="setup-breaks-title"
        >
          <h3 id="setup-breaks-title">
            {selected.length
              ? `Intervalos de ${dayNames(selected)}`
              : 'Selecione um ou mais dias de atendimento'}
          </h3>
          {selected.length > 0 && (
            <>
              {!breaks.length && <p className="booking-note">Nenhum intervalo adicionado.</p>}
              {breaks.map((pause, index) => {
                const name = `Intervalo ${index + 1}`
                return (
                  <div className="setup-break" key={index}>
                    <div className="setup-break-heading">
                      <h4>{name}</h4>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        aria-label={`Remover intervalo ${index + 1}`}
                        onClick={() => change(breaks.filter((_, i) => i !== index))}
                      >
                        Remover
                      </Button>
                    </div>
                    <TimeRangeSlider
                      label={name}
                      labels={['Início', 'Fim']}
                      context={` do intervalo ${index + 1}`}
                      start={pause.start}
                      end={pause.end}
                      from={from}
                      to={to}
                      minimumMinutes={10}
                      disabled={blocked}
                      onChange={(start, end) =>
                        change(breaks.map((item, i) => (i === index ? { start, end } : item)))
                      }
                    />
                  </div>
                )
              })}
              <Feedback message={selection.error} error />
              <div className="setup-hours-actions">
                <Button
                  type="button"
                  variant="outline"
                  disabled={breaks.length >= 24}
                  onClick={add}
                >
                  Adicionar intervalo
                </Button>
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
        <Feedback message={flow.finishError} error />
        {flow.ready && !flow.hasOpenDay && (
          <p className="booking-note">
            Volte para Atendimento e defina pelo menos um dia para concluir.
          </p>
        )}
        <Button type="button" disabled={blocked || wait > 0 || !flow.hasOpenDay} onClick={finish}>
          {flow.saving ? 'Salvando…' : wait ? `Aguarde ${wait}s` : 'Concluir configuração'}
          {!flow.saving && !wait && <Check aria-hidden="true" />}
        </Button>
      </div>
    </section>
  )
}
