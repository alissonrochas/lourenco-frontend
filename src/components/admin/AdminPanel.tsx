import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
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
import { ScheduleDashboard } from './ScheduleDashboard'
import { useScheduleNavigationGuard } from '@/hooks/useScheduleNavigationGuard'
import { useAdminFocusVisibility } from '@/hooks/useAdminFocusVisibility'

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
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleDirty, setScheduleDirty] = useState(false)
  const [date, setDate] = useState(todayInSaoPaulo)
  // Saving in a section must finish before another section is opened.
  const [busy, setBusy] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const navigation = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const revealFocusedControl = useAdminFocusVisibility(navigation)

  useLayoutEffect(() => {
    const nav = navigation.current
    const shell = panel.current?.closest<HTMLElement>('.site-shell')
    const header = shell?.querySelector<HTMLElement>('.site-header')
    if (!shell || !header) return
    const measure = () => {
      const height = nav && getComputedStyle(nav).position === 'fixed'
        ? nav.getBoundingClientRect().height
        : 0
      shell.style.setProperty('--panel-bar', `${height}px`)
      // Enlarged desktop labels may need their own row below the brand.
      const brand = shell.querySelector<HTMLElement>('.site-brand')
      const stacked = nav && brand && getComputedStyle(nav).position === 'absolute'
        && nav.getBoundingClientRect().left < brand.getBoundingClientRect().right + 8
      if (nav) nav.style.top = stacked ? `${header.getBoundingClientRect().height}px` : ''
      shell.style.setProperty('--admin-navigation-reserve', `${stacked ? nav.getBoundingClientRect().height : 0}px`)
      shell.style.setProperty('--admin-header-height', `${header.getBoundingClientRect().height}px`)
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    if (nav) observer?.observe(nav)
    observer?.observe(header)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      shell.style.removeProperty('--panel-bar')
      shell.style.removeProperty('--admin-header-height')
      shell.style.removeProperty('--admin-navigation-reserve')
      nav?.style.removeProperty('top')
    }
  }, [session.pending])

  const allowNavigation = useScheduleNavigationGuard(scheduleOpen && scheduleDirty, scheduleOpen && busy)

  function go(next: Section) {
    if (!allowNavigation()) return
    flushSync(() => { setSection(next); setScheduleOpen(false) })
    document.documentElement.scrollTop = 0
  }
  function openAgenda() {
    go('agenda')
    // The button that was pressed is gone, so keyboard focus moves to the new section.
    content.current?.focus({ preventScroll: true })
  }

  return (
    <div ref={panel} className="admin-app" onFocusCapture={revealFocusedControl}>
      <NotificationsButton />
      <ProfileMenu user={user} pending={session.pending} blocked={scheduleOpen && busy} onLogout={() => { if (allowNavigation()) void session.logout() }} />
      {!session.pending && (
        <nav ref={navigation} className="admin-sections" aria-label="Seções administrativas">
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
          {section === 'settings' && (scheduleOpen ? (
            <ScheduleDashboard
              onDenied={session.deny}
              onBusy={setBusy}
              onDirtyChange={setScheduleDirty}
              onBack={() => {
                if (!allowNavigation()) return
                flushSync(() => setScheduleOpen(false))
                content.current?.querySelector<HTMLElement>('#schedule-settings-link')?.focus()
              }}
            />
          ) : (
            <SettingsDashboard onOpenSchedule={() => {
              flushSync(() => setScheduleOpen(true))
              content.current?.querySelector<HTMLElement>('#schedule-title')?.focus()
            }} />
          ))}
        </div>
      )}
    </div>
  )
}
