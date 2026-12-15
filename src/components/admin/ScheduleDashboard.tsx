import { useRef, useState, useLayoutEffect, type FormEvent } from 'react'
import { Feedback } from '@/components/Feedback'
import { useAdminSchedule } from '@/hooks/useAdminSchedule'
import { useRetryCountdown } from '@/hooks/useRetryCountdown'
import { weekdays, type DayPatch, type ExceptionInput } from '@/lib/adminSchedule'
import { formatDate, formatTime, todayInSaoPaulo } from '@/lib/booking'
import { WeeklyScheduleForm, DateExceptionForm } from './ScheduleForms'
import { confirmScheduleDiscard } from '@/hooks/useScheduleNavigationGuard'
import { ScheduleConfirmDialog } from './ScheduleConfirmDialog'
export function ScheduleDashboard({
  onDenied,
  onBusy,
  onDirtyChange,
  onBack,
}: {
  onDenied: (failure: unknown) => void
  onBusy: (busy: boolean) => void
  onDirtyChange?: (dirty: boolean) => void
  onBack?: () => void
}) {
  const flow = useAdminSchedule(onDenied, onBusy),
    wait = useRetryCountdown(flow.retryAt)
  const [weekday, setWeekday] = useState(1),
    [queryDate, setQueryDate] = useState(todayInSaoPaulo)
  const [review, setReview] = useState<{
    kind: 'weekly' | 'date'
    input: DayPatch | ExceptionInput
    summary: string
  } | null>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const dateFeedback = useRef<HTMLDivElement>(null)
  const queryAttempt = useRef(0)
  const [feedbackArea, setFeedbackArea] = useState<'weekly' | 'date'>('weekly')
  const [queryDone, setQueryDone] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null),
    trigger = useRef<HTMLElement | null>(null)
  const disabled =
    flow.pending || flow.loading || flow.querying || !flow.data || flow.needsRefresh || wait > 0 || !!review
  const [weeklyDirty, setWeeklyDirty] = useState(false)
  const [dateDirty, setDateDirty] = useState(false)
  const [weeklyReset, setWeeklyReset] = useState(0)
  const [dateReset, setDateReset] = useState(0)
  const dirty = weeklyDirty || dateDirty
  useLayoutEffect(() => { onDirtyChange?.(dirty) }, [dirty, onDirtyChange])
  useLayoutEffect(() => () => onDirtyChange?.(false), [onDirtyChange])
  function prepare(kind: 'weekly' | 'date', input: DayPatch | ExceptionInput, summary: string) {
    if (!confirmScheduleDiscard(kind === 'weekly' ? dateDirty : weeklyDirty)) return
    if (kind === 'weekly' && dateDirty) setDateReset(value => value + 1)
    if (kind === 'date' && weeklyDirty) setWeeklyReset(value => value + 1)
    setFeedbackArea(kind)
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setReview({ kind, input, summary })
  }
  function focusDateResult(success: boolean) {
    const attempt = queryAttempt.current
    requestAnimationFrame(() => {
      if (attempt !== queryAttempt.current) return
      const target = success ? resultsHeading.current : dateFeedback.current
      if (!target?.isConnected) return
      target.focus({ preventScroll: true })
      const firstRecord = success ? target.parentElement?.querySelector('li, p') : target
      const rect = target.getBoundingClientRect(), end = firstRecord?.getBoundingClientRect()
      const bar = document.querySelector<HTMLElement>('.admin-sections')
      const bottom = bar && getComputedStyle(bar).position === 'fixed'
        ? bar.getBoundingClientRect().top : innerHeight
      if (rect.height && (rect.top < 16 || (end?.bottom ?? rect.bottom) > bottom - 16))
        target.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
  }
  async function confirm() {
    if (!review) return
    const kind = review.kind
    const outcome = await flow.save(kind, review.input)
    if (outcome !== 'edit') {
      setReview(null)
      if (kind === 'date') focusDateResult(outcome === 'saved')
    }
  }
  async function reload(area: 'weekly' | 'date') {
    if (flow.pending || wait > 0 || !confirmScheduleDiscard(dirty)) return
    const attempt = ++queryAttempt.current
    setFeedbackArea(area)
    setQueryDone(false)
    setReview(null)
    const success = await flow.refresh()
    if (area === 'date' && attempt === queryAttempt.current) focusDateResult(success)
  }
  async function consult(e: FormEvent) {
    e.preventDefault()
    if (flow.pending || flow.loading || flow.querying || !flow.data || flow.needsRefresh || wait > 0) return
    // A date consultation never changes/reloads the weekly draft.
    if (!confirmScheduleDiscard(dateDirty)) return
    const attempt = ++queryAttempt.current
    setFeedbackArea('date')
    setQueryDone(false)
    setReview(null)
    const success = await flow.consultDate(queryDate)
    if (attempt !== queryAttempt.current) return
    setQueryDone(success)
    focusDateResult(success)
  }
  return (
    <section className="admin-dashboard schedule-dashboard" aria-labelledby="schedule-title">
      {onBack && <button type="button" className="booking-text-button" disabled={flow.pending} onClick={onBack}>Voltar para Configurações</button>}
      <header className="admin-agenda-heading">
        <div>
          <h3 id="schedule-title" ref={heading} tabIndex={-1}>
            Horários
          </h3>
          <p className="booking-note">
            America/Sao_Paulo · horários de 30 em 30 minutos a partir da abertura
          </p>
        </div>
        <button
          type="button"
          className="booking-secondary"
          disabled={flow.pending || wait > 0}
          onClick={() => void reload('weekly')}
        >
          {wait ? `Aguarde ${wait}s para recarregar` : 'Recarregar calendário'}
        </button>
      </header>
      <p className="booking-note">Recarregar calendário atualiza toda a semana e a data já consultada. Para escolher outra data, use Consultar data abaixo.</p>
      <p className="booking-note">
        O funcionamento semanal se repete nas próximas semanas. Exceções bloqueiam datas ou horas específicas; liberar um bloqueio não abre um dia fechado. Alterações não salvas exigem confirmação antes de sair ou recarregar.
      </p>
      {feedbackArea === 'weekly' && <Feedback message={flow.notice} />}
      {!review && feedbackArea === 'weekly' && <Feedback message={flow.error} error />}
      {flow.loading && feedbackArea === 'weekly' && <p role="status">Carregando calendário…</p>}
      {flow.needsRefresh && feedbackArea === 'weekly' && (
        <p role="status">
          Os dados exibidos podem estar desatualizados e o formulário mantém o rascunho local. Recarregue e confira o calendário antes de outra operação. Nada será reenviado
          automaticamente.
        </p>
      )}
      {flow.data && (
        <div className="schedule-area">
          <h4>Funcionamento semanal</h4>
          <label className="schedule-field">
            Dia da semana
            <select
              disabled={disabled}
              value={weekday}
              onChange={(e) => { if (confirmScheduleDiscard(weeklyDirty)) setWeekday(Number(e.target.value)) }}
            >
              {weekdays.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <WeeklyScheduleForm
            key={`${weekday}:${flow.data.weekly.tag}:${flow.weekVersion}:${weeklyReset}`}
            onDirtyChange={setWeeklyDirty}
            day={flow.data.weekly.data.days[weekday - 1]}
            disabled={disabled}
            onReview={(input, summary) => prepare('weekly', input, summary)}
          />
        </div>
      )}
      <div className="schedule-area schedule-date-area">
        <h4>Bloqueios por data</h4>
        <p className="booking-note">Selecione a data e consulte os bloqueios. Consultar não altera a agenda. Para bloquear ou liberar, revise e confirme a alteração abaixo.</p>
        <form
          className="schedule-query"
          onSubmit={(event) => void consult(event)}
          aria-label="Consultar bloqueios por data"
          noValidate
        >
          <label className="schedule-field">
            Data dos bloqueios
            <input
              type="date"
              value={queryDate}
              onChange={(e) => { queryAttempt.current++; setQueryDate(e.target.value); setQueryDone(false) }}
              disabled={flow.pending || flow.loading || flow.querying || !flow.data || flow.needsRefresh || wait > 0}
              required
            />
          </label>
          <button type="submit" className="booking-secondary" disabled={flow.pending || flow.loading || flow.querying || !flow.data || flow.needsRefresh || wait > 0}>
            {flow.querying ? 'Consultando…' : wait > 0 ? `Aguarde ${wait}s para consultar` : 'Consultar data'}
          </button>
        </form>
        <div ref={dateFeedback} tabIndex={-1} className="schedule-date-feedback">
          {flow.querying && <p role="status">Consultando bloqueios de {formatDate(queryDate)}… A agenda não será alterada.</p>}
          {flow.loading && feedbackArea === 'date' && <p role="status">Atualizando os bloqueios e a configuração da semana…</p>}
          {!review && <Feedback message={flow.queryError || (feedbackArea === 'date' ? flow.error : null)} error />}
          {feedbackArea === 'date' && <Feedback message={flow.notice} />}
          {queryDone && !flow.querying && !flow.queryError && !flow.needsRefresh && <p role="status">Consulta concluída para {formatDate(flow.date)}. Confira os bloqueios abaixo.</p>}
          {flow.needsRefresh && feedbackArea === 'date' && <>
            <p role="status">Os registros e o rascunho abaixo podem estar desatualizados. Atualize os dados e confira o resultado antes de outra alteração. Nada será reenviado automaticamente.</p>
            <button type="button" className="booking-secondary" disabled={flow.pending || flow.loading || wait > 0} onClick={() => void reload('date')}>Atualizar dados e conferir</button>
          </>}
          {flow.queryError && flow.data && <p>Não foi possível concluir a consulta. Os registros abaixo continuam sendo de {formatDate(flow.date)}. Tente Consultar data novamente.</p>}
          {flow.data && queryDate !== flow.date && !flow.querying && !flow.queryError && <p>Data selecionada ainda não consultada. Os registros abaixo são de {formatDate(flow.date)}.</p>}
        </div>
        {flow.data && (
          <div aria-busy={flow.querying || flow.loading} className="schedule-date-results">
            <h5 ref={resultsHeading} tabIndex={-1}>Registros de {formatDate(flow.date)}</h5>
            {!flow.data.dates.data.dateBlocks.length && !flow.data.dates.data.slotBlocks.length && (
              <p role="status">Nenhum bloqueio excepcional registrado nesta data.</p>
            )}
            <ul className="schedule-records" aria-label="Bloqueios registrados">
              {flow.data.dates.data.dateBlocks.map((r) => (
                <li key={`day-${r.id}`}>
                  <strong>Dia inteiro · {r.isBlocked ? 'Bloqueado' : 'Liberado'}</strong>
                  {r.reason && <p>{r.reason}</p>}
                </li>
              ))}
              {flow.data.dates.data.slotBlocks.map((r) => (
                <li key={`slot-${r.id}`}>
                  <strong>
                    {formatTime(r.startsAtMinute)}–{formatTime(r.startsAtMinute + 60)} ·{' '}
                    {r.isBlocked ? 'Bloqueado' : 'Liberado'}
                  </strong>
                  {r.reason && <p>{r.reason}</p>}
                </li>
              ))}
            </ul>
            <DateExceptionForm
              key={`${flow.date}:${flow.data.dates.tag}:${flow.dateVersion}:${dateReset}`}
              onDirtyChange={setDateDirty}
              date={flow.date}
              disabled={disabled || queryDate !== flow.date || !!flow.queryError}
              onReview={(input, summary) => prepare('date', input, summary)}
            />
          </div>
        )}
      </div>
      {review && (
        <ScheduleConfirmDialog
          summary={review.summary}
          pending={flow.pending}
          wait={wait}
          error={flow.error}
          trigger={trigger}
          fallback={review.kind === 'date' ? resultsHeading : heading}
          onClose={() => setReview(null)}
          onConfirm={() => void confirm()}
        />
      )}
    </section>
  )
}
