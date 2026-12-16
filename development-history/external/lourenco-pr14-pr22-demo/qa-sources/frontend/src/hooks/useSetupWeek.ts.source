import { useEffect, useRef, useState } from 'react'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import {
  ApiError,
  ScheduleOutcomeUnknownError,
  completeAdminSetup,
  errorMessage,
  getWeeklySchedule,
  isSessionDenied,
  saveWeeklyDays,
  type AdminUser,
} from '@/lib/api'
import { weeklyDraft, weeklyPatch, type WeeklyDraft } from '@/lib/adminSchedule'

type Saved = Awaited<ReturnType<typeof getWeeklySchedule>>

/** The week edited by the Atendimento and Intervalos steps, saved once at the end. */
export function useSetupWeek({
  onDenied,
  onCompleted,
  onRefused,
}: {
  onDenied: (error: unknown) => void
  onCompleted: (user: AdminUser) => void
  /** The server refused to finish: other steps may show outdated data. */
  onRefused: () => void
}) {
  const [saved, setSaved] = useState<Saved | null>(null)
  const [week, setWeek] = useState<WeeklyDraft[]>([])
  // Changes whenever server data replaces the week, so steps drop their selection.
  const [version, setVersion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)
  const [retryAt, setRetryAt] = useState(0)
  const wait = useRetryCountdown(retryAt)
  const lifetime = useRef<AbortController | null>(null)
  const denied = useRef(onDenied)
  useEffect(() => {
    denied.current = onDenied
  }, [onDenied])

  const blocked = loading || saving || !saved
  const hasOpenDay = week.some((day) => day.isActive)

  function handle(failure: unknown) {
    if (isSessionDenied(failure)) {
      denied.current(failure)
      return true
    }
    if (failure instanceof ApiError && failure.status === 429)
      setRetryAt(Date.now() + (failure.retryAfterSeconds ?? 60) * 1000)
    return false
  }

  /** Reads the server week. Returns whether it replaced what was on screen. */
  async function load(signal: AbortSignal, previous: Saved | null = null) {
    setLoading(true)
    setLoadError(null)
    try {
      const current = await getWeeklySchedule(signal)
      if (signal.aborted) return false
      const unchanged =
        previous !== null && JSON.stringify(previous.data) === JSON.stringify(current.data)
      setSaved(current)
      // Same server data: the days being edited are still valid.
      if (!unchanged) {
        setWeek(current.data.days.map(weeklyDraft))
        setVersion((value) => value + 1)
      }
      return !unchanged
    } catch (failure) {
      if (signal.aborted) return false
      setSaved(null)
      setWeek([])
      setVersion((value) => value + 1)
      if (!handle(failure)) setLoadError(errorMessage(failure))
      return false
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    lifetime.current = controller
    void load(controller.signal)
    return () => controller.abort()
    // Mount-scoped resource; denial is read from a ref and reloads are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function reload() {
    if (lifetime.current) void load(lifetime.current.signal)
  }

  async function finish() {
    const signal = lifetime.current?.signal
    if (blocked || wait > 0 || !hasOpenDay || !signal) return
    setFinishError(null)
    setSaving(true)
    let current = saved
    try {
      const changes = week
        .map((day, index) => weeklyPatch(index + 1, day))
        .filter(
          (patch, index) =>
            JSON.stringify(patch) !==
            JSON.stringify(weeklyPatch(index + 1, weeklyDraft(current.data.days[index]))),
        )
      if (changes.length) {
        current = await saveWeeklyDays(changes, current.tag, signal)
        if (signal.aborted) return
        // Keep the new revision: if only the next request fails, retrying skips this write.
        setSaved(current)
        setWeek(current.data.days.map(weeklyDraft))
      }
      const user = await completeAdminSetup(signal)
      if (!signal.aborted) onCompleted(user)
    } catch (failure) {
      if (signal.aborted || handle(failure)) return
      const uncertain =
        failure instanceof ScheduleOutcomeUnknownError || !(failure instanceof ApiError)
      setFinishError(
        uncertain
          ? 'Não recebemos a confirmação do servidor. Confira os dias e tente concluir novamente.'
          : failure.message,
      )
      if (uncertain || failure.status === 409 || failure.status >= 500) {
        if (failure instanceof ApiError && failure.status === 409) onRefused()
        if (await load(signal, current))
          setFinishError(
            'O calendário foi atualizado com os dados do servidor. Confira os dias e conclua novamente.',
          )
      }
    } finally {
      if (!signal.aborted) setSaving(false)
    }
  }

  return {
    ready: saved !== null,
    week,
    setWeek,
    version,
    blocked,
    loading,
    saving,
    loadError,
    finishError,
    setFinishError,
    wait,
    hasOpenDay,
    reload,
    finish,
  }
}

export type SetupWeek = ReturnType<typeof useSetupWeek>
