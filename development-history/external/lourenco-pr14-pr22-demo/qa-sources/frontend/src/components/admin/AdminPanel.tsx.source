import { useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Calendar, House, Scissors, Settings, Users } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import type { useAdminSession } from '@/hooks/useAdminSession'
import type { AdminUser } from '@/lib/api'
import { todayInSaoPaulo } from '@/lib/booking'
import { BookingDashboard } from './BookingDashboard'
import { CustomersDashboard } from './CustomersDashboard'
import { HomeDashboard } from './HomeDashboard'
import { NotificationsButton } from './NotificationsButton'
import { ProfileMenu } from './ProfileMenu'
import { ServicesDashboard } from './ServicesDashboard'
import { SettingsDashboard } from './SettingsDashboard'

const sections = [
  { id: 'home', label: 'Início', Icon: House },
  { id: 'agenda', label: 'Agenda', Icon: Calendar },
  { id: 'services', label: 'Serviços', Icon: Scissors },
  { id: 'customers', label: 'Clientes', Icon: Users },
  { id: 'settings', label: 'Config.', Icon: Settings },
] as const
type Section = (typeof sections)[number]['id']

export function AdminPanel({
  session,
  user,
  titleRef,
}: {
  session: ReturnType<typeof useAdminSession>
  user: AdminUser
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const [section, setSection] = useState<Section>('home')
  const [date, setDate] = useState(todayInSaoPaulo)
  // Saving in a section must finish before another section is opened.
  const [busy, setBusy] = useState(false)
  const content = useRef<HTMLDivElement>(null)

  function go(next: Section) {
    flushSync(() => setSection(next))
    document.documentElement.scrollTop = 0
  }
  function openAgenda() {
    go('agenda')
    // The button that was pressed is gone, so keyboard focus moves to the new section.
    content.current?.focus({ preventScroll: true })
  }

  return (
    <div className="admin-app">
      <NotificationsButton />
      <ProfileMenu user={user} pending={session.pending} onLogout={session.logout} />
      {!session.pending && (
        <nav className="admin-sections" aria-label="Seções administrativas">
          {sections.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={section === id ? 'page' : undefined}
              disabled={busy}
              onClick={() => go(id)}
            >
              <Icon aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      )}
      <Feedback message={session.notice} />
      <Feedback message={session.error} error />
      {(session.pending || section !== 'home') && (
        <h2 className="sr-only">Área administrativa</h2>
      )}
      {!session.pending && (
        <div ref={content} tabIndex={-1} className="admin-section">
          {section === 'home' && (
            <HomeDashboard
              name={user.fullName}
              date={date}
              titleRef={titleRef}
              onDate={setDate}
              onAgenda={openAgenda}
              onDenied={session.deny}
            />
          )}
          {section === 'agenda' && (
            <BookingDashboard date={date} onDate={setDate} onDenied={session.deny} />
          )}
          {section === 'services' && (
            <ServicesDashboard onDenied={session.deny} onBusy={setBusy} />
          )}
          {section === 'customers' && (
            <CustomersDashboard onDenied={session.deny} onBusy={setBusy} />
          )}
          {section === 'settings' && <SettingsDashboard />}
        </div>
      )}
    </div>
  )
}
