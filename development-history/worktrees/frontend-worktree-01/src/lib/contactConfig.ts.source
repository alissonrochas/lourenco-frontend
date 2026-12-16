export type ContactConfig = {
  whatsapp: string
  whatsappMessage: string
  maps: string
  email: string
  reviews: string
  privacy: string
  terms: string
  release: string
}

/** Public build configuration only. Never put provider keys/passwords in VITE_ variables. */
export function readContactConfig(env: Record<string, unknown>): ContactConfig {
  const text = (key: string) =>
    typeof env[key] === 'string' ? env[key].trim() : ''
  return {
    whatsapp: text('VITE_BARBERSHOP_WHATSAPP'),
    whatsappMessage: text('VITE_BARBERSHOP_WHATSAPP_MESSAGE'),
    maps: text('VITE_BARBERSHOP_MAPS_URL'),
    email: text('VITE_BARBERSHOP_EMAIL'),
    reviews: text('VITE_BARBERSHOP_REVIEWS_URL'),
    privacy: text('VITE_PRIVACY_URL'),
    terms: text('VITE_TERMS_URL'),
    release: text('VITE_RELEASE_ID'),
  }
}

/** Require an explicit country code; never guess 55 from a customer's stored digits. */
export function internationalPhone(value: string): string | null {
  if (!/^\+[0-9 ()-]+$/.test(value.trim())) return null
  const normalized = value.replace(/[ ()-]/g, '').trim()
  return /^\+[1-9][0-9]{7,14}$/.test(normalized) ? normalized : null
}
/** Optional public greeting only: never interpolate customer or booking data. */
export function validWhatsAppMessage(message: string): boolean {
  if (
    message.length > 500 ||
    [...message].some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    )
  )
    return false
  try {
    encodeURIComponent(message)
    return true
  } catch {
    return false
  }
}
export function whatsappHref(value: string, message = ''): string | null {
  const phone = internationalPhone(value)
  if (!phone) return null
  const base = `https://wa.me/${phone.slice(1)}`
  const greeting = message.trim()
  // Invalid optional text cannot disable a valid manual contact channel.
  return greeting && validWhatsAppMessage(greeting)
    ? `${base}?text=${encodeURIComponent(greeting)}`
    : base
}
function secureUrl(value: string): URL | null {
  if (
    !value ||
    value.length > 2048 ||
    [...value].some(
      (char) => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127,
    )
  )
    return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      ![...url.searchParams.keys()].some((key) =>
        ['key', 'token', 'api_key', 'access_token', 'signature'].includes(
          key.toLowerCase(),
        ),
      )
      ? url
      : null
  } catch {
    return null
  }
}
export function mapsHref(value: string): string | null {
  const url = secureUrl(value)
  if (!url) return null
  const allowed =
    (['www.google.com', 'google.com'].includes(url.hostname) &&
      /^\/maps(?:\/|$)/.test(url.pathname)) ||
    url.hostname === 'maps.google.com' ||
    (url.hostname === 'maps.app.goo.gl' && url.pathname.length > 1) ||
    (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/'))
  return allowed ? url.href : null
}
export function reviewsHref(value: string): string | null {
  const url = secureUrl(value)
  if (!url) return null
  if (
    (url.hostname === 'g.page' &&
      /^\/r\/[^/]+\/review\/?$/.test(url.pathname)) ||
    (url.hostname === 'search.google.com' &&
      url.pathname === '/local/writereview' &&
      !!url.searchParams.get('placeid'))
  )
    return url.href
  return mapsHref(value)
}
export function emailHref(value: string): string | null {
  return value.length <= 254 &&
    /^[a-z0-9.!+_-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value)
    ? `mailto:${value}`
    : null
}
export const policyHref = (value: string) => secureUrl(value)?.href ?? null
export const releaseLabel = (value: string) =>
  /^[a-z0-9._-]{1,64}$/i.test(value) ? value : 'Versão de desenvolvimento'

export function contactConfigErrors(config: ContactConfig) {
  const errors: string[] = []
  if (!validWhatsAppMessage(config.whatsappMessage))
    errors.push(
      'VITE_BARBERSHOP_WHATSAPP_MESSAGE: use texto público válido de até 500 caracteres, sem dados de clientes.',
    )
  if (!whatsappHref(config.whatsapp))
    errors.push(
      'VITE_BARBERSHOP_WHATSAPP: informe número internacional explícito e confirme a conta real.',
    )
  if (!mapsHref(config.maps))
    errors.push(
      'VITE_BARBERSHOP_MAPS_URL: informe o link oficial e confirme o local real.',
    )
  for (const [value, valid, label] of [
    [config.email, emailHref(config.email), 'VITE_BARBERSHOP_EMAIL'],
    [
      config.reviews,
      reviewsHref(config.reviews),
      'VITE_BARBERSHOP_REVIEWS_URL',
    ],
    [config.privacy, policyHref(config.privacy), 'VITE_PRIVACY_URL'],
    [config.terms, policyHref(config.terms), 'VITE_TERMS_URL'],
  ] as const)
    if (value && !valid) errors.push(`${label}: configuração inválida.`)
  if (config.release && releaseLabel(config.release) !== config.release)
    errors.push('VITE_RELEASE_ID: identificador inválido.')
  return errors
}
