import type { ServiceIconName } from '@/lib/serviceIcon'

export function ServiceIcon({ icon }: { icon: ServiceIconName }) {
  return (
    <span className="service-icon" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <use href={`/icones/sprite.svg#${icon}`} />
      </svg>
    </span>
  )
}
