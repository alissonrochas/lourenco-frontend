import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminServices } from '@/hooks/useAdminServices'
import { useSetupWeek } from '@/hooks/useSetupWeek'
import type { AdminUser } from '@/lib/api'
import { SetupBreaksStep } from './SetupBreaksStep'
import { SetupIntro, type SetupBack } from './SetupIntro'
import { SetupScheduleStep } from './SetupScheduleStep'
import { SetupServicesStep } from './SetupServicesStep'

const steps = ['Bem-vindo', 'Serviços', 'Atendimento', 'Intervalos']
const ignoreBusy = () => {}

function SetupMap({
  step,
  disabled,
  onBack,
}: {
  step: number
  disabled: boolean
  onBack: (step: number) => void
}) {
  // The welcome has nothing to fill in, so it counts as done as soon as it is shown.
  const next = Math.max(step, 1)
  return (
    <nav aria-label="Progresso da configuração">
      <ol className="setup-map">
        {steps.map((label, index) => {
          const state = index < next ? 'done' : index === next ? 'next' : 'todo'
          const content = (
            <>
              <span className="setup-map-dot" aria-hidden="true">
                {state === 'done' && <Check />}
              </span>
              <span>{label}</span>
            </>
          )
          return (
            <li
              key={label}
              data-state={state}
              aria-current={step === index ? 'step' : undefined}
            >
              {index < step ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBack(index)}
                  aria-label={`${label}, etapa concluída, voltar`}
                >
                  {content}
                </button>
              ) : (
                <span>{content}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function SetupWizard({
  onDenied,
  onCompleted,
}: {
  onDenied: (error: unknown) => void
  onCompleted: (user: AdminUser) => void
}) {
  const services = useAdminServices(onDenied, ignoreBusy)
  const schedule = useSetupWeek({ onDenied, onCompleted, onRefused: services.refresh })
  const [step, setStep] = useState(0)
  const panels = useRef<HTMLDivElement>(null)
  const shownStep = useRef(step)

  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    const title = panels.current?.querySelector<HTMLElement>(':scope > :not([hidden]) h2')
    title?.focus()
  }, [step])

  const busy = schedule.saving || services.pending
  const map = <SetupMap step={step} disabled={busy} onBack={setStep} />
  const backTo = (index: number): SetupBack => ({
    label: steps[index],
    disabled: busy,
    onClick: () => setStep(index),
  })

  return (
    <>
      {step > 0 && map}

      {/* Steps stay mounted so going back never discards what was filled in. */}
      <div ref={panels} className="setup-panels">
        <div hidden={step !== 0}>
          <section className="setup-welcome" aria-labelledby="setup-welcome-title">
            <SetupIntro id="setup-welcome-title" title="Bem-vindo, Barbeiro">
              No seu primeiro acesso, vamos configurar seu site em três etapas e você já está
              pronto para começar a atender.
            </SetupIntro>
            <div className="setup-welcome-start">
              <Button type="button" size="lg" onClick={() => setStep(1)}>
                Começar
                <ArrowRight aria-hidden="true" />
              </Button>
              {step === 0 && map}
            </div>
          </section>
        </div>
        <div hidden={step !== 1}>
          <SetupServicesStep flow={services} back={backTo(0)} onContinue={() => setStep(2)} />
        </div>
        <div hidden={step !== 2}>
          <SetupScheduleStep flow={schedule} back={backTo(1)} onContinue={() => setStep(3)} />
        </div>
        <div hidden={step !== 3}>
          <SetupBreaksStep flow={schedule} back={backTo(2)} />
        </div>
      </div>
    </>
  )
}
