import { Calendar, ChevronDown } from 'lucide-react'
import { monthName } from '@/lib/dateLabels'

/** Chooses a month between two dates, and with it the first accepted day of that month. */
export function MonthPicker({
  date,
  min,
  max,
  disabled,
  onChoose,
}: {
  date: string
  min: string
  max: string
  disabled: boolean
  onChoose: (date: string) => void
}) {
  const months: string[] = []
  for (let day = min; day <= max; day = nextMonth(day)) months.push(day.slice(0, 7))
  const month = date.slice(0, 7)

  return (
    <label className="panel-date">
      <Calendar aria-hidden="true" />
      <span aria-hidden="true">{monthName(date)}</span>
      <ChevronDown aria-hidden="true" />
      <select
        aria-label="Mês do atendimento"
        value={month}
        disabled={disabled}
        onChange={(event) => {
          const first = `${event.target.value}-01`
          onChoose(first < min ? min : first)
        }}
      >
        {/* The limits can change and leave the chosen day outside them. */}
        {!months.includes(month) && (
          <option value={month} disabled>
            {monthName(date)}
          </option>
        )}
        {months.map((value) => (
          <option key={value} value={value}>
            {monthName(value)}
          </option>
        ))}
      </select>
    </label>
  )
}

/** The first day of the month after a date. */
function nextMonth(date: string) {
  const [year, month] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10)
}
