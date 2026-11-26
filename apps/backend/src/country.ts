import countries from 'i18n-iso-countries/index'
import english from 'i18n-iso-countries/langs/en.json'

countries.registerLocale(english)

/** Returns a human-readable country name for an ISO 3166-1 alpha-2 code. */
export function countryName(value: string | null | undefined) {
  const code = value?.trim().toUpperCase()

  if (!code) return null

  return countries.getName(code, 'en') ?? code
}

/** Returns the ISO 3166-1 alpha-2 code for a country name, when known. */
export function countryCode(value: string | null | undefined) {
  const name = value?.trim()

  if (!name) return null

  return countries.getAlpha2Code(name, 'en') ?? null
}
