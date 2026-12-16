import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import type { useAdminServices } from '@/hooks/useAdminServices'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { emptyServiceDraft, formatServicePrice, validateService } from '@/lib/adminService'
import { SetupIntro, type SetupBack } from './SetupIntro'

export function SetupServicesStep({
  flow,
  back,
  onContinue,
}: {
  flow: ReturnType<typeof useAdminServices>
  back: SetupBack
  onContinue: () => void
}) {
  const wait = useRetryCountdown(flow.retryAt)
  const [draft, setDraft] = useState({ ...emptyServiceDraft })
  const [formError, setFormError] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const [continueError, setContinueError] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const returnFocus = useRef(false)
  const blocked = flow.pending || flow.loading || flow.needsRefresh || !flow.items || wait > 0
  const hasActiveService = flow.items?.some((service) => service.isActive) ?? false

  useEffect(() => {
    // Disabling the form while saving drops focus; return it for the next service.
    if (blocked || !returnFocus.current) return
    returnFocus.current = false
    form.current?.querySelector('input')?.focus()
  }, [blocked])

  async function add(event: FormEvent) {
    event.preventDefault()
    if (blocked) return
    setAdded(null)
    setContinueError(null)
    const result = validateService(draft)
    if (!result.data) {
      setFormError(result.error)
      return
    }
    setFormError(null)
    returnFocus.current = true
    if ((await flow.save(null, result.data)) === 'saved') {
      setDraft({ ...emptyServiceDraft })
      setAdded(result.data.name)
    }
  }

  function proceed() {
    if (blocked || !hasActiveService) return
    if (draft.name.trim() || draft.price.trim()) {
      setContinueError(
        'Há um serviço preenchido que ainda não foi adicionado. Adicione o serviço ou limpe os campos para continuar.',
      )
      return
    }
    setContinueError(null)
    setAdded(null)
    onContinue()
  }

  return (
    <section className="setup-step" aria-labelledby="setup-services-step">
      <SetupIntro id="setup-services-step" title="Serviços" back={back}>
        Cadastre o que a barbearia oferece. Cada serviço é salvo assim que você adiciona.
      </SetupIntro>

      <form
        ref={form}
        className="setup-form"
        aria-label="Cadastrar serviço"
        onSubmit={add}
        noValidate
      >
        <fieldset disabled={blocked}>
          <legend className="sr-only">Novo serviço</legend>
          <FormField
            id="setup-service-name"
            label="Nome do serviço"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            maxLength={120}
            autoComplete="off"
            required
          />
          <FormField
            id="setup-service-price"
            label="Preço (R$)"
            value={draft.price}
            onChange={(event) => setDraft({ ...draft, price: event.target.value })}
            inputMode="decimal"
            placeholder="45,90"
            maxLength={30}
            autoComplete="off"
            required
          />
          <FormField
            id="setup-service-duration"
            label="Duração (min)"
            value={draft.duration}
            onChange={(event) => setDraft({ ...draft, duration: event.target.value })}
            inputMode="numeric"
            maxLength={3}
            autoComplete="off"
            required
          />
          <Button type="submit" variant="outline">
            {flow.pending ? 'Adicionando…' : wait ? `Aguarde ${wait}s` : 'Adicionar'}
          </Button>
        </fieldset>
      </form>
      <Feedback message={formError} error />
      <Feedback message={flow.error} error />
      <Feedback message={added && `Serviço “${added}” adicionado.`} />
      {(!flow.items || flow.needsRefresh) && !flow.loading && !flow.pending && (
        <Button type="button" variant="secondary" disabled={wait > 0} onClick={flow.refresh}>
          {wait ? `Aguarde ${wait}s para atualizar` : 'Atualizar lista'}
        </Button>
      )}

      <h3 id="setup-services-title">Serviços cadastrados</h3>
      {flow.loading && !flow.items && <p role="status">Carregando serviços…</p>}
      {flow.items?.length === 0 && (
        <p className="booking-note">
          Nenhum serviço ainda. Adicione o primeiro para continuar.
        </p>
      )}
      {!!flow.items?.length && (
        <ul
          className="setup-services"
          aria-labelledby="setup-services-title"
          aria-busy={flow.loading}
        >
          {flow.items.map((service) => (
            <li key={service.id}>
              <span className="setup-service-name">
                {service.name}
                {!service.isActive && <small>Inativo</small>}
              </span>
              <span>{formatServicePrice(service.priceCents)}</span>
              <span>{service.durationMinutes} min</span>
            </li>
          ))}
        </ul>
      )}
      {!!flow.items?.length && !hasActiveService && (
        <p className="booking-note">
          Todos os serviços estão inativos. Adicione um serviço para continuar.
        </p>
      )}

      <div className="setup-finish">
        <Feedback message={continueError} error />
        <Button type="button" disabled={blocked || !hasActiveService} onClick={proceed}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  )
}
