import countries from 'i18n-iso-countries/index'
import en from 'i18n-iso-countries/langs/en.json'

countries.registerLocale(en)

/** Returns a human-readable country name for an ISO 3166-1 alpha-2 code. */
export function countryName(code: string | null | undefined) {
  const normalized = code?.trim().toUpperCase()

  if (!normalized) return null

  return countries.getName(normalized, 'en') ?? normalized
}

/** Returns the flag emoji for an ISO 3166-1 alpha-2 code. */
export function countryFlag(code: string | null | undefined) {
  const normalized = code?.trim().toUpperCase()

  if (!normalized || !/^[A-Z]{2}$/.test(normalized)) return null

  return String.fromCodePoint(
    ...[...normalized].map((character) => 127397 + character.charCodeAt(0)),
  )
}

/** Returns a flag and country name suitable for inline display. */
export function countryLabel(code: string | null | undefined) {
  const name = countryName(code)
  const flag = countryFlag(code)

  if (!name) return flag

  return flag ? `${flag} ${name}` : name
}
