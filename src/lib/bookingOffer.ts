import { formatPrice, type PublicService, type ReviewedService } from './booking'

export const snapshotOffer = (services: ReviewedService[]): ReviewedService[] =>
  services.map(({ id, name, priceCents, durationMinutes }) => ({ id, name, priceCents, durationMinutes }))

export function sameOffer(reviewed: ReviewedService[], current: PublicService[]) {
  const selected = current.filter(item => reviewed.some(previous => previous.id === item.id))
  return selected.length === reviewed.length && reviewed.every((previous, index) => {
    const next = selected[index]
    return previous.id === next.id && previous.name === next.name &&
      previous.priceCents === next.priceCents && previous.durationMinutes === next.durationMinutes
  })
}

export function changedOfferMessage(reviewed: ReviewedService[], current: PublicService[]) {
  const changes = reviewed.flatMap(previous => {
    const next = current.find(item => item.id === previous.id)
    if (!next) return [`${previous.name}: não está mais disponível; escolha outro serviço.`]
    const details = []
    if (previous.name !== next.name) details.push(`nome de “${previous.name}” para “${next.name}”`)
    if (previous.priceCents !== next.priceCents)
      details.push(`preço de ${formatPrice(previous.priceCents)} para ${formatPrice(next.priceCents)}`)
    if (previous.durationMinutes !== next.durationMinutes)
      details.push(`duração de ${previous.durationMinutes} para ${next.durationMinutes} minutos`)
    return details.length ? [`${previous.name}: ${details.join('; ')}.`] : []
  })
  return `A oferta foi alterada. ${changes.join(' ')} Revise os serviços, a data e o horário antes de confirmar novamente. Seus dados foram mantidos.`
}
