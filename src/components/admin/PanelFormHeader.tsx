import type { RefObject } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** The top of a screen that replaces a list, with the way back to it. */
export function PanelFormHeader({
  id,
  title,
  intro,
  back,
  disabled,
  titleRef,
  onClose,
}: {
  id: string
  title: string
  intro: string
  back: string
  disabled: boolean
  titleRef: RefObject<HTMLHeadingElement | null>
  onClose: () => void
}) {
  return (
    <>
      <header>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={back}
          disabled={disabled}
          onClick={onClose}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <h3 id={id} className="panel-title" ref={titleRef} tabIndex={-1}>
          {title}
        </h3>
      </header>
      <p className="panel-intro">{intro}</p>
    </>
  )
}
