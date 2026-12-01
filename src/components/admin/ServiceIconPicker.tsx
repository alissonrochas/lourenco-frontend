import { useEffect, useRef, useState, type RefObject } from 'react'
import { ChevronDown } from 'lucide-react'
import { useModalDialog } from '@/hooks/useModalDialog'
import { serviceIcons, type ServiceIconName } from '@/lib/serviceIcon'
import { ServiceIcon } from '@/components/ServiceIcon'

/** Shows the current icon and opens the choices. */
export function ServiceIconPicker({
  id,
  icon,
  onChange,
}: {
  id: string
  icon: ServiceIconName
  onChange: (icon: ServiceIconName) => void
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        className="service-icon-trigger"
        aria-label={`Escolher ícone: ${serviceIcons.find(({ name }) => name === icon)?.label}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ServiceIcon icon={icon} />
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <IconDialog
          icon={icon}
          trigger={trigger}
          onClose={() => setOpen(false)}
          onChoose={(chosen) => {
            onChange(chosen)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

function IconDialog({
  icon,
  trigger,
  onClose,
  onChoose,
}: {
  icon: ServiceIconName
  trigger: RefObject<HTMLButtonElement | null>
  onClose: () => void
  onChoose: (icon: ServiceIconName) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog, trigger, trigger)
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="cancel-dialog panel-dialog"
      aria-labelledby="service-icon-title"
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
        <h3 id="service-icon-title">Escolha o ícone</h3>
        <div className="service-icon-options">
          {serviceIcons.map(({ name, label }) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === icon}
              onClick={() => onChoose(name)}
            >
              <ServiceIcon icon={name} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}
