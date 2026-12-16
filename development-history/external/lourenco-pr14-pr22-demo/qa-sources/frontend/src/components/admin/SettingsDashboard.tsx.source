import { useRef, useState } from 'react'
import { ChevronRight, Clock, Info, ShieldCheck, type LucideIcon } from 'lucide-react'
import { PlannedDialog } from './PlannedDialog'

type Item = { title: string; summary: string; Icon: LucideIcon; plans: string[] }

const items: Item[] = [
  {
    title: 'Horário de funcionamento',
    summary: 'Dias e horários de atendimento',
    Icon: Clock,
    plans: [
      'Aqui será possível configurar as outras semanas, de forma semelhante ao primeiro acesso, com horários de atendimento e intervalos personalizados para um ou vários dias.',
      'Os dias que não forem configurados seguirão a última configuração feita para o mesmo dia da semana.',
    ],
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

/** None of the settings is ready: each one only says what is planned. */
export function SettingsDashboard() {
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
              aria-haspopup="dialog"
              onClick={(event) => {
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
