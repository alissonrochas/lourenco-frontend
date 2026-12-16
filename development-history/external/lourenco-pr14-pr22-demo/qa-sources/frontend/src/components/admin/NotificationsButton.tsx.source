import { useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { PlannedDialog } from './PlannedDialog'

const plans = [
  'Verificar a possibilidade de adicionar PWA.',
  'Adicionar uma verificação automática de novos atendimentos, com notificação no celular pelo PWA.',
  'Adicionar nas configurações quais atendimentos devem ser notificados. Ex.: “Somente novos atendimentos nas próximas 2 horas”, “Somente novos atendimentos para hoje”.',
]

export function NotificationsButton() {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={button}
        type="button"
        className="notifications-button"
        aria-label="Notificações"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Bell aria-hidden="true" />
      </button>
      {open && (
        <PlannedDialog
          title="Notificações"
          plans={plans}
          triggerFocus={button}
          fallbackFocus={button}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
