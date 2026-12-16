import { useEffect, useRef, useState } from 'react'
import {
  ApiError,
  BookingActionUnknownError,
  changeAdminBooking,
  getAllAdminBookings,
  isSessionDenied,
  type BookingAction,
} from '@/lib/api'
import {
  bookingState,
  type AdminBooking,
  type AdminBookingList,
  type BookingFilters,
} from '@/lib/adminBooking'

const deadline = (failure: unknown) =>
  failure instanceof ApiError && failure.status === 429
    ? Date.now() + (failure.retryAfterSeconds ?? 60) * 1000
    : 0

export function useAdminBookings(
  onDenied: (error: unknown) => void,
  initial: BookingFilters,
) {
  const [query, setQuery] = useState(initial)
  const [data, setData] = useState<AdminBookingList | null>(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [undoable, setUndoable] = useState<AdminBooking | null>(null)
  const [listRetryAt, setListRetryAt] = useState(0)
  const [writeRetryAt, setWriteRetryAt] = useState(0)
  const [dialog, setDialog] = useState<{ id: number; mode: 'details' | 'cancel' } | null>(null)
  const [pending, setPending] = useState(false)
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const alive = useRef(false)
  const writing = useRef(false)
  const post = useRef<AbortController | null>(null)
  const selected = data?.data.find((booking) => booking.id === dialog?.id) ?? null

  useEffect(() => {
    alive.current = true
    const currentPost = post
    return () => {
      alive.current = false
      currentPost.current?.abort()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getAllAdminBookings(query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setLoading(false)
        setNeedsRefresh(false)
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        setData(null)
        setLoading(false)
        if (isSessionDenied(failure)) {
          onDenied(failure)
          return
        }
        setListRetryAt(deadline(failure))
        setLoadError(
          failure instanceof ApiError
            ? failure.message
            : 'Não foi possível carregar as reservas. Atualize a consulta.',
        )
      })
    return () => controller.abort()
  }, [query, revision, onDenied])

  function dismiss() {
    setError(null)
    setNotice(null)
    setUndoable(null)
  }
  function refresh(next = query) {
    if (writing.current || Date.now() < listRetryAt) return false
    setData(null)
    setLoading(true)
    setDialog(null)
    setLoadError(null)
    dismiss()
    setQuery(next)
    setRevision((value) => value + 1)
    return true
  }
  function open(booking: AdminBooking, mode: 'details' | 'cancel' = 'details') {
    if (writing.current || (mode === 'cancel' && bookingState(booking) !== 'pending')) return
    dismiss()
    setDialog({ id: booking.id, mode })
  }
  function close() {
    if (writing.current) return
    setDialog(null)
    setError(null)
  }

  async function write(
    booking: AdminBooking,
    action: BookingAction,
    success: string,
    body?: { reason: string },
  ) {
    if (writing.current || needsRefresh || Date.now() < writeRetryAt) return
    writing.current = true
    setPending(true)
    dismiss()
    const controller = new AbortController()
    post.current = controller
    try {
      const saved = await changeAdminBooking(booking.id, action, body, controller.signal)
      if (!alive.current) return
      // The answer is the booking as stored, so the list does not need to be reloaded.
      setData(
        (current) =>
          current && {
            ...current,
            data: current.data.map((item) => (item.id === saved.id ? saved : item)),
          },
      )
      setDialog(null)
      setNotice(success)
      if (action === 'complete') setUndoable(saved)
    } catch (failure) {
      if (!alive.current) return
      if (isSessionDenied(failure)) {
        setData(null)
        setDialog(null)
        onDenied(failure)
        return
      }
      setWriteRetryAt(deadline(failure))
      if (
        failure instanceof BookingActionUnknownError ||
        (failure instanceof ApiError && failure.status >= 500)
      ) {
        setError(
          failure instanceof ApiError && failure.status === 503
            ? 'Gestão de reservas temporariamente indisponível. Atualize a lista antes de tentar novamente.'
            : new BookingActionUnknownError().message,
        )
        setNeedsRefresh(true)
        setDialog(null)
        setData(null)
      } else if (failure instanceof ApiError && [404, 409].includes(failure.status)) {
        setError(
          failure.status === 404
            ? 'Reserva não encontrada. Atualize a lista.'
            : 'A ação não foi permitida. Atualize a lista para conferir o estado atual.',
        )
        setNeedsRefresh(true)
        setDialog(null)
      } else
        setError(
          failure instanceof ApiError
            ? failure.message
            : 'Não foi possível preparar o envio. Tente novamente.',
        )
    } finally {
      writing.current = false
      if (alive.current) setPending(false)
    }
  }

  async function complete(booking: AdminBooking) {
    await write(booking, 'complete', `Atendimento de ${booking.customer.name} concluído.`)
  }
  async function reopen(booking: AdminBooking) {
    await write(booking, 'reopen', `Atendimento de ${booking.customer.name} voltou para pendente.`)
  }
  async function cancel(reason: string) {
    if (!selected) return
    await write(selected, 'cancel', `Reserva #${selected.id} cancelada. Histórico preservado.`, {
      reason: reason.trim(),
    })
  }

  return {
    query,
    data,
    loading,
    loadError,
    error,
    notice,
    undoable,
    listRetryAt,
    writeRetryAt,
    selected,
    mode: dialog?.mode,
    pending,
    needsRefresh,
    refresh,
    open,
    close,
    complete,
    reopen,
    cancel,
    dismiss,
  }
}
export type AdminBookingsFlow = ReturnType<typeof useAdminBookings>
