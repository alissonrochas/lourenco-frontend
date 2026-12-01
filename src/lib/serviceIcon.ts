import { plain } from './text'

/** The icons in public/icones/sprite.svg. The API accepts the same names. */
export const serviceIcons = [
  { name: 'corte', label: 'Corte' },
  { name: 'barba', label: 'Barba' },
  { name: 'corte-barba', label: 'Corte e barba' },
  { name: 'sobrancelha', label: 'Sobrancelha' },
  { name: 'acabamento', label: 'Acabamento' },
  { name: 'hidratacao', label: 'Hidratação' },
] as const
export type ServiceIconName = (typeof serviceIcons)[number]['name']

/** The icon that fits a service name, used until one is chosen. The default is the scissors. */
export function suggestIcon(service: string): ServiceIconName {
  const text = plain(service)
  const cut = /corte|cabelo/.test(text)
  const beard = /barba|bigode/.test(text)
  if (cut) return beard ? 'corte-barba' : 'corte'
  if (beard) return 'barba'
  if (text.includes('sobrancelha')) return 'sobrancelha'
  if (/acabamento|pezinho/.test(text)) return 'acabamento'
  if (text.includes('hidrata')) return 'hidratacao'
  return 'corte'
}
