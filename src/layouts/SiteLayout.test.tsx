import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { longDate } from '@/lib/dateLabels'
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
    if (url.pathname === '/api/customers/lookup') return json({ data: { name: null } })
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
  fireEvent.click(await screen.findByRole('checkbox', { name: /Corte clássico/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  fireEvent.click(await screen.findByRole('button', { name: longDate(date) }))
  fireEvent.click(await screen.findByRole('radio', { name: '09:00' }))
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Cliente sintético' } })
  fireEvent.change(screen.getByLabelText('Telefone', { exact: true }), { target: { value: '71999999999' } })
  fireEvent.click(screen.getByRole('button', { name: 'Revisar agendamento' }))
}
beforeEach(() => { document.cookie = 'XSRF-TOKEN=synthetic; path=/' })

it('keeps one public H1, a named main and three steps with their fieldset', async () => {
  const requests = api()
  open()
  await screen.findByRole('checkbox', { name: /Corte clássico/ })
  oneTitle('Escolha seu cuidado.')
  const main = screen.getByRole('main', { name: 'Conteúdo principal' })
  expect(main.id).toBe('main-content')
  expect(main.tabIndex).toBe(-1)
  expect(within(main).getByRole('group', { name: 'Serviços' })).toBeTruthy()
  const progress = screen.getByRole('list', { name: 'Etapas do agendamento' })
  expect(within(progress).getAllByRole('listitem')).toHaveLength(3)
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
  expect(screen.queryByRole('contentinfo') === null).toBe(path === '/')
})

it('navigates from fallback and admin to public without adding a landing step or a client login', async () => {
  api(); const fallback = open('/desconhecida')
  fireEvent.click(screen.getByRole('link', { name: 'Voltar para a página pública' }))
  await screen.findByRole('checkbox', { name: /Corte clássico/ })
  oneTitle('Escolha seu cuidado.')
  fallback.unmount()
  open('/admin')
  await screen.findByRole('heading', { name: 'Login do administrador' })
  fireEvent.click(screen.getByRole('link', { name: 'Lourenço Barbearia, início' }))
  await screen.findByRole('checkbox', { name: /Corte clássico/ })
  oneTitle('Escolha seu cuidado.')
  expect(screen.queryByLabelText('Senha')).toBeNull()
})

it('preserves the public title and live feedback through loading and an empty catalogue', async () => {
  const pending = deferred<Response>()
  api(url => url.pathname === '/api/services' ? pending.promise : undefined)
  open()
  oneTitle('Escolha seu cuidado.')
  expect(screen.getByRole('status').textContent).toContain('Carregando serviços')
  await act(async () => pending.resolve(json({ data: [] })))
  await screen.findByText('Nenhum serviço disponível no momento. Tente novamente mais tarde.')
  oneTitle('Escolha seu cuidado.')
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
})

it.each([429, 503])('keeps HTTP %s feedback visible with the same public hierarchy', async (status) => {
  api(url => url.pathname === '/api/services' ? json({ message: 'Falha sintética' }, status, status === 429 ? { 'Retry-After': '30' } : {}) : undefined)
  open()
  await screen.findByRole('alert')
  oneTitle('Escolha seu cuidado.')
  expect((screen.getByRole('button', { name: 'Próximo' }) as HTMLButtonElement).disabled).toBe(true)
  if (status === 429) expect((screen.getByRole('button', { name: /Aguarde.*atualizar serviços/ }) as HTMLButtonElement).disabled).toBe(true)
})

it('keeps H1 and heading focus through all steps and server-confirmed success', async () => {
  const requests = api(); open()
  await review()
  oneTitle('Agende seu horário.')
  expect(screen.getByRole('list', { name: 'Etapas do agendamento' }).querySelector('[aria-current="step"]')?.textContent).toContain('Agendamento')
  expect(screen.getByRole('group', { name: 'Revisão' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  const title = await screen.findByRole('heading', { level: 1, name: 'Seu agendamento foi realizado com sucesso!' })
  expect(document.activeElement).toBe(title)
  oneTitle('Seu agendamento foi realizado com sucesso!')
  expect(screen.getByRole('heading', { level: 2, name: 'Precisa de algo?' })).toBeTruthy()
  expect(requests.mock.calls.filter(([url]) => url.endsWith('/api/bookings'))).toHaveLength(1)
  expect(requests.mock.calls.some(([url]) => url.endsWith('/api/csrf'))).toBe(false)
})

it('keeps an unanswered confirmation on the review without a repeat action', async () => {
  api(url => { if (url.pathname === '/api/bookings') return Promise.reject(new TypeError('Synthetic network failure')) })
  open(); await review()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Não envie novamente')
  oneTitle('Agende seu horário.')
  expect(screen.getByRole('group', { name: 'Revisão' })).toBeTruthy()
  expect((screen.getByRole('button', { name: 'Confirmar agendamento' }) as HTMLButtonElement).disabled).toBe(true)
})
