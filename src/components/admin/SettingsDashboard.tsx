import { useRef, useState } from 'react'
import { ChevronRight, Clock, Info, ShieldCheck, type LucideIcon } from 'lucide-react'
import { PlannedDialog } from './PlannedDialog'

type Item = { title: string; summary: string; Icon: LucideIcon; plans: string[] }

const items: Item[] = [
  {
    title: 'Horário de funcionamento',
    summary: 'Dias e horários de atendimento',
    Icon: Clock,
    plans: [],
  },
  {
    title: 'Segurança',
    summary: 'Login, senha e sessão',
    Icon: ShieldCheck,
    plans: ['Alteração de e-mail, senha e duração da sessão.'],
  },
  {
    title: 'Sobre',
    summary: 'Versão do app, termos e privacidade',
    Icon: Info,
    plans: ['pipipopopo'],
  },
]

/** Calendar settings use the existing editor; other entries remain planned. */
export function SettingsDashboard({ onOpenSchedule }: { onOpenSchedule: () => void }) {
  const [selected, setSelected] = useState<Item | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  return (
    <section className="settings" aria-labelledby="settings-title">
      <header>
        <h3 id="settings-title" className="panel-title" ref={title} tabIndex={-1}>
          Configurações
        </h3>
        <p className="panel-intro">Gerencie a barbearia e personalize o aplicativo.</p>
      </header>
      <ul className="settings-list">
        {items.map((item) => (
          <li key={item.title}>
            <button
              type="button"
              id={item.title === 'Horário de funcionamento' ? 'schedule-settings-link' : undefined}
              aria-haspopup={item.title === 'Horário de funcionamento' ? undefined : 'dialog'}
              onClick={(event) => {
                if (item.title === 'Horário de funcionamento') { onOpenSchedule(); return }
                trigger.current = event.currentTarget
                setSelected(item)
              }}
            >
              <span className="settings-icon">
                <item.Icon aria-hidden="true" />
              </span>
              <span className="settings-text">
                <strong>{item.title}</strong>
                <span>{item.summary}</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="settings-version">v1.0.0</p>
      {selected && (
        <PlannedDialog
          title={selected.title}
          plans={selected.plans}
          triggerFocus={trigger}
          fallbackFocus={title}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}
