import { useEffect, type RefObject } from 'react'

/** Opens a native modal and returns focus to its trigger, or to the fallback when it is gone. */
export function useModalDialog(
  dialog: RefObject<HTMLDialogElement | null>,
  triggerFocus: RefObject<HTMLElement | null>,
  fallbackFocus: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const element = dialog.current!
    const trigger =
      triggerFocus.current ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    const fallback = fallbackFocus.current
    element.showModal()
    return () => {
      element.close()
      if (trigger?.isConnected && !trigger.matches(':disabled')) trigger.focus()
      else fallback?.focus()
    }
  }, [dialog, triggerFocus, fallbackFocus])
}
