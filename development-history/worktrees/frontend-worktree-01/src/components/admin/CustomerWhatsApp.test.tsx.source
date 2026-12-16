import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CustomerWhatsApp } from './CustomerWhatsApp'

it('requires confirmation of an explicit country code without sending, storing or changing the customer', () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const customer = { id: 1, name: 'Cliente sintético', phone: '12025550101' }
  const stored = JSON.stringify(customer)
  render(<CustomerWhatsApp customer={customer} />)
  const trigger = screen.getByRole('button', {
    name: 'WhatsApp de Cliente sintético',
  })
  fireEvent.click(trigger)
  expect(screen.getByRole('dialog')).toBeTruthy()
  const number = screen.getByLabelText(
    'Número internacional do WhatsApp',
  ) as HTMLInputElement
  expect(number.value).toBe(customer.phone)
  expect(screen.queryByRole('link')).toBeNull()
  fireEvent.change(number, { target: { value: '12025550101' } })
  fireEvent.blur(number)
  expect(screen.getByRole('alert').textContent).toContain('código do país')
  fireEvent.change(number, { target: { value: '+1 (202) 555-0101' } })
  const link = screen.getByRole('link', { name: 'Abrir conversa no WhatsApp' })
  expect(link.getAttribute('href')).toBe('https://wa.me/12025550101')
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  expect(link.getAttribute('href')).not.toContain('text=')
  expect(fetch).not.toHaveBeenCalled()
  expect(JSON.stringify(customer)).toBe(stored)
  fireEvent(
    screen.getByRole('dialog'),
    new Event('cancel', { cancelable: true }),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(trigger)
  fireEvent.click(trigger)
  expect(
    (
      screen.getByLabelText(
        'Número internacional do WhatsApp',
      ) as HTMLInputElement
    ).value,
  ).toBe(customer.phone)
  vi.unstubAllGlobals()
})
