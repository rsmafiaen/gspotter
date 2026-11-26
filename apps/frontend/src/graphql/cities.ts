import { queryOptions } from '@tanstack/react-query'

import type { City, CityPlace } from '#/types/city'
import { graphqlFetch } from './client'

/** All cities in the local database, used by the admin city filter. */
export const CITY_SEARCH = `
  query CitySearch($name: String!) {
    city(name: $name) {
      id
      name
      country
      displayName
      lat
      lon
    }
  }
`

/**
 * City lookup used by admin forms. The backend returns local matches only and
 * therefore contacts Nominatim just when no existing city matches.
 */
export const CITY_COMBINED_SEARCH = `
  query CombinedCitySearch($name: String!) {
    citySearch(name: $name) {
      id
      name
      country
      displayName
      lat
      lon
    }
  }
`

/** Looks up a single city by id, e.g. for the city venue page. */
export const CITY_BY_ID = `
  query CityById($id: String!) {
    cityById(id: $id) {
      id
      name
      country
      displayName
      lat
      lon
    }
  }
`

export const cityByIdQueryOptions = (cityId: string) =>
  queryOptions({
    queryKey: ['city', cityId],
    queryFn: async () => {
      const { cityById } = await graphqlFetch<{ cityById: City | null }>(
        CITY_BY_ID,
        { id: cityId },
      )

      return cityById
    },
    staleTime: 5 * 60 * 1000,
  })

export const CREATE_CITY = `
  mutation CreateCity($input: MutationCreateCityInput!) {
    createCity(input: $input) {
      id
      name
      country
      displayName
      lat
      lon
    }
  }
`

export interface CitySearchResponse {
  citySearch: CityPlace[]
}
