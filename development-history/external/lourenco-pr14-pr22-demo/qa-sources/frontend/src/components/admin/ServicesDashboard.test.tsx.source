import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App'
import { ServicesDashboard } from './ServicesDashboard'
import { admin, deferred, json, list } from '@/test/adminBookingFixtures'
import type { AdminService } from '@/lib/adminService'
import { useAdminServices } from '@/hooks/useAdminServices'
const service: AdminService = {
  id: 1,
  name: 'Corte',
  description: 'Descrição',
  priceCents: 4590,
  durationMinutes: 45,
  isActive: true,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: null,
}
type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response> | undefined
function mockApi(handler?: Handler) {
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, window.location.origin),
      custom = handler?.(url, init)
    if (custom) return custom
    if (url.pathname === '/api/admin/me' || url.pathname === '/api/admin/login')
      return json({ user: admin })
    if (url.pathname === '/api/admin/bookings') return json(list([]))
    if (url.pathname === '/api/admin/logout') return json({ ok: true })
    if (url.pathname === '/api/csrf') {
      document.cookie = 'XSRF-TOKEN=fresh; path=/'
      return json({ ok: true })
    }
    return json({ data: [service, { ...service, id: 2, name: 'Barba', isActive: false }] })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}
async function open() {
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Serviços' }))
  await screen.findByRole('button', { name: 'Editar serviço Corte' })
}
function field(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}
function saveNew() {
  fireEvent.click(screen.getByRole('button', { name: 'Novo serviço' }))
  field('Nome do serviço', 'Novo corte')
  field('Preço', 'R$ 50,25')
  fireEvent.click(screen.getByRole('button', { name: 'Salvar serviço' }))
}
const writes = (mock: ReturnType<typeof mockApi>, method: string) =>
  mock.mock.calls.filter(([, init]) => init?.method === method)
const newIsDisabled = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Novo serviço' }).disabled
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token; path=/'
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('lists services with their icon, price and duration, and marks the inactive ones', async () => {
  mockApi()
  await open()
  const [cut, beard] = within(
    screen.getByRole('list', { name: 'Serviços cadastrados' }),
  ).getAllByRole('listitem')
  expect(cut.textContent).toContain('Corte45 min')
  expect(cut.textContent!.replace(/\s/g, ' ')).toContain('R$ 45,90')
  expect(cut.textContent).not.toContain('Inativo')
  expect(beard.textContent).toContain('45 minInativo')
  const icon = (row: HTMLElement) => row.querySelector('use')!.getAttribute('href')
  expect([cut, beard].map(icon)).toEqual([
    '/icones/sprite.svg#corte',
    '/icones/sprite.svg#barba',
  ])
})
it('finds services by name without accents', async () => {
  const names = ['Hidratação', 'Corte + Barba', 'Sobrancelha', 'Acabamento', 'Pacote noivo']
  mockApi((u) =>
    u.pathname === '/api/admin/services'
      ? json({ data: names.map((name, index) => ({ ...service, id: index + 1, name })) })
      : undefined,
  )
  render(<ServicesDashboard onDenied={vi.fn()} onBusy={vi.fn()} />)
  await screen.findByText('Hidratação')
  expect(
    [...document.querySelectorAll('use')].map((use) => use.getAttribute('href')!.split('#')[1]),
  ).toEqual(['hidratacao', 'corte-barba', 'sobrancelha', 'acabamento', 'corte'])
  field('Buscar serviço', ' HIDRATACAO ')
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  expect(screen.getByText('Hidratação')).toBeTruthy()
  field('Buscar serviço', 'massagem')
  expect(screen.getByText('Nenhum serviço encontrado.')).toBeTruthy()
})
it('suggests an icon from the name until one is chosen and sends only a chosen icon', async () => {
  const mock = mockApi()
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Novo serviço' }))
  expect(screen.getByRole('button', { name: 'Escolher ícone: Corte' })).toBeTruthy()
  field('Nome do serviço', 'Barba completa')
  const trigger = screen.getByRole('button', { name: 'Escolher ícone: Barba' })
  fireEvent.click(trigger)
  const picker = await screen.findByRole('dialog', { name: 'Escolha o ícone' })
  expect(within(picker).getAllByRole('button').map((option) => option.textContent)).toEqual([
    'Corte',
    'Barba',
    'Corte e barba',
    'Sobrancelha',
    'Acabamento',
    'Hidratação',
  ])
  expect(
    within(picker).getByRole('button', { name: 'Barba' }).getAttribute('aria-pressed'),
  ).toBe('true')
  fireEvent.click(within(picker).getByRole('button', { name: 'Hidratação' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(writes(mock, 'POST')).toHaveLength(0)
  field('Nome do serviço', 'Corte simples')
  expect(screen.getByRole('button', { name: 'Escolher ícone: Hidratação' })).toBe(trigger)
  field('Preço', '20')
  fireEvent.click(screen.getByRole('button', { name: 'Salvar serviço' }))
  await waitFor(() => expect(writes(mock, 'POST')).toHaveLength(1))
  expect(JSON.parse(String(writes(mock, 'POST')[0][1]!.body))).toMatchObject({
    name: 'Corte simples',
    icon: 'hidratacao',
  })
})
it('shows the saved icon and changes only it', async () => {
  const mock = mockApi((u, init) => {
    if (u.pathname === '/api/admin/services/1' && init?.method === 'PATCH')
      return json({ data: { ...service, icon: 'acabamento' } })
    if (u.pathname === '/api/admin/services')
      return json({ data: [{ ...service, icon: 'sobrancelha' }] })
  })
  await open()
  expect(document.querySelector('.service-list use')!.getAttribute('href')).toBe(
    '/icones/sprite.svg#sobrancelha',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Editar serviço Corte' }))
  fireEvent.click(screen.getByRole('button', { name: 'Escolher ícone: Sobrancelha' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Acabamento' }))
  fireEvent.click(screen.getByRole('button', { name: 'Salvar serviço' }))
  await waitFor(() => expect(writes(mock, 'PATCH')).toHaveLength(1))
  expect(JSON.parse(String(writes(mock, 'PATCH')[0][1]!.body))).toEqual({ icon: 'acabamento' })
})
it('shows empty list', async () => {
  mockApi((u) => (u.pathname === '/api/admin/services' ? json({ data: [] }) : undefined))
  render(<ServicesDashboard onDenied={vi.fn()} onBusy={vi.fn()} />)
  expect(await screen.findByText('Nenhum serviço cadastrado.')).toBeTruthy()
})
it('waits for session confirmation, denies anonymous access and never fetches services', async () => {
  const session = deferred<Response>(),
    mock = mockApi((u) => (u.pathname === '/api/admin/me' ? session.promise : undefined))
  window.history.replaceState(null, '', '/admin')
  render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
  expect(screen.queryByRole('button', { name: 'Serviços' })).toBeNull()
  await act(async () => session.resolve(json({}, 401)))
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(mock.mock.calls.every(([u]) => !u.includes('/api/admin/services'))).toBe(true)
})
it('opens the form in place of the list, validates it and goes back without writing', async () => {
  const mock = mockApi()
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Novo serviço' }))
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Novo serviço' }))
  expect(screen.queryByRole('list', { name: 'Serviços cadastrados' })).toBeNull()
  expect((screen.getByLabelText('Duração') as HTMLSelectElement).value).toBe('30')
  expect((screen.getByLabelText('Ativo') as HTMLInputElement).checked).toBe(true)
  fireEvent.submit(screen.getByRole('form', { name: 'Cadastrar serviço' }))
  expect(screen.getByRole('alert').textContent).toContain('2 a 120')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para Serviços' }))
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Serviços' }))
  expect(writes(mock, 'POST')).toHaveLength(0)
})
it('creates once with exact JSON, cookies and CSRF, and reloads the server list', async () => {
  const pending = deferred<Response>()
  let created = false
  const mock = mockApi((u, i) => {
    if (u.pathname === '/api/admin/services' && i?.method === 'POST') return pending.promise
    if (created && u.pathname === '/api/admin/services')
      return json({ data: [{ ...service, name: 'Novo corte' }] })
  })
  await open()
  saveNew()
  fireEvent.submit(screen.getByRole('form', { name: 'Cadastrar serviço' }))
  await waitFor(() => expect(writes(mock, 'POST')).toHaveLength(1))
  const init = writes(mock, 'POST')[0][1]!
  expect(JSON.parse(init.body as string)).toEqual({
    name: 'Novo corte',
    description: null,
    priceCents: 5025,
    durationMinutes: 30,
    isActive: true,
  })
  expect(init.credentials).toBe('include')
  expect(new Headers(init.headers).get('X-XSRF-TOKEN')).toBe('token')
  expect(screen.getByRole('button', { name: 'Serviços' }).hasAttribute('disabled')).toBe(true)
  created = true
  await act(async () => pending.resolve(json({ data: { ...service, name: 'Novo corte' } }, 201)))
  expect(await screen.findByRole('button', { name: 'Editar serviço Novo corte' })).toBeTruthy()
  expect(screen.getByText(/Serviço “Novo corte” salvo/)).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Serviços' }))
})
it('edits only what changed, with explicit null and without ID/timestamps', async () => {
  const custom = { ...service, durationMinutes: 37 }
  const mock = mockApi((u, i) =>
    i?.method === 'PATCH'
      ? json({ data: { ...custom, name: 'Premium', description: null, isActive: false } })
      : u.pathname === '/api/admin/services'
        ? json({ data: [custom] })
        : undefined,
  )
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Editar serviço Corte' }))
  expect((screen.getByLabelText('Duração') as HTMLSelectElement).value).toBe('37')
  fireEvent.click(screen.getByRole('button', { name: 'Salvar serviço' }))
  expect(screen.getByRole('alert').textContent).toBe('Nenhuma alteração foi informada.')
  field('Nome do serviço', 'Premium')
  field('Descrição (opcional)', ' ')
  field('Preço', '60')
  field('Duração', '90')
  fireEvent.click(screen.getByLabelText('Inativo'))
  fireEvent.click(screen.getByRole('button', { name: 'Salvar serviço' }))
  await waitFor(() => expect(writes(mock, 'PATCH')).toHaveLength(1))
  const [url, init] = writes(mock, 'PATCH')[0]
  expect(url).toContain('/api/admin/services/1')
  expect(JSON.parse(init!.body as string)).toEqual({
    name: 'Premium',
    description: null,
    priceCents: 6000,
    durationMinutes: 90,
    isActive: false,
  })
})
it('deletes only after confirmation, once, and reloads the list', async () => {
  let deleted = false
  const mock = mockApi((u, i) => {
    if (i?.method === 'DELETE') {
      deleted = true
      return new Response(null, { status: 204 })
    }
    if (deleted && u.pathname === '/api/admin/services') return json({ data: [service] })
  })
  await open()
  const trigger = screen.getByRole('button', { name: 'Excluir serviço Barba' })
  fireEvent.click(trigger)
  expect(screen.getByRole('dialog', { name: 'Excluir Barba?' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Manter serviço' }))
  expect(document.activeElement).toBe(trigger)
  expect(writes(mock, 'DELETE')).toHaveLength(0)
  fireEvent.click(trigger)
  const confirm = screen.getByRole('button', { name: 'Excluir serviço' })
  fireEvent.click(confirm)
  fireEvent.click(confirm)
  await screen.findByText('Serviço “Barba” excluído.')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.queryByRole('button', { name: 'Editar serviço Barba' })).toBeNull()
  expect(writes(mock, 'DELETE')).toHaveLength(1)
  const [url, init] = writes(mock, 'DELETE')[0]
  expect(url).toMatch(/services.2$/)
  expect(new Headers(init!.headers).get('X-XSRF-TOKEN')).toBe('token')
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Serviços' }))
})
it('explains why a service with bookings cannot be deleted, without blocking the list', async () => {
  mockApi((_u, i) =>
    i?.method === 'DELETE'
      ? json({ message: 'Este serviço tem reservas no histórico.' }, 409)
      : undefined,
  )
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Excluir serviço Corte' }))
  fireEvent.click(screen.getByRole('button', { name: 'Excluir serviço' }))
  expect((await screen.findByRole('alert')).textContent).toContain('tem reservas no histórico')
  fireEvent.click(screen.getByRole('button', { name: 'Manter serviço' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('button', { name: 'Editar serviço Corte' })).toBeTruthy()
  expect(newIsDisabled()).toBe(false)
})
it.each(['network', 500, 200])('requires a refresh after an uncertain deletion (%s)', async (result) => {
  const mock = mockApi((_u, i) =>
    i?.method !== 'DELETE'
      ? undefined
      : result === 'network'
        ? Promise.reject(new TypeError('Offline'))
        : json({}, result as number),
  )
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Excluir serviço Corte' }))
  fireEvent.click(screen.getByRole('button', { name: 'Excluir serviço' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(newIsDisabled()).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar serviços' }))
  await waitFor(() => expect(newIsDisabled()).toBe(false))
  expect(writes(mock, 'DELETE')).toHaveLength(1)
})
it.each([401, 403])('removes private data after authorization status %s', async (status) => {
  let revoked = false
  mockApi((u) =>
    revoked && u.pathname === '/api/admin/services'
      ? json({ message: 'Acesso negado' }, status)
      : undefined,
  )
  await open()
  revoked = true
  fireEvent.click(screen.getByRole('button', { name: 'Início' }))
  fireEvent.click(screen.getByRole('button', { name: 'Serviços' }))
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(screen.queryByText('Descrição')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Novo serviço' })).toBeNull()
})
it('preserves the session on a CSRF error and does not automatically retry', async () => {
  const mock = mockApi((_u, i) =>
    i?.method === 'POST' ? json({ code: 'E_BAD_CSRF_TOKEN' }, 403) : undefined,
  )
  await open()
  saveNew()
  expect((await screen.findByRole('alert')).textContent).toContain('CSRF')
  expect(screen.getByRole('heading', { name: 'Área administrativa' })).toBeTruthy()
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'POST')).toHaveLength(1)
})
it.each([409, 503])(
  'blocks new writes until a successful server refresh after %s',
  async (status) => {
    mockApi((_u, i) =>
      i?.method === 'POST' ? json({ message: 'Falha controlada' }, status) : undefined,
    )
    await open()
    saveNew()
    await screen.findByRole('button', { name: 'Atualizar serviços' })
    expect(screen.getByRole('button', { name: 'Novo serviço' }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar serviços' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Novo serviço' }).hasAttribute('disabled')).toBe(
        false,
      ),
    )
  },
)
it('keeps the form and its data on 422 validation errors', async () => {
  mockApi((_u, i) =>
    i?.method === 'POST'
      ? json({ errors: [{ message: 'Nome inválido no servidor' }] }, 422)
      : undefined,
  )
  await open()
  saveNew()
  expect((await screen.findByRole('alert')).textContent).toContain('Nome inválido no servidor')
  expect((screen.getByLabelText('Nome do serviço') as HTMLInputElement).value).toBe('Novo corte')
})
it('respects Retry-After on 429 without clearing the authenticated session', async () => {
  mockApi((_u, i) =>
    i?.method === 'POST' ? json({ message: 'Limite' }, 429, { 'Retry-After': '60' }) : undefined,
  )
  await open()
  saveNew()
  expect((await screen.findByRole('alert')).textContent).toContain('60 segundos')
  expect(screen.getByRole('button', { name: 'Aguarde 60s' }).hasAttribute('disabled')).toBe(true)
})
it('requires successful reconciliation after uncertain network result, including a failed refresh', async () => {
  let reads = 0
  const mock = mockApi((u, i) => {
    if (i?.method === 'POST') return Promise.reject(new TypeError('Network error'))
    if (u.pathname === '/api/admin/services' && ++reads === 2) return json({}, 503)
  })
  await open()
  saveNew()
  await screen.findByText(/O serviço pode ter sido salvo/)
  expect(screen.getByRole('button', { name: 'Novo serviço' }).hasAttribute('disabled')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar serviços' }))
  await waitFor(() => expect(reads).toBe(2))
  expect(screen.getByRole('button', { name: 'Novo serviço' }).hasAttribute('disabled')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar serviços' }))
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Novo serviço' }).hasAttribute('disabled')).toBe(
      false,
    ),
  )
  expect(mock.mock.calls.filter(([, i]) => i?.method === 'POST')).toHaveLength(1)
})
it('ignores old read responses even when the transport ignores abort', async () => {
  const first = deferred<Response>(),
    second = deferred<Response>()
  let count = 0
  mockApi((u) =>
    u.pathname === '/api/admin/services'
      ? ++count === 1
        ? first.promise
        : second.promise
      : undefined,
  )
  const { result } = renderHook(() => useAdminServices(vi.fn(), vi.fn()))
  act(() => result.current.refresh())
  await act(async () => second.resolve(json({ data: [{ ...service, name: 'Atual' }] })))
  await act(async () => first.resolve(json({ data: [{ ...service, name: 'Antigo' }] })))
  expect(result.current.items?.map(({ name }) => name)).toEqual(['Atual'])
})
it('cleans private data on logout and never writes client storage', async () => {
  const local = vi.spyOn(Storage.prototype, 'setItem')
  mockApi()
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Sair da gestão' }))
  await screen.findByRole('heading', { name: 'Login do administrador' })
  expect(screen.queryByText('Descrição')).toBeNull()
  expect(local).not.toHaveBeenCalled()
})
