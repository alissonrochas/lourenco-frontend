import { describe, expect, it } from 'vitest'
import {
  internationalPhone,
  whatsappHref,
  mapsHref,
  reviewsHref,
  emailHref,
  policyHref,
  readContactConfig,
  contactConfigErrors,
  releaseLabel,
} from './contactConfig'

describe('public contact configuration (synthetic inputs only)', () => {
  it('requires explicit international numbers and never guesses a country', () => {
    expect(internationalPhone('+1 (202) 555-0101')).toBe('+12025550101')
    expect(whatsappHref('+1 (202) 555-0101')).toBe('https://wa.me/12025550101')
    for (const value of [
      '12025550101',
      '71999999999',
      '+0123456789',
      '+123',
      '+1234567890123456',
      'javascript:alert(1)',
      '+12025550101?text=private',
    ])
      expect(whatsappHref(value)).toBeNull()
  })
  it('accepts official Maps destinations without inventing an address', () => {
    for (const url of [
      'https://www.google.com/maps?cid=123',
      'https://maps.google.com/?q=test',
      'https://maps.app.goo.gl/test',
      'https://goo.gl/maps/test',
    ])
      expect(mapsHref(url)).toBe(url)
  })
  it('rejects deceptive hosts, credentials, tokens and unsafe protocols', () => {
    for (const url of [
      'http://www.google.com/maps',
      'javascript:alert(1)',
      'https://www.google.com.evil.test/maps',
      'https://www.google.com@evil.test/maps',
      'https://www.google.com/url?url=https://evil.test',
      'https://www.google.com/maps?key=secret',
      'https://www.google.com:444/maps',
      'https://www.google.com/maps\n?x=y',
    ])
      expect(mapsHref(url)).toBeNull()
  })
  it('supports real review links without generating testimonials or ratings', () => {
    expect(reviewsHref('https://g.page/r/synthetic/review')).toBe(
      'https://g.page/r/synthetic/review',
    )
    expect(
      reviewsHref(
        'https://search.google.com/local/writereview?placeid=synthetic',
      ),
    ).not.toBeNull()
    expect(reviewsHref('https://reviews.example.test/')).toBeNull()
  })
  it('rejects mail header injection and returns only the configured mailbox', () => {
    expect(emailHref('contact@example.test')).toBe(
      'mailto:contact@example.test',
    )
    for (const value of [
      'a@example.test?bcc=b@example.test',
      'a@example.test\r\nBcc:b@example.test',
      'not-mail',
    ])
      expect(emailHref(value)).toBeNull()
  })
  it('does not publish empty, malformed or credential-bearing policy URLs', () => {
    expect(policyHref('https://example.test/privacy')).toBe(
      'https://example.test/privacy',
    )
    expect(policyHref('https://user:password@example.test/privacy')).toBeNull()
    expect(policyHref('javascript:alert(1)')).toBeNull()
  })
  it('has no fabricated defaults and reports missing launch contact configuration', () => {
    const config = readContactConfig({})
    expect(Object.values(config).every((value) => value === '')).toBe(true)
    expect(contactConfigErrors(config)).toHaveLength(2)
    expect(releaseLabel('')).toBe('Versão de desenvolvimento')
    expect(releaseLabel('<script>')).toBe('Versão de desenvolvimento')
    expect(releaseLabel('commit-a1b2c3')).toBe('commit-a1b2c3')
  })
  it('validates supplied configuration syntax without claiming account/delivery verification', () => {
    const config = readContactConfig({
      VITE_BARBERSHOP_WHATSAPP: '+12025550101',
      VITE_BARBERSHOP_MAPS_URL: 'https://www.google.com/maps?cid=123',
      VITE_BARBERSHOP_EMAIL: 'contact@example.test',
    })
    expect(contactConfigErrors(config)).toEqual([])
    expect(
      contactConfigErrors({
        ...config,
        email: 'bad',
        privacy: 'javascript:bad',
        release: 'a b',
      }),
    ).toHaveLength(3)
  })
})

it('encodes an optional public greeting exactly once without adding personal data', () => {
  const text = 'Olá! Quero informações: corte & barba? + horários / preços 😊'
  const href = whatsappHref('+1 202 555 0101', text)!
  expect(href).toBe(
    `https://wa.me/12025550101?text=${encodeURIComponent(text)}`,
  )
  expect(new URL(href).searchParams.get('text')).toBe(text)
  expect(whatsappHref('+1 202 555 0101', '   ')).toBe(
    'https://wa.me/12025550101',
  )
  expect(whatsappHref('', text)).toBeNull()
})
it('keeps valid contact usable when optional greeting configuration is invalid', () => {
  const config = readContactConfig({
    VITE_BARBERSHOP_WHATSAPP_MESSAGE: 'a'.repeat(501),
  })
  expect(contactConfigErrors(config)).toContain(
    'VITE_BARBERSHOP_WHATSAPP_MESSAGE: use texto público válido de até 500 caracteres, sem dados de clientes.',
  )
  for (const text of ['a'.repeat(501), 'test\u0000', '\ud800'])
    expect(whatsappHref('+1 202 555 0101', text)).toBe(
      'https://wa.me/12025550101',
    )
})
