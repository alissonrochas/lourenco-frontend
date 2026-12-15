import { afterEach, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PublicContactLinks } from './PublicContactLinks'
import { contact } from '@/lib/contact'
const original = { ...contact }
afterEach(() => Object.assign(contact, original))
it('does not invent a recipient or show a dead action when configuration is missing', () => {
  Object.assign(contact, { whatsapp: '', email: '', privacy: '' })
  render(<PublicContactLinks />)
  expect(screen.queryByRole('link')).toBeNull()
  expect(
    screen.getByText('WhatsApp da barbearia não configurado.'),
  ).toBeTruthy()
})
it('hands off only to configured safe clients without claiming delivery', () => {
  Object.assign(contact, {
    whatsapp: '+12025550101',
    email: 'contact@example.test',
    privacy: 'https://example.test/privacy',
  })
  render(<PublicContactLinks />)
  const link = screen.getByRole('link', {
    name: 'Entre em contato pelo WhatsApp',
  })
  expect(link.getAttribute('href')).toBe('https://wa.me/12025550101')
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  expect(
    screen
      .getByRole('link', { name: 'Abrir aplicativo de e-mail' })
      .getAttribute('href'),
  ).toBe('mailto:contact@example.test')
  expect(screen.getByText(/não confirma a entrega/)).toBeTruthy()
})
it('does not render unsafe or header-injecting configuration as links', () => {
  Object.assign(contact, {
    whatsapp: 'javascript:alert(1)',
    email: 'x@example.test?bcc=victim@example.test',
    privacy: 'javascript:alert(1)',
  })
  render(<PublicContactLinks />)
  expect(screen.queryByRole('link')).toBeNull()
})

it('uses the configured public greeting without interpolating booking details', () => {
  Object.assign(contact, {
    whatsapp: '+12025550101',
    whatsappMessage: 'Olá! Corte & barba?',
    email: '',
    privacy: '',
  })
  render(<PublicContactLinks />)
  const link = screen.getByRole('link', {
    name: 'Entre em contato pelo WhatsApp',
  })
  expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toBe(
    'Olá! Corte & barba?',
  )
  expect(screen.getByText(/Você revisa e envia/)).toBeTruthy()
  expect(screen.queryByText(/Mensagem enviada com sucesso/)).toBeNull()
})
