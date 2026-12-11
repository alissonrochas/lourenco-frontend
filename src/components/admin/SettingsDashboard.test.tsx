import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { SettingsDashboard } from './SettingsDashboard'

it('shows the three settings and the version', () => {
  render(<SettingsDashboard onOpenSchedule={vi.fn()} />)
  expect(screen.getByRole('heading', { name: 'Configurações' })).toBeTruthy()
  expect(screen.getAllByRole('button').map((item) => item.textContent)).toEqual([
    'Horário de funcionamentoDias e horários de atendimento',
    'SegurançaLogin, senha e sessão',
    'SobreVersão do app, termos e privacidade',
  ])
  expect(screen.getByText('v1.0.0')).toBeTruthy()
})

it.each([
  ['Segurança', 'Alteração de e-mail, senha e duração da sessão.'],
  ['Sobre', 'pipipopopo'],
])('says that "%s" is being developed and returns focus when closed', (name, plan) => {
  render(<SettingsDashboard onOpenSchedule={vi.fn()} />)
  const card = screen.getByRole('button', { name: new RegExp(`^${name}`) })
  const open = () => {
    fireEvent.click(card)
    return screen.getByRole('dialog', { name: 'Em desenvolvimento' })
  }
  const dialog = open()
  expect(dialog.textContent).toContain(name)
  expect(dialog.textContent).toContain(plan)
  fireEvent.click(within(dialog).getByRole('heading'))
  expect(screen.getByRole('dialog')).toBe(dialog)
  fireEvent.click(within(dialog).getByRole('button', { name: 'Entendi' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(card)
  fireEvent(open(), new Event('cancel', { cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(open())
  expect(screen.queryByRole('dialog')).toBeNull()
})


it('opens the supported calendar editor instead of a planned dialog', () => {
  const open = vi.fn()
  render(<SettingsDashboard onOpenSchedule={open} />)
  fireEvent.click(screen.getByRole('button', { name: /^Horário de funcionamento/ }))
  expect(open).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).toBeNull()
})
