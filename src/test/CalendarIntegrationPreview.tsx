// Development-only harness for the existing calendar editor, absent from the approved navigation.
// Uses the real session hook and API; never grants authority or bypasses CSRF.
import { createRoot } from 'react-dom/client'
import { ScheduleDashboard } from '@/components/admin/ScheduleDashboard'
import { Feedback } from '@/components/Feedback'
import { useAdminSession } from '@/hooks/useAdminSession'
import { AdminPage } from '@/pages/AdminPage'
import '../index.css'

export function CalendarIntegrationPreview() {
  const session = useAdminSession()
  if (session.status === 'checking') return <p role="status">Verificando sessão…</p>
  if (session.status === 'unavailable') return <Feedback message={session.error} error />
  if (session.status !== 'authenticated') return <AdminPage />
  return <main className="site-content">
    <ScheduleDashboard onDenied={session.deny} onBusy={() => {}} />
  </main>
}

if (!import.meta.env.DEV) throw new Error('Browser fixture is development-only')
createRoot(document.getElementById('calendar-fixture')!).render(<CalendarIntegrationPreview />)
