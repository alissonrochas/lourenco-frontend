// Dev-only browser fixture. Not imported by index.html/App or emitted by the product build.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { Button } from '../components/ui/button'
import { FormField } from '../components/FormField'
import { Feedback } from '../components/Feedback'

function Preview() {
  const [clicks, setClicks] = useState(0)
  return <main className="site-shell" style={{ padding: 'var(--space-4)', display: 'grid', gap: 'var(--space-4)' }}>
    <h1>Fundação visual sintética</h1>
    <section aria-label="Variantes" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
      {(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const).map(variant => <Button id={`variant-${variant}`} key={variant} variant={variant} onClick={() => setClicks(clicks + 1)}>{variant}</Button>)}
      <Button id="disabled-action" disabled onClick={() => setClicks(clicks + 1)}>Desabilitado</Button>
      <Button id="loading-action" loading onClick={() => setClicks(clicks + 1)}>Salvando…</Button>
    </section>
    <output aria-label="Cliques">{clicks}</output>
    <FormField id="qa-field" label="Campo de teste" hint="Ajuda sintética" error="Erro sintético" name="sample" />
    <label>Seleção de teste <select id="qa-select"><option>Opção sintética</option></select></label>
    <label className="service-option"><input id="qa-radio" type="radio" name="example" /> Escolha sintética</label>
    <a id="qa-link" href="#qa-field">Ir para campo</a>
    {(['success', 'warning', 'error', 'info'] as const).map(variant => <Feedback key={variant} variant={variant} message={`Mensagem ${variant}`} />)}
    <section className="bg-primary text-primary-foreground" style={{ padding: 'var(--space-6)' }} aria-label="Superfície escura">
      <Button id="dark-action" variant="secondary">Ação em fundo escuro</Button>
    </section>
  </main>
}

if (!import.meta.env.DEV) throw new Error('Browser fixture is development-only')
createRoot(document.getElementById('foundation-fixture')!).render(<Preview />)
