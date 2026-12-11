import { useEffect, useRef, useState } from 'react'
import { AdminCreateUnknownError, ApiError, errorMessage, isSessionDenied } from '@/lib/api'

/** Sends one creation at a time. After an uncertain result, nothing else can be sent. */
export function useAdminWrite(
  onDenied: (error: unknown) => void,
  onBusy: (busy: boolean) => void,
) {
  const [pending, setPending] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryAt, setRetryAt] = useState(0)
  const writing = useRef(false)
  const alive = useRef(false)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    alive.current = true
    const current = request
    return () => {
      alive.current = false
      current.current?.abort()
    }
  }, [])

  async function send<T>(
    create: (signal: AbortSignal) => Promise<T>,
    onSaved: (saved: T) => void,
    onFailed?: (failure: unknown) => void,
  ) {
    if (writing.current || uncertain || Date.now() < retryAt) return
    writing.current = true
    setPending(true)
    setError(null)
    onBusy(true)
    const controller = new AbortController()
    request.current = controller
    try {
      const saved = await create(controller.signal)
      if (alive.current) onSaved(saved)
    } catch (failure) {
      if (!alive.current) return
      if (isSessionDenied(failure)) return onDenied(failure)
      if (failure instanceof ApiError && failure.status === 429)
        setRetryAt(Date.now() + (failure.retryAfterSeconds ?? 60) * 1000)
      setUncertain(failure instanceof AdminCreateUnknownError)
      setError(errorMessage(failure))
      onFailed?.(failure)
    } finally {
      writing.current = false
      onBusy(false)
      if (alive.current) setPending(false)
    }
  }

  return { pending, uncertain, error, retryAt, setError, send }
}
