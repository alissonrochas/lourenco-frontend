import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { SettingsDashboard } from './SettingsDashboard'
import { contact } from '@/lib/contact'

it('shows the supported settings without fictional release identifiers', () => {
  render(<SettingsDashboard onOpenSchedule={vi.fn()} />)
  expect(screen.getAllByRole('button').map((item) => item.textContent)).toEqual(
    [
      'Horário de funcionamentoDias e horários de atendimento',
      'SegurançaLogin, senha e sessão',
      'SobreVersão do app, termos e privacidade',
    ],
  )
  expect(screen.getByText('Versão de desenvolvimento')).toBeTruthy()
  expect(screen.queryByText('v1.0.0')).toBeNull()
})
it.each([
  ['Segurança', 'Segurança e acesso'],
  ['Sobre', 'Sobre a Lourenço Barbearia'],
])(
  'shows actual information for %s and preserves close/focus behavior',
  (label, title) => {
    render(<SettingsDashboard onOpenSchedule={vi.fn()} />)
    const trigger = screen.getByRole('button', {
      name: new RegExp(`^${label}`),
    })
    const open = () => {
      fireEvent.click(trigger)
      return screen.getByRole('dialog', { name: title })
    }
    const dialog = open()
    expect(dialog.textContent).not.toContain('pipipopopo')
    if (label === 'Segurança')
      expect(dialog.textContent).toContain('ainda não está disponível')
    else expect(dialog.textContent).toContain('privacidade ainda não publicada')
    fireEvent.click(within(dialog).getByRole('heading'))
    expect(screen.getByRole('dialog')).toBe(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    fireEvent(open(), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(open())
    expect(screen.queryByRole('dialog')).toBeNull()
  },
)
it('renders only safe published policy links and the supplied release identifier', () => {
  const previous = { ...contact }
  Object.assign(contact, {
    privacy: 'https://example.test/privacy',
    terms: 'javascript:bad',
    release: 'commit-a1b2c3',
  })
  try {
    render(<SettingsDashboard onOpenSchedule={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /^Sobre/ }))
    expect(
      screen
        .getByRole('link', { name: 'Política de privacidade' })
        .getAttribute('href'),
    ).toBe(contact.privacy)
    expect(screen.queryByRole('link', { name: 'Termos de uso' })).toBeNull()
    expect(screen.getAllByText('commit-a1b2c3')).toHaveLength(2)
  } finally {
    Object.assign(contact, previous)
  }
})
it('opens the real calendar editor', () => {
  const open = vi.fn()
  render(<SettingsDashboard onOpenSchedule={open} />)
  fireEvent.click(
    screen.getByRole('button', { name: /^Horário de funcionamento/ }),
  )
  expect(open).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).toBeNull()
})
