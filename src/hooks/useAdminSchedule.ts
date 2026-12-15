import { useEffect, useRef, useState } from 'react'
import {
  ApiError,
  ScheduleOutcomeUnknownError,
  errorMessage,
  getWeeklySchedule,
  getDateExceptions,
  isSessionDenied,
  saveSchedule,
} from '@/lib/api'
import { isLocalDate, todayInSaoPaulo } from '@/lib/booking'
import type { DayPatch, ExceptionInput } from '@/lib/adminSchedule'
type Data = {
  weekly: Awaited<ReturnType<typeof getWeeklySchedule>>
  dates: Awaited<ReturnType<typeof getDateExceptions>>
}
export function useAdminSchedule(
  onDenied: (failure: unknown) => void,
  onBusy: (busy: boolean) => void,
) {
  const [date, setDate] = useState(todayInSaoPaulo),
    [data, setData] = useState<Data | null>(null)
  const [loading, setLoading] = useState(true),
    [querying, setQuerying] = useState(false),
    [pending, setPending] = useState(false),
    [needsRefresh, setNeedsRefresh] = useState(false)
  const [error, setError] = useState<string | null>(null),
    [queryError, setQueryError] = useState<string | null>(null),
    [notice, setNotice] = useState<string | null>(null)
  const [retryAt, setRetryAt] = useState(0),
    [weekVersion, setWeekVersion] = useState(0),
    [dateVersion, setDateVersion] = useState(0)
  const alive = useRef(false),
    writing = useRef(false),
    reading = useRef(false),
    revision = useRef(0)
  const read = useRef<AbortController | null>(null),
    write = useRef<AbortController | null>(null)
  const callbacks = useRef({ onDenied, onBusy })
  useEffect(() => { callbacks.current = { onDenied, onBusy } }, [onDenied, onBusy])
  function failed(failure: unknown, datesOnly = false) {
    if (isSessionDenied(failure)) {
      setData(null)
      callbacks.current.onDenied(failure)
      return
    }
    if (failure instanceof ApiError && failure.status === 429)
      setRetryAt(Date.now() + (failure.retryAfterSeconds ?? 60) * 1000)
    const message = failure instanceof TypeError
      ? 'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.'
      : errorMessage(failure)
    if (datesOnly) setQueryError(message)
    else setError(message)
  }
  async function load(next: string, datesOnly = false): Promise<boolean> {
    if (!isLocalDate(next)) {
      failed(new Error('Informe uma data local válida.'), datesOnly)
      return false
    }
    read.current?.abort()
    const controller = new AbortController(),
      deadline = new AbortController(),
      generation = ++revision.current
    const timer = setTimeout(() => deadline.abort(), 20_000)
    const signal = AbortSignal.any([controller.signal, deadline.signal])
    read.current = controller
    reading.current = true
    setLoading(!datesOnly)
    setQuerying(datesOnly)
    // Keep the last confirmed snapshot mounted: removing it collapses the page
    // and clamps scrollTop before the selected date's response can arrive.
    setQueryError(null)
    setError(null)
    try {
      if (datesOnly) {
        const dates = await getDateExceptions(next, signal)
        if (!alive.current || controller.signal.aborted || generation !== revision.current) return false
        setData(current => current ? { ...current, dates } : null)
      } else {
        const [weekly, dates] = await Promise.all([
          getWeeklySchedule(signal), getDateExceptions(next, signal),
        ])
        if (!alive.current || controller.signal.aborted || generation !== revision.current) return false
        setData({ weekly, dates })
        setWeekVersion(value => value + 1)
        setNeedsRefresh(false)
      }
      // The displayed date changes only with a valid matching response/ETag.
      setDate(next)
      setDateVersion(value => value + 1)
      return true
    } catch (failure) {
      if (alive.current && !controller.signal.aborted && generation === revision.current) {
        failed(deadline.signal.aborted
          ? new Error('A consulta demorou mais que o esperado. Tente novamente.')
          : failure, datesOnly)
        if (!datesOnly) setNeedsRefresh(true)
      }
      return false
    } finally {
      // Cancel the sibling read too if one member of Promise.all failed.
      controller.abort()
      clearTimeout(timer)
      if (generation === revision.current) {
        reading.current = false
        if (alive.current) { setLoading(false); setQuerying(false) }
      }
    }
  }
  useEffect(() => {
    alive.current = true
    void load(todayInSaoPaulo())
    return () => {
      alive.current = false
      read.current?.abort()
      write.current?.abort()
    }
    // Mount-scoped resource; callbacks remain current through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  function refresh(next = date) {
    if (!writing.current && Date.now() >= retryAt) {
      setNotice(null)
      return load(next)
    }
    return Promise.resolve(false)
  }
  async function consultDate(next: string) {
    if (writing.current || !data || needsRefresh || Date.now() < retryAt) return false
    setNotice(null)
    return load(next, true)
  }
  async function save(kind: 'weekly' | 'date', input: DayPatch | ExceptionInput): Promise<'saved' | 'reconcile' | 'edit'> {
    if (writing.current || reading.current || !data || needsRefresh || Date.now() < retryAt) return 'edit'
    writing.current = true
    setPending(true)
    callbacks.current.onBusy(true)
    setError(null)
    setQueryError(null)
    setNotice(null)
    read.current?.abort()
    revision.current++
    const controller = new AbortController()
    write.current = controller
    try {
      await saveSchedule(kind, input, kind === 'weekly' ? data.weekly.tag : data.dates.tag, controller.signal)
      if (!alive.current) return 'edit'
      setNotice('Calendário salvo. Reservas existentes preservadas. Consulte novamente a disponibilidade pública para ver a oferta atual.')
      setNeedsRefresh(true)
      return await load(date) ? 'saved' : 'reconcile'
    } catch (failure) {
      if (!alive.current) return 'edit'
      failed(failure)
      if (
        failure instanceof ScheduleOutcomeUnknownError ||
        (failure instanceof ApiError && ([404, 409].includes(failure.status) || failure.status >= 500))
      ) {
        setNeedsRefresh(true)
        // Cached fields stay visible but disabled until full reconciliation.
        if (failure instanceof ApiError) setError(`${failure.message} Recarregue antes de outra operação.`)
        return 'reconcile'
      }
      return 'edit'
    } finally {
      writing.current = false
      callbacks.current.onBusy(false)
      if (alive.current) setPending(false)
    }
  }
  return { date, data, loading, querying, pending, needsRefresh, error, queryError,
    notice, retryAt, weekVersion, dateVersion, refresh, consultDate, save }
}
