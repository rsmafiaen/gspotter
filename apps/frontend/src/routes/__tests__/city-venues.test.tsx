import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CITY_BY_ID } from '#/graphql/cities'
import { graphqlFetch } from '#/graphql/client'
import { GET_CITY_VENUES } from '#/graphql/venues'
import { makeVenue } from '#/test/fixtures'
import type { City } from '#/types/city'
import type { SearchResult } from '#/types/search'
import { Route as CityVenuesRoute } from '../$cityId/venues/index'

vi.mock('#/graphql/client', () => ({
  graphqlFetch: vi.fn(),
}))

vi.mock('#/components/ClientMap', () => ({
  default: ({ center }: { center: { lat: number; lon: number } | null }) => (
    <div
      data-testid="map"
      data-center={center ? `${center.lat},${center.lon}` : ''}
    />
  ),
}))

vi.mock('#/lib/use-user-location', () => ({
  useUserLocation: () => ({
    coordinates: { lat: 63.43, lon: 10.39 },
    locating: false,
    locationError: null,
    usingMockLocation: true,
    refreshLocation: vi.fn(),
  }),
}))

const mockGraphqlFetch = vi.mocked(graphqlFetch)

const CITIES: Record<string, City> = {
  trondheim: {
    id: 'trondheim',
    name: 'Trondheim',
    country: 'NO',
    displayName: null,
    lat: 63.4305,
    lon: 10.3951,
  },
  oslo: {
    id: 'oslo',
    name: 'Oslo',
    country: 'NO',
    displayName: null,
    lat: 59.9139,
    lon: 10.7522,
  },
}

function citySearchResult(city: City): SearchResult {
  return {
    id: city.id,
    cityId: null,
    cityName: null,
    type: 'city',
    name: city.name,
    country: city.country,
    lat: city.lat,
    lon: city.lon,
    address: null,
    openingHours: null,
    latestPriceSighting: null,
    averageRating: null,
    reviewCount: 0,
  }
}

function mockApi() {
  mockGraphqlFetch.mockImplementation(async (query, variables) => {
    if (query === CITY_BY_ID) {
      return {
        cityById: CITIES[String(variables?.id)] ?? null,
      }
    }

    if (query === GET_CITY_VENUES) {
      const city = CITIES[String(variables?.cityId)]

      return {
        venue: [
          makeVenue({
            id: `venue-${city.id}`,
            name: `${city.name} Pub`,
            city: {
              id: city.id,
              name: city.name,
              country: city.country,
              lat: city.lat,
              lon: city.lon,
            },
          }),
        ],
        venueCount: 1,
      }
    }

    if (query.includes('query Search')) {
      return { search: [citySearchResult(CITIES.oslo)] }
    }

    throw new Error(`Unexpected GraphQL query: ${query}`)
  })
}

function renderCityPage(route = '/trondheim/venues') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
    },
  })
  const rootRoute = createRootRoute({ component: Outlet })
  const cityRoute = CityVenuesRoute.update({
    id: '/$cityId/venues/',
    path: '/$cityId/venues',
    getParentRoute: () => rootRoute,
  } as never)
  const venueRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/$cityId/venues/$venueId',
    component: () => <p>Venue page</p>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([cityRoute, venueRoute]),
    history: createMemoryHistory({ initialEntries: [route] }),
    context: { queryClient },
    defaultPendingMinMs: 0,
  })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return { router, user: userEvent.setup() }
}

describe('city venues page', () => {
  beforeEach(() => {
    mockGraphqlFetch.mockReset()
  })

  it('switches to the selected city from the search box', async () => {
    mockApi()

    const { user, router } = renderCityPage()

    expect(
      await screen.findByRole('heading', { name: 'Venues in Trondheim' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Trondheim Pub')).toBeInTheDocument()

    const input = screen.getByRole('combobox', {
      name: 'Search for a pub or city',
    })

    await user.type(input, 'oslo')

    const option = await screen.findByRole('option', { name: /Oslo/ })
    await user.click(within(option).getByRole('button'))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/oslo/venues')
    })

    expect(
      await screen.findByRole('heading', { name: 'Venues in Oslo' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Oslo Pub')).toBeInTheDocument()
    expect(screen.queryByText('Trondheim Pub')).not.toBeInTheDocument()
    expect(screen.getByTestId('map')).toHaveAttribute(
      'data-center',
      '59.9139,10.7522',
    )

    // The selected city is a navigation target, not a search term.
    expect(
      screen.getByRole('combobox', { name: 'Search for a pub or city' }),
    ).toHaveValue('')
    expect(router.state.location.search.q).toBeUndefined()

    const osloVenueRequest = mockGraphqlFetch.mock.calls.find(
      ([query, variables]) =>
        query === GET_CITY_VENUES && variables?.cityId === 'oslo',
    )

    expect(osloVenueRequest?.[1]).toMatchObject({
      cityId: 'oslo',
      lat: 59.9139,
      lon: 10.7522,
    })
  })
})
