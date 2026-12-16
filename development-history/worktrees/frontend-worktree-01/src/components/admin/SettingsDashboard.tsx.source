import { useRef, useState, type RefObject } from 'react'
import { ChevronRight, Clock, Info, ShieldCheck, type LucideIcon } from 'lucide-react'
import { useModalDialog } from '@/hooks/useModalDialog'
import { Button } from '@/components/ui/button'
import { contact } from '@/lib/contact'
import { policyHref, releaseLabel } from '@/lib/contactConfig'

type Item = { title: string; summary: string; Icon: LucideIcon }

const items: Item[] = [
  {
    title: 'Horário de funcionamento',
    summary: 'Dias e horários de atendimento',
    Icon: Clock,
  },
  {
    title: 'Segurança',
    summary: 'Login, senha e sessão',
    Icon: ShieldCheck,
  },
  {
    title: 'Sobre',
    summary: 'Versão do app, termos e privacidade',
    Icon: Info,
  },
]

/** Shows actual information; no planned action is presented as an implemented setting. */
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
      <p className="settings-version">{releaseLabel(contact.release)}</p>
      {selected && (
        <SettingsInfoDialog
          title={selected.title}
          triggerFocus={trigger}
          fallbackFocus={title}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}


function SettingsInfoDialog({ title, triggerFocus, fallbackFocus, onClose }: {
  title: string
  triggerFocus: RefObject<HTMLElement | null>
  fallbackFocus: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog, triggerFocus, fallbackFocus)
  const privacy = policyHref(contact.privacy), terms = policyHref(contact.terms)
  return <dialog ref={dialog} className="cancel-dialog panel-dialog" aria-labelledby="settings-info-title"
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div>
      <h3 id="settings-info-title">{title === 'Sobre' ? 'Sobre a Lourenço Barbearia' : 'Segurança e acesso'}</h3>
      {title === 'Sobre' ? <>
        <p>{releaseLabel(contact.release)}</p>
        <p>Agendamentos e gestão da barbearia. A reserva só é confirmada após a resposta do servidor.</p>
        {privacy ? <p><a href={privacy} target="_blank" rel="noopener noreferrer">Política de privacidade</a></p> : <p>Política de privacidade ainda não publicada.</p>}
        {terms ? <p><a href={terms} target="_blank" rel="noopener noreferrer">Termos de uso</a></p> : <p>Termos de uso ainda não publicados.</p>}
      </> : <>
        <p>O acesso exige uma sessão administrativa válida. Permissões e expiração são verificadas pelo servidor.</p>
        <p>Para encerrar a sessão, abra Perfil e use Sair da gestão.</p>
        <p>Alterar e-mail, senha ou duração da sessão ainda não está disponível neste painel. A recuperação de acesso exige atendimento pelo responsável técnico.</p>
      </>}
      <Button type="button" className="panel-action" onClick={onClose}>Fechar</Button>
    </div>
  </dialog>
}
