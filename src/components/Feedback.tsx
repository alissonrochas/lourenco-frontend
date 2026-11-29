type Props = {
  message: string | null
  error?: boolean
  variant?: 'success' | 'warning' | 'error' | 'info'
}

export function Feedback({ message, error = false, variant = 'success' }: Props) {
  if (!message) return null
  const tone = error ? 'error' : variant
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`feedback feedback-${tone}`}>
      {message}
    </p>
  )
}
