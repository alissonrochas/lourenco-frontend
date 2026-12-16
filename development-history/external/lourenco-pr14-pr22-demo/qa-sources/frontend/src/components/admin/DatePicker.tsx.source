import { Calendar, ChevronDown } from 'lucide-react'
import { isLocalDate } from '@/lib/booking'

/** The browser's own date picker, behind a short text. */
export function DatePicker({
  label,
  text,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string
  text: string
  value: string
  min?: string
  max?: string
  disabled: boolean
  onChange: (date: string) => void
}) {
  return (
    <label className="panel-date">
      <Calendar aria-hidden="true" />
      <span aria-hidden="true">{text}</span>
      <ChevronDown aria-hidden="true" />
      <input
        type="date"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value
          // Typing a year passes through valid but very old dates.
          if (isLocalDate(next) && next >= '2000') onChange(next)
        }}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker?.()
          } catch {
            // The field still opens or accepts typing the browser's own way.
          }
        }}
      />
    </label>
  )
}
