import { countryFlag, countryName } from '#/lib/country'

interface CountryLabelProps {
  country: string | null | undefined
  className?: string
}

/** Shows a country flag and human-readable name for an ISO country code. */
export function CountryLabel({ country, className }: CountryLabelProps) {
  const name = countryName(country)

  if (!name) return null

  const flag = countryFlag(country)

  return (
    <span className={className}>
      {flag && <span aria-hidden="true">{flag}</span>}
      {flag ? ' ' : ''}
      {name}
    </span>
  )
}
