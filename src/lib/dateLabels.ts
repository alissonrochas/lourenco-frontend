const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const months = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]
function parts(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return { year, month: months[month - 1], day: date.slice(8), weekday }
}
/** "Ter" */
export const shortWeekday = (date: string) => weekdays[parts(date).weekday].slice(0, 3)
/** "Ter, 01 de Dez" */
export function shortDate(date: string) {
  const { day, month } = parts(date)
  return `${shortWeekday(date)}, ${day} de ${month.slice(0, 3)}`
}
/** "Ter, 01 de Dezembro" */
export function shortWeekdayDate(date: string) {
  const { day, month } = parts(date)
  return `${shortWeekday(date)}, ${day} de ${month}`
}
/** "Terça-feira, 01 de Dezembro" */
export function longDate(date: string) {
  const { day, month, weekday } = parts(date)
  const suffix = weekday === 0 || weekday === 6 ? '' : '-feira'
  return `${weekdays[weekday]}${suffix}, ${day} de ${month}`
}
/** "Dezembro" */
export const monthName = (date: string) => months[Number(date.slice(5, 7)) - 1]
/** "Dezembro / 2026" */
export function monthLabel(date: string) {
  const { month, year } = parts(date)
  return `${month} / ${year}`
}
