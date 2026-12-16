import { useRef, type RefObject } from 'react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useModalDialog } from '@/hooks/useModalDialog'
import type { AdminService } from '@/lib/adminService'

export function DeleteServiceDialog({
  service,
  pending,
  wait,
  error,
  onClose,
  onConfirm,
  triggerFocus,
  fallbackFocus,
}: {
  service: AdminService
  pending: boolean
  wait: number
  error: string | null
  onClose: () => void
  onConfirm: () => void
  triggerFocus: RefObject<HTMLElement | null>
  fallbackFocus: RefObject<HTMLElement | null>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog, triggerFocus, fallbackFocus)
  return (
    <dialog
      ref={dialog}
      className="cancel-dialog"
      aria-labelledby="service-delete-title"
      aria-describedby="service-delete-copy"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <h3 id="service-delete-title">Excluir {service.name}?</h3>
      <p id="service-delete-copy">
        A exclusão não pode ser desfeita. Serviços que já têm reservas não podem ser excluídos, mas
        podem ficar inativos.
      </p>
      <Feedback message={error} error />
      <div className="booking-details-actions">
        {/* The safe choice comes first, so it gets the initial focus. */}
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Manter serviço
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={pending || wait > 0}
          onClick={onConfirm}
        >
          {pending ? 'Excluindo…' : wait ? `Aguarde ${wait}s` : 'Excluir serviço'}
        </Button>
      </div>
    </dialog>
  )
}
