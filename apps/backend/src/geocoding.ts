import { GraphQLError } from 'graphql'

import { countryCode, countryName } from './country.js'

export interface GeocodingResult {
  lat: number
  lon: number
  longAddress: string
}

export interface CitySearchResult {
  id: null
  name: string
  displayName: string
  country: string
  lat: number
  lon: number
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = process.env.NOMINATIM_USER_AGENT ?? 'T09-Project-2/1.0'
const REQUEST_TIMEOUT_MS = 5000

interface NominatimPlace {
  lat: string
  lon: string
  name?: string
  display_name: string
  address?: {
    house_number?: string
    road?: string
    pedestrian?: string
    city?: string
    town?: string
    village?: string
    municipality?: string
    postcode?: string
    country?: string
    country_code?: string
  }
}

/**
 * Looks up addresses through Nominatim. See
 * https://operations.osmfoundation.org/policies/nominatim/ for the usage
 * policy. In particular, requests should identify the application through the
 * User-Agent header and must not be sent at a high rate.
 */
async function searchNominatim(
  params: URLSearchParams,
): Promise<NominatimPlace[]> {
  const response = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: {
      'User-Agent': USER_AGENT,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw new GraphQLError(`Geocoding failed: ${response.status}`, {
      extensions: { code: 'BAD_GATEWAY' },
    })
  }

  return (await response.json()) as NominatimPlace[]
}

function addressParts(parts: Array<string | null | undefined>) {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
}

/**
 * Builds the full address used for directions. Nominatim supplies the postal
 * code and normalized street name; the city and English country name are used
 * as fallbacks so the result is always detailed enough for Google Maps.
 */
function formatLongAddress(
  address: string,
  place: NominatimPlace,
  city: string,
  country: string,
) {
  const details = place.address
  const street =
    addressParts([
      details?.road ?? details?.pedestrian,
      details?.house_number,
    ]).join(' ') || address.trim()
  const locality =
    details?.city ??
    details?.town ??
    details?.village ??
    details?.municipality ??
    city
  const postalCity = addressParts([details?.postcode, locality]).join(' ')
  const countryLabel =
    countryName(details?.country_code) ?? details?.country ?? country

  return addressParts([street, postalCity, countryLabel]).join(', ')
}

/**
 * Looks up the coordinates for an address using Nominatim. Returns null when
 * the address could not be found. The country is added to the query so that
 * addresses in same-named cities in different countries resolve correctly.
 */
export async function geocodeAddress(
  address: string,
  city: string,
  country: string,
): Promise<GeocodingResult | null> {
  const params = new URLSearchParams({
    q: `${address}, ${city}, ${country}`,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '1',
  })

  const results = await searchNominatim(params)

  if (results.length === 0) return null

  return {
    lat: Number(results[0].lat),
    lon: Number(results[0].lon),
    longAddress: formatLongAddress(address, results[0], city, country),
  }
}

/**
 * Searches settlements through Nominatim. This is the fallback used by the
 * admin venue form for cities outside the local city table.
 */
export async function searchCities(term: string): Promise<CitySearchResult[]> {
  const params = new URLSearchParams({
    q: term,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '8',
    featureType: 'settlement',
    'accept-language': 'no,en',
  })

  const results = await searchNominatim(params)
  const cities = new Map<string, CitySearchResult>()

  for (const result of results) {
    const lat = Number(result.lat)
    const lon = Number(result.lon)
    const name =
      result.name ??
      result.address?.city ??
      result.address?.town ??
      result.address?.village ??
      result.address?.municipality ??
      result.display_name.split(',')[0]?.trim()

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue

    const code =
      result.address?.country_code?.trim().toUpperCase() ??
      countryCode(result.address?.country) ??
      ''

    // Keep same-named places in different regions/countries: the display name
    // includes the administrative context that the short name omits.
    const key = result.display_name.toLocaleLowerCase('nb-NO')

    if (!cities.has(key)) {
      cities.set(key, {
        id: null,
        name,
        displayName: result.display_name,
        country: code,
        lat,
        lon,
      })
    }
  }

  return [...cities.values()]
}
