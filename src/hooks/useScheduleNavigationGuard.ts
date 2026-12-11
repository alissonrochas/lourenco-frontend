import { useLayoutEffect } from 'react'

// Register before BrowserRouter's listener. On Window (the popstate target),
// an earlier router listener can render/unmount the editor before a late guard runs.
// Inactive outside this editor; no history entries are added or replaced.
let activePopGuard: ((event: PopStateEvent) => void) | undefined
const dispatchPopGuard = (event: PopStateEvent) => activePopGuard?.(event)
if (typeof window !== 'undefined') window.addEventListener('popstate', dispatchPopGuard, true)
if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener('popstate', dispatchPopGuard, true)
})

export function confirmScheduleDiscard(dirty: boolean) {
  return !dirty || window.confirm('Descartar alterações não salvas do calendário?')
}

/** Local guard for the retained editor; does not change the application's router. */
export function useScheduleNavigationGuard(dirty: boolean, pending: boolean) {
  useLayoutEffect(() => {
    if (!dirty && !pending) return
    const pathname = window.location.pathname
    // BrowserRouter in the installed React Router assigns idx to its own history entries.
    const index = window.history.state?.idx as number | undefined
    let restoring = false
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const click = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return
      const target = new URL(link.href)
      if (target.origin !== location.origin || target.pathname === pathname) return
      if (pending || !confirmScheduleDiscard(dirty)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }
    const pop = (event: PopStateEvent) => {
      if (restoring) { restoring = false; return }
      if (window.location.pathname === pathname) return
      const next = event.state?.idx as number | undefined
      if (typeof index !== 'number' || typeof next !== 'number' || index === next) return
      if (pending || !confirmScheduleDiscard(dirty)) {
        event.stopImmediatePropagation()
        restoring = true
        window.history.go(index - next)
      }
    }
    window.addEventListener('beforeunload', unload)
    window.addEventListener('click', click, true)
    activePopGuard = pop
    return () => {
      window.removeEventListener('beforeunload', unload)
      window.removeEventListener('click', click, true)
      if (activePopGuard === pop) activePopGuard = undefined
    }
  }, [dirty, pending])
  return () => !pending && confirmScheduleDiscard(dirty)
}
