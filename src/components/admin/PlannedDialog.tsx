import { useRef, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { useModalDialog } from '@/hooks/useModalDialog'

/** Says what is planned for something that is not ready. */
export function PlannedDialog({
  title,
  plans,
  triggerFocus,
  fallbackFocus,
  onClose,
}: {
  title: string
  plans: string[]
  triggerFocus: RefObject<HTMLElement | null>
  fallbackFocus: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog, triggerFocus, fallbackFocus)
  return (
    <dialog
      ref={dialog}
      className="cancel-dialog panel-dialog"
      aria-labelledby="planned-title"
      aria-describedby="planned-text"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The content fills the dialog, so only its backdrop is a direct target.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div>
        <p className="settings-topic">{title}</p>
        <h3 id="planned-title">Em desenvolvimento</h3>
        <ul id="planned-text" className="settings-plans">
          {plans.map((plan) => (
            <li key={plan}>{plan}</li>
          ))}
        </ul>
        <Button type="button" className="panel-action" onClick={onClose}>
          Entendi
        </Button>
      </div>
    </dialog>
  )
}
