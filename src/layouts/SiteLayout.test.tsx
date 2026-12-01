import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { dateWithinPolicy } from '@/lib/booking'
import { availability, confirmation, date, deferred, json, policy, service } from '@/test/bookingFixtures'

type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined
function api(handler?: Handler) {
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin)
    const custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/services') return json({ data: [service] })
    if (url.pathname === '/api/availability') {
      const selected = url.searchParams.get('date')!
      return dateWithinPolicy(selected, policy) ? json({ data: availability(selected) }) : json({ code: 'BOOKING_DATE_OUT_OF_RANGE', message: 'Escolha outra data.', policy }, 422)
    }
    if (url.pathname === '/api/bookings') return json({ data: confirmation }, 201)
    if (url.pathname === '/api/admin/me') return json({}, 401)
    throw new Error(`Unexpected request: ${url.pathname}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
function open(path = '/') { return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>) }
function oneTitle(name: string) {
  const headings = screen.getAllByRole('heading', { level: 1 })
  expect(headings).toHaveLength(1)
  expect(headings[0].textContent?.trim()).toBe(name)
  expect(screen.getByRole('region', { name })).toBeTruthy()
  return headings[0]
}
async function review() {
  fireEvent.click(await screen.findByRole('radio', { name: /Corte clássico/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  await waitFor(() => expect((screen.getByLabelText('Data do atendimento') as HTMLInputElement).disabled).toBe(false))
  fireEvent.change(screen.getByLabelText('Data do atendimento'), { target: { value: date } })
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Cliente sintético' } })
  fireEvent.change(screen.getByLabelText('Telefone', { exact: true }), { target: { value: '71999999999' } })
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
}
beforeEach(() => { document.cookie = 'XSRF-TOKEN=synthetic; path=/' })

it('keeps one public H1, a named main and five steps with their fieldset', async () => {
  const requests = api()
  open()
  await screen.findByRole('radio', { name: /Corte clássico/ })
  oneTitle('Agende seu horário')
  const main = screen.getByRole('main', { name: 'Conteúdo principal' })
  expect(main.id).toBe('main-content')
  expect(main.tabIndex).toBe(-1)
  expect(within(main).getByRole('group', { name: '1. Serviço' })).toBeTruthy()
  const progress = screen.getByRole('list', { name: 'Etapas do agendamento' })
  expect(within(progress).getAllByRole('listitem')).toHaveLength(5)
  expect(progress.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
  expect(screen.getByRole('form', { name: 'Agendamento público' }).getAttribute('aria-describedby')).toBe('public-booking-description')
  expect(requests.mock.calls.every(([url]) => url.endsWith('/api/services'))).toBe(true)
})

it.each(['/', '/admin', '/pagina-inexistente'])('keeps the skip target and only the brand link in the header on %s', async (path) => {
  api(); open(path)
  if (path === '/admin') await screen.findByRole('heading', { name: 'Login do administrador' })
  const skip = screen.getByRole('link', { name: 'Ir para o conteúdo principal' })
  expect(skip.getAttribute('href')).toBe('#main-content')
  expect(document.querySelector('a')).toBe(skip)
  expect(document.getElementById('main-content')?.tagName).toBe('MAIN')
  const links = within(document.querySelector<HTMLElement>('.site-header')!).getAllByRole('link')
  expect(links.map(link => [link.getAttribute('aria-label'), link.getAttribute('href')])).toEqual([['Lourenço Barbearia, início', '/']])
  if (path !== '/') expect(screen.queryByRole('complementary')).toBeNull()
})

it('navigates from fallback and admin to public without adding a landing step or a client login', async () => {
  api(); const fallback = open('/desconhecida')
  fireEvent.click(screen.getByRole('link', { name: 'Voltar para a página pública' }))
  await screen.findByRole('radio', { name: /Corte clássico/ })
  oneTitle('Agende seu horário')
  fallback.unmount()
  open('/admin')
  await screen.findByRole('heading', { name: 'Login do administrador' })
  fireEvent.click(screen.getByRole('link', { name: 'Lourenço Barbearia, início' }))
  await screen.findByRole('radio', { name: /Corte clássico/ })
  oneTitle('Agende seu horário')
  expect(screen.queryByLabelText('Senha')).toBeNull()
})

it('preserves the public title and live feedback through loading and an empty catalogue', async () => {
  const pending = deferred<Response>()
  api(url => url.pathname === '/api/services' ? pending.promise : undefined)
  open()
  oneTitle('Agende seu horário')
  expect(screen.getByRole('status').textContent).toContain('Carregando serviços')
  await act(async () => pending.resolve(json({ data: [] })))
  await screen.findByText('Nenhum serviço disponível no momento. Tente novamente mais tarde.')
  oneTitle('Agende seu horário')
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true)
})

it.each([429, 503])('keeps HTTP %s feedback visible with the same public hierarchy', async (status) => {
  api(url => url.pathname === '/api/services' ? json({ message: 'Falha sintética' }, status, status === 429 ? { 'Retry-After': '30' } : {}) : undefined)
  open()
  await screen.findByRole('alert')
  oneTitle('Agende seu horário')
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true)
  if (status === 429) expect((screen.getByRole('button', { name: /Aguarde.*atualizar serviços/ }) as HTMLButtonElement).disabled).toBe(true)
})

it('keeps H1 and heading focus through all steps and server-confirmed success', async () => {
  const requests = api(); open()
  await review()
  oneTitle('Agende seu horário')
  expect(screen.getByRole('list', { name: 'Etapas do agendamento' }).querySelector('[aria-current="step"]')?.textContent).toContain('Revisão')
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  const title = await screen.findByRole('heading', { level: 1, name: 'Agendamento confirmado' })
  expect(document.activeElement).toBe(title)
  oneTitle('Agendamento confirmado')
  expect(screen.getByRole('status').textContent).toContain('#321')
  expect(requests.mock.calls.filter(([url]) => url.endsWith('/api/bookings'))).toHaveLength(1)
  expect(requests.mock.calls.some(([url]) => url.endsWith('/api/csrf'))).toBe(false)
})

it('keeps uncertain confirmation as a single focused H1 without a repeat action', async () => {
  api(url => { if (url.pathname === '/api/bookings') return Promise.reject(new TypeError('Synthetic network failure')) })
  open(); await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  const title = await screen.findByRole('heading', { level: 1, name: 'Confirmação não recebida' })
  expect(document.activeElement).toBe(title)
  oneTitle('Confirmação não recebida')
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Confirmar agendamento' })).toBeNull()
})
