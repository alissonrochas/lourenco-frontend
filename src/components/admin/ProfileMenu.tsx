import { useLayoutEffect, useRef } from 'react'
import { CircleUserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AdminUser } from '@/lib/api'

export function ProfileMenu({
  user,
  pending,
  onLogout,
  blocked = false,
}: {
  user: AdminUser
  pending: boolean
  blocked?: boolean
  onLogout: () => void
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  // Be ready for the first interaction as soon as the menu is painted.
  useLayoutEffect(() => {
    function close(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) menu.current?.removeAttribute('open')
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  return (
    <details
      ref={menu}
      className="profile-menu"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !menu.current?.open) return
        menu.current.open = false
        menu.current.querySelector('summary')?.focus()
      }}
    >
      <summary aria-label="Perfil">
        <CircleUserRound aria-hidden="true" />
      </summary>
      <div>
        {user.fullName && <strong>{user.fullName}</strong>}
        <p>{user.email}</p>
        <Button type="button" variant="outline" size="sm" onClick={onLogout} disabled={pending || blocked}>
          {pending ? 'Saindo…' : 'Sair da gestão'}
        </Button>
      </div>
    </details>
  )
}
