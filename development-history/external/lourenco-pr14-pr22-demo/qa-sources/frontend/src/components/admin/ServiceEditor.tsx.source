import { useState, type FormEvent, type RefObject } from 'react'
import {
  Calendar,
  ChevronDown,
  Clock,
  Database,
  EyeOff,
  Save,
  TextAlignStart,
} from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import {
  emptyServiceDraft,
  serviceChanges,
  serviceDraft,
  validateService,
  type AdminService,
  type ServiceInput,
} from '@/lib/adminService'
import { suggestIcon } from '@/lib/serviceIcon'
import { PanelFormHeader } from './PanelFormHeader'
import { ServiceIconPicker } from './ServiceIconPicker'

/** Every 5 minutes up to 2 hours and then every 30, up to the limit of 8 hours. */
const durations = [
  ...Array.from({ length: 24 }, (_, index) => (index + 1) * 5),
  ...Array.from({ length: 12 }, (_, index) => 150 + index * 30),
]
const states = [
  { active: true, label: 'Ativo', Icon: Calendar },
  { active: false, label: 'Inativo', Icon: EyeOff },
]

/** The screen that creates or edits one service. */
export function ServiceEditor({
  service,
  blocked,
  pending,
  wait,
  error,
  titleRef,
  onSave,
  onClose,
}: {
  service: AdminService | null
  blocked: boolean
  pending: boolean
  wait: number
  error: string | null
  titleRef: RefObject<HTMLHeadingElement | null>
  onSave: (input: Partial<ServiceInput>) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(() =>
    service ? serviceDraft(service) : { ...emptyServiceDraft, duration: '30' },
  )
  const [formError, setFormError] = useState<string | null>(null)
  // A duration saved with another value stays available.
  const options = service
    ? [...new Set([...durations, service.durationMinutes])].sort((a, b) => a - b)
    : durations

  function submit(event: FormEvent) {
    event.preventDefault()
    if (blocked) return
    const result = validateService(draft)
    if (!result.data) return setFormError(result.error)
    const input = service ? serviceChanges(service, result.data) : result.data
    if (!Object.keys(input).length) return setFormError('Nenhuma alteração foi informada.')
    setFormError(null)
    onSave(input)
  }

  return (
    <section className="panel-form" aria-labelledby="service-editor-title">
      <PanelFormHeader
        id="service-editor-title"
        title={service ? 'Editar serviço' : 'Novo serviço'}
        intro={
          service
            ? 'Altere os dados do serviço. As reservas já feitas não mudam.'
            : 'Cadastre um novo serviço para a sua barbearia.'
        }
        back="Voltar para Serviços"
        disabled={pending}
        titleRef={titleRef}
        onClose={onClose}
      />
      <form
        aria-label={service ? 'Editar serviço' : 'Cadastrar serviço'}
        onSubmit={submit}
        noValidate
      >
        <fieldset disabled={blocked}>
          <legend className="sr-only">Dados do serviço</legend>
          <div className="service-identity">
            <div className="panel-field">
              <label htmlFor="service-icon">Ícone</label>
              <ServiceIconPicker
                id="service-icon"
                icon={draft.icon ?? suggestIcon(draft.name)}
                onChange={(icon) => setDraft({ ...draft, icon })}
              />
            </div>
            <div className="panel-field">
              <label htmlFor="service-name" data-required>
                Nome do serviço
              </label>
              <div className="panel-input">
                <input
                  id="service-name"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder="Ex.: Corte, Barba, Corte + Barba"
                  maxLength={120}
                  autoComplete="off"
                  required
                />
              </div>
            </div>
          </div>
          <div className="panel-field">
            <label htmlFor="service-price" data-required>
              Preço
            </label>
            <div className="panel-input">
              <Database aria-hidden="true" />
              <input
                id="service-price"
                value={draft.price}
                onChange={(event) => setDraft({ ...draft, price: event.target.value })}
                placeholder="R$ 0,00"
                inputMode="decimal"
                maxLength={30}
                autoComplete="off"
                required
              />
            </div>
          </div>
          <div className="panel-field">
            <label htmlFor="service-duration" data-required>
              Duração
            </label>
            <div className="panel-input">
              <Clock aria-hidden="true" />
              <select
                id="service-duration"
                value={draft.duration}
                onChange={(event) => setDraft({ ...draft, duration: event.target.value })}
              >
                {options.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </div>
          </div>
          <div className="panel-field">
            <label htmlFor="service-description">
              Descrição <span>(opcional)</span>
            </label>
            <div className="panel-input">
              <TextAlignStart aria-hidden="true" />
              <textarea
                id="service-description"
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                placeholder="Ex.: Corte tradicional com acabamento."
                maxLength={1000}
                rows={2}
              />
            </div>
          </div>
          <div className="panel-field" role="radiogroup" aria-labelledby="service-status">
            <span id="service-status">Status</span>
            <div className="service-states">
              {states.map(({ active, label, Icon }) => (
                <label key={label}>
                  <input
                    type="radio"
                    name="service-status"
                    checked={draft.isActive === active}
                    onChange={() => setDraft({ ...draft, isActive: active })}
                  />
                  <Icon aria-hidden="true" />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </fieldset>
        <Feedback message={formError ?? error} error />
        <Button type="submit" className="panel-action" disabled={blocked}>
          {!pending && !wait && <Save aria-hidden="true" />}
          {pending ? 'Salvando…' : wait ? `Aguarde ${wait}s` : 'Salvar serviço'}
        </Button>
      </form>
    </section>
  )
}
