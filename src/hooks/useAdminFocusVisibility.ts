import { useEffect, useRef, type FocusEvent, type RefObject } from 'react'

/** Native Tab scrolling does not account for the panel's fixed bottom navigation. */
export function useAdminFocusVisibility(navigation: RefObject<HTMLElement | null>) {
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  return (event: FocusEvent<HTMLElement>) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    const target = event.target
    // Top-layer dialogs cover the navigation; moving the background is incorrect.
    if (!(target instanceof HTMLElement) || target.closest('dialog[open]')) return
    if (navigation.current?.contains(target)) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      if (!target.isConnected || document.activeElement !== target) return
      const bar = navigation.current
      if (!bar) return
      const rect = target.getBoundingClientRect()
      if (!rect.height) return
      const top = (window.visualViewport?.offsetTop ?? 0) + 12
      const bottom = Math.min(getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight,
        window.visualViewport ? window.visualViewport.offsetTop + window.visualViewport.height : innerHeight) - 12
      const delta = rect.height > bottom - top || rect.top < top
        ? rect.top - top : Math.max(0, rect.bottom - bottom)
      if (delta) window.scrollBy({ top: delta, behavior: 'instant' })
    })
  }
}
