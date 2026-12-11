import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SetupOrnament } from './SetupOrnament'

export type SetupBack = { label: string; disabled: boolean; onClick: () => void }

/** Title block shared by every setup screen, with an icon to return to the previous one. */
export function SetupIntro({
  id,
  title,
  back,
  children,
}: {
  id: string
  title: string
  back?: SetupBack
  children: ReactNode
}) {
  return (
    <div className="setup-intro">
      {back && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="setup-back"
          aria-label={`Voltar para ${back.label}`}
          title={`Voltar para ${back.label}`}
          disabled={back.disabled}
          onClick={back.onClick}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
      )}
      <SetupOrnament />
      <h2 id={id} tabIndex={-1}>
        {title}
      </h2>
      <p>{children}</p>
    </div>
  )
}
