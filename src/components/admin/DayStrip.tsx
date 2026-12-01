import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { daysAroundMonth } from '@/lib/adminBooking'
import { todayInSaoPaulo } from '@/lib/booking'
import { longDate, shortWeekday } from '@/lib/dateLabels'

/** The days of the month in a row that scrolls sideways, with the chosen one in the middle. */
export function DayStrip({
  date,
  min,
  max,
  disabled,
  onChoose,
}: {
  date: string
  /** Days outside these limits are shown but cannot be chosen. */
  min?: string
  max?: string
  disabled: boolean
  onChoose: (date: string) => void
}) {
  const strip = useRef<HTMLDivElement>(null)
  const centered = useRef('')
  const today = todayInSaoPaulo()
  const isOutside = (day: string) => day < (min ?? '') || (!!max && day > max)

  useLayoutEffect(() => {
    const row = strip.current!
    const chosen = row.querySelector<HTMLElement>('[aria-pressed="true"]')!
    row.scrollTo?.({
      left: chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2,
      // Another month replaces the days, so only moves within the same one are animated.
      behavior: centered.current === date.slice(0, 7) ? 'auto' : 'instant',
    })
    centered.current = date.slice(0, 7)
  }, [date])

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const current = (event.target as Element).closest('button')
    const next =
      event.key === 'ArrowRight'
        ? current?.nextElementSibling
        : event.key === 'ArrowLeft'
          ? current?.previousElementSibling
          : null
    if (!(next instanceof HTMLElement)) return
    event.preventDefault()
    next.focus()
  }

  return (
    <div ref={strip} className="day-strip" role="group" aria-label="Escolher dia" onKeyDown={move}>
      {daysAroundMonth(date).map((day) => (
        <button
          key={day}
          type="button"
          // Tab reaches only the chosen day; the arrow keys reach the others.
          tabIndex={day === date ? 0 : -1}
          aria-label={longDate(day)}
          aria-pressed={day === date}
          aria-current={day === today ? 'date' : undefined}
          data-outside={isOutside(day) || undefined}
          disabled={disabled || isOutside(day)}
          onClick={() => onChoose(day)}
        >
          <span>{shortWeekday(day)}</span>
          <strong>{day.slice(8)}</strong>
        </button>
      ))}
    </div>
  )
}
