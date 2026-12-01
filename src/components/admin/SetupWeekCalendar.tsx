import type { CSSProperties, RefObject } from 'react'
import { Check } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import type { SetupWeek } from '@/hooks/useSetupWeek'
import { openPeriods, weekdays } from '@/lib/adminSchedule'
import { formatTime } from '@/lib/booking'

const range = (start: string | number, end: string | number) =>
  `${formatTime(Number(start))}–${formatTime(Number(end))}`

/** Week shown by both schedule steps, with one selectable button per day. */
export function SetupWeekCalendar({
  flow,
  calendar,
  selected,
  openOnly = false,
  onToggle,
  onClear,
}: {
  flow: SetupWeek
  calendar: RefObject<HTMLDivElement | null>
  selected: number[]
  /** Closed days cannot be selected. */
  openOnly?: boolean
  onToggle: (day: number) => void
  onClear: () => void
}) {
  const { week, blocked, wait } = flow
  if (!flow.ready)
    return (
      <>
        {flow.loading && <p role="status">Carregando calendário…</p>}
        <Feedback message={flow.loadError} error />
        {!flow.loading && (
          <Button type="button" variant="secondary" disabled={wait > 0} onClick={flow.reload}>
            {wait ? `Aguarde ${wait}s para carregar` : 'Carregar calendário'}
          </Button>
        )}
      </>
    )

  // Every day shares one scale, widened when a day starts earlier or ends later.
  const openDays = week.filter((day) => day.isActive)
  const scaleStart = Math.min(360, ...openDays.map((day) => Number(day.opens)))
  const scaleEnd = Math.max(1320, ...openDays.map((day) => Number(day.closes)))
  const percent = (minutes: number) => `${(minutes / (scaleEnd - scaleStart)) * 100}%`

  return (
    <>
      <div
        ref={calendar}
        className="setup-week"
        role="group"
        aria-label="Dias da semana"
        tabIndex={-1}
      >
        {week.map((day, index) => {
          const isSelected = selected.includes(index)
          const pauses = day.breaks.map((pause) => range(pause.start, pause.end))
          const summary = day.isActive
            ? [range(day.opens, day.closes), ...pauses.map((pause) => `intervalo ${pause}`)]
            : ['Fechado']
          return (
            <button
              key={weekdays[index]}
              type="button"
              className="setup-day"
              aria-pressed={isSelected}
              aria-label={`${weekdays[index]}: ${summary.join(', ')}`}
              disabled={blocked || (openOnly && !day.isActive)}
              onClick={() => onToggle(index)}
            >
              <span className="setup-day-name">
                {weekdays[index].slice(0, 3)}
                {isSelected && <Check aria-hidden="true" />}
              </span>
              <span className="setup-day-track" aria-hidden="true">
                {openPeriods(day).map(({ start, end }) => (
                  <span
                    key={start}
                    style={
                      {
                        '--from': percent(start - scaleStart),
                        '--size': percent(end - start),
                      } as CSSProperties
                    }
                  />
                ))}
              </span>
              <span className="setup-day-hours">
                {day.isActive ? range(day.opens, day.closes) : <small>Fechado</small>}
                {day.isActive &&
                  pauses.map((pause) => (
                    <small key={pause}>
                      Pausa <span>{pause}</span>
                    </small>
                  ))}
              </span>
            </button>
          )
        })}
      </div>
      {selected.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={blocked}
          onClick={() => {
            onClear()
            calendar.current?.focus()
          }}
        >
          Limpar seleção
        </Button>
      )}
    </>
  )
}
