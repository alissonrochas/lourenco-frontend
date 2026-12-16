import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './ui/button'
import { FormField } from './FormField'
import { Feedback } from './Feedback'

describe('shared visual foundation preserves component behavior', () => {
  it.each(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const)('Button %s forwards native attributes, events and its ref', (variant) => {
    const click = vi.fn()
    const ref = { current: null as HTMLButtonElement | null }
    render(<Button ref={ref} variant={variant} id="action" type="button" name="intent" value="confirm" aria-describedby="help" className="custom-action" onClick={click}>Ação</Button>)
    const button = screen.getByRole('button', { name: 'Ação' }) as HTMLButtonElement
    expect(ref.current).toBe(button)
    expect(button.id).toBe('action')
    expect(button.type).toBe('button')
    expect(button.name).toBe('intent')
    expect(button.value).toBe('confirm')
    expect(button.getAttribute('aria-describedby')).toBe('help')
    expect(button.classList.contains('custom-action')).toBe(true)
    fireEvent.click(button)
    expect(click).toHaveBeenCalledOnce()
  })

  it('disabled prevents dispatch without changing the accessible label', () => {
    const click = vi.fn()
    render(<Button disabled onClick={click}>Confirmar</Button>)
    const button = screen.getByRole('button', { name: 'Confirmar' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.click(button)
    expect(click).not.toHaveBeenCalled()
  })

  it('loading exposes busy state, prevents duplicate dispatch and restores interaction', () => {
    const click = vi.fn()
    const { rerender } = render(<Button loading onClick={click}>Salvando…</Button>)
    const button = screen.getByRole('button', { name: 'Salvando…' }) as HTMLButtonElement
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.disabled).toBe(true)
    fireEvent.click(button)
    expect(click).not.toHaveBeenCalled()
    rerender(<Button loading={false} onClick={click}>Salvar</Button>)
    expect(button.disabled).toBe(false)
    expect(button.hasAttribute('aria-busy')).toBe(false)
    fireEvent.click(button)
    expect(click).toHaveBeenCalledOnce()
  })

  it('preserves a caller-provided aria-busy when loading is not used', () => {
    render(<Button aria-busy="true">Operação</Button>)
    expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true')
  })

  it('FormField associates label, hint and error while preserving external descriptions', () => {
    render(<><p id="external">Instrução externa</p><FormField id="name" label="Nome" hint="Ajuda" error="Nome inválido" aria-describedby="external name-hint" required /></>)
    const input = screen.getByLabelText('Nome') as HTMLInputElement
    expect(input.required).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('external name-hint name-error')
    for (const id of input.getAttribute('aria-describedby')!.split(' ')) expect(document.getElementById(id)).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe('Nome inválido')
  })

  it('FormField forwards validation, autocomplete, className and input events', () => {
    const change = vi.fn(), blur = vi.fn()
    render(<FormField id="phone" label="Telefone" type="tel" name="phone" defaultValue="123" autoComplete="tel" inputMode="tel" maxLength={15} aria-invalid="false" className="custom-field" onChange={change} onBlur={blur} />)
    const input = screen.getByLabelText('Telefone') as HTMLInputElement
    expect(input.name).toBe('phone')
    expect(input.type).toBe('tel')
    expect(input.autocomplete).toBe('tel')
    expect(input.maxLength).toBe(15)
    expect(input.classList.contains('custom-field')).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('false')
    expect(input.hasAttribute('aria-describedby')).toBe(false)
    fireEvent.change(input, { target: { value: '456' } })
    fireEvent.blur(input)
    expect(change).toHaveBeenCalledOnce()
    expect(blur).toHaveBeenCalledOnce()
  })

  it('removes resolved field errors without replacing an external invalid state', () => {
    const { rerender } = render(<FormField id="field" label="Campo" error="Erro" />)
    rerender(<FormField id="field" label="Campo" aria-invalid="grammar" />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Campo').getAttribute('aria-invalid')).toBe('grammar')
    expect(screen.getByLabelText('Campo').hasAttribute('aria-describedby')).toBe(false)
  })

  it.each(['success', 'warning', 'info', 'error'] as const)('Feedback %s retains text and appropriate live semantics', (variant) => {
    render(<Feedback message="Mensagem sintética" variant={variant} />)
    expect(screen.getByRole(variant === 'error' ? 'alert' : 'status').textContent).toBe('Mensagem sintética')
  })

  it('legacy Feedback error flag keeps priority and empty messages remain absent', () => {
    const { rerender } = render(<Feedback error variant="info" message="Erro" />)
    expect(screen.getByRole('alert').textContent).toBe('Erro')
    rerender(<Feedback error message={null} />)
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(<Feedback message="Concluído" />)
    expect(screen.getByRole('status').textContent).toBe('Concluído')
  })
})
