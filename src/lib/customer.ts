/** "CF" for "Carlos Ferreira": the first and last names. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return chosen.map((word) => [...word][0] ?? '').join('').toUpperCase()
}

/** "(38) 9 9912-3456". A phone that is not Brazilian is shown as it was saved. */
export function formatPhone(phone: string) {
  const digits = phone.replace(/[^0-9]/g, '')
  const local = /^55[0-9]{10,11}$/.test(digits) ? digits.slice(2) : digits
  const match = /^([0-9]{2})(9?)([0-9]{4})([0-9]{4})$/.exec(local)
  if (!match) return phone
  const [, area, nine, start, end] = match
  return `(${area}) ${nine && `${nine} `}${start}-${end}`
}
