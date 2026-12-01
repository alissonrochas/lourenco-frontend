import { useRef, useState } from 'react'
import { weekdays } from '@/lib/adminSchedule'
import type { SetupWeek } from './useSetupWeek'

export const dayNames = (days: number[]) =>
  new Intl.ListFormat('pt-BR').format(days.map((day) => weekdays[day].toLowerCase()))

/** Days selected in one schedule step, plus the messages about them. */
export function useDaySelection(flow: SetupWeek) {
  const [picked, setPicked] = useState<number[]>([])
  const [version, setVersion] = useState(flow.version)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const calendar = useRef<HTMLDivElement>(null)
  if (version !== flow.version) {
    setVersion(flow.version)
    setPicked([])
    setError(null)
    setNotice(null)
  }
  // The replaced week may be empty, so old days are ignored even before the state resets.
  const days = version === flow.version ? picked : []

  function clearMessages() {
    setError(null)
    setNotice(null)
    flow.setFinishError(null)
  }
  function toggle(day: number) {
    clearMessages()
    setPicked(
      days.includes(day)
        ? days.filter((item) => item !== day)
        : [...days, day].sort((a, b) => a - b),
    )
  }
  function clear() {
    clearMessages()
    setPicked([])
  }
  /** Shows the result. The form closes, so focus returns to the calendar. */
  function applied(message: string) {
    clearMessages()
    setNotice(message)
    setPicked([])
    calendar.current?.focus()
  }

  return { days, error, setError, notice, calendar, clearMessages, toggle, clear, applied }
}
