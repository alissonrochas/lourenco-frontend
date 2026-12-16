import { useEffect, useRef, useState } from 'react'
import { Clock, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Feedback } from '@/components/Feedback'
import { Button } from '@/components/ui/button'
import { useAdminServices } from '@/hooks/useAdminServices'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { formatServicePrice, type AdminService, type ServiceInput } from '@/lib/adminService'
import { suggestIcon } from '@/lib/serviceIcon'
import { plain } from '@/lib/text'
import { DeleteServiceDialog } from './DeleteServiceDialog'
import { ServiceEditor } from './ServiceEditor'
import { ServiceIcon } from '@/components/ServiceIcon'

export function ServicesDashboard({
  onDenied,
  onBusy,
}: {
  onDenied: (error: unknown) => void
  onBusy: (busy: boolean) => void
}) {
  const flow = useAdminServices(onDenied, onBusy)
  const [editor, setEditor] = useState<{ service: AdminService | null } | null>(null)
  const [deleting, setDeleting] = useState<AdminService | null>(null)
  const [search, setSearch] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const shown = useRef(editor)
  const wait = useRetryCountdown(flow.retryAt)
  const blocked = flow.pending || flow.loading || flow.needsRefresh || !flow.items || wait > 0
  const found = flow.items?.filter(({ name }) => plain(name).includes(plain(search.trim())))

  useEffect(() => {
    if (shown.current === editor) return
    shown.current = editor
    // The list and the form replace each other, so each one starts at its title.
    document.documentElement.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [editor])

  function show(next: typeof editor) {
    flow.dismiss()
    setEditor(next)
  }
  async function save(input: Partial<ServiceInput>) {
    const result = await flow.save(editor?.service?.id ?? null, input)
    if (result === 'failed') return
    setEditor(null)
    setSearch('')
  }
  async function remove() {
    if (deleting && (await flow.remove(deleting)) !== 'failed') setDeleting(null)
  }

  if (editor)
    return (
      <ServiceEditor
        service={editor.service}
        blocked={blocked}
        pending={flow.pending}
        wait={wait}
        error={flow.error}
        titleRef={title}
        onSave={(input) => void save(input)}
        onClose={() => show(null)}
      />
    )
  return (
    <section className="services" aria-labelledby="services-title">
      <header>
        <h3 id="services-title" className="panel-title" ref={title} tabIndex={-1}>
          Serviços
        </h3>
        <p className="panel-intro">Gerencie os serviços, preços e duração dos atendimentos.</p>
      </header>
      <div className="panel-input">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Buscar serviço"
          placeholder="Buscar serviço..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Feedback message={flow.notice} />
      {!deleting && <Feedback message={flow.error} error />}
      {flow.needsRefresh && !flow.loading && !flow.pending && (
        <p role="status">
          Atualize a lista para conferir os dados antes de outra alteração. Nada será reenviado
          automaticamente.
        </p>
      )}
      {flow.loading && !flow.items && <p role="status">Carregando serviços…</p>}
      {!flow.loading && !flow.pending && (!flow.items || flow.needsRefresh) && (
        <Button type="button" variant="outline" disabled={wait > 0} onClick={flow.refresh}>
          {wait ? `Aguarde ${wait}s para atualizar` : 'Atualizar serviços'}
        </Button>
      )}
      {found?.length === 0 && (
        <p role="status" className="home-empty">
          {flow.items?.length ? 'Nenhum serviço encontrado.' : 'Nenhum serviço cadastrado.'}
        </p>
      )}
      {!!found?.length && (
        <ul
          className="service-list"
          aria-label="Serviços cadastrados"
          aria-busy={flow.loading || flow.pending}
        >
          {found.map((service) => (
            <li key={service.id} data-inactive={!service.isActive || undefined}>
              <ServiceIcon icon={service.icon ?? suggestIcon(service.name)} />
              <div className="service-data">
                <h4>{service.name}</h4>
                <p>
                  <Clock aria-hidden="true" />
                  {service.durationMinutes} min
                  {!service.isActive && <span>Inativo</span>}
                </p>
              </div>
              <strong>{formatServicePrice(service.priceCents)}</strong>
              <div className="service-actions">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar serviço ${service.name}`}
                  disabled={blocked}
                  onClick={() => show({ service })}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Excluir serviço ${service.name}`}
                  aria-haspopup="dialog"
                  disabled={blocked}
                  onClick={(event) => {
                    trigger.current = event.currentTarget
                    flow.dismiss()
                    setDeleting(service)
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        className="panel-action"
        disabled={blocked}
        onClick={() => show({ service: null })}
      >
        <Plus aria-hidden="true" />
        Novo serviço
      </Button>
      {deleting && (
        <DeleteServiceDialog
          service={deleting}
          pending={flow.pending}
          wait={wait}
          error={flow.error}
          onClose={() => {
            flow.dismiss()
            setDeleting(null)
          }}
          onConfirm={() => void remove()}
          triggerFocus={trigger}
          fallbackFocus={title}
        />
      )}
    </section>
  )
}
