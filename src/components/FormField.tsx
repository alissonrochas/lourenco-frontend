import type { InputHTMLAttributes } from 'react'
import { cn } from 'cn'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  hint?: string
  error?: string
}

export function FormField({ id, label, hint, error, className, ...props }: Props) {
  const describedBy = [...new Set([
    ...(props['aria-describedby']?.split(/\s+/).filter(Boolean) ?? []),
    ...(hint ? [`${id}-hint`] : []),
    ...(error ? [`${id}-error`] : []),
  ])].join(' ') || undefined
  return (
    <div className="form-field">
      <label htmlFor={id} className="form-field-label">{label}</label>
      <input
        {...props}
        id={id}
        className={cn('form-field-control', className)}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy}
      />
      {hint && <p className="form-field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="form-field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}
