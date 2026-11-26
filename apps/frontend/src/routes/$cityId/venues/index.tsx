import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { SetStateAction } from 'react'

import CityVenuesSidebar from '#/components/CityVenuesSidebar'
import ClientMap from '#/components/ClientMap'
import MockLocationNotice from '#/components/MockLocationNotice'
import SearchBox from '#/components/SearchBox'
import SearchFilters from '#/components/SearchFilters'
import { venueToSearchResult } from '#/components/VenueCard'
import { cityByIdQueryOptions } from '#/graphql/cities'
import { venueCountFromPages, venuesFromPages } from '#/graphql/venues'
import {
  parseSearchQueryParams,
  searchFiltersFromQueryParams,
  searchFiltersToQueryParams,
} from '#/lib/search-filters'
import { useDistanceVenues } from '#/lib/use-distance-venues'
import { usePageTitle } from '#/lib/use-page-title'
import { useUserLocation } from '#/lib/use-user-location'
import type { SearchFilters as SearchFilterValues } from '#/types/search'

export const Route = createFileRoute('/$cityId/venues/')({
  validateSearch: parseSearchQueryParams,
  // Load the city before rendering so its name and centre are available on
  // first paint (including SSR), and the venue query never starts without the
  // correct city coordinates.
  loader: ({ context, params }) =>
    context.queryClient.prefetchQuery(cityByIdQueryOptions(params.cityId)),
  component: CityVenuesPage,
})

function CityVenuesPage() {
  const { cityId } = Route.useParams()

  // Keep the same view mounted while switching cities so the map can fly over
  // to the new city instead of remounting at its centre. Per-city data resets
  // through the city id in the query keys and the radius reset in
  // useDistanceVenues.
  return <CityVenuesView cityId={cityId} />
}

function CityVenuesView({ cityId }: { cityId: string }) {
  const navigate = Route.useNavigate()
  const searchFilters = Route.useSearch({
    select: searchFiltersFromQueryParams,
  })
  const {
    coordinates,
    locating,
    locationError,
    usingMockLocation,
    refreshLocation,
  } = useUserLocation()
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Read the city itself instead of inferring it from the venue results. The
  // venue query needs the new city's centre immediately when switching cities,
  // otherwise it searches the new city around the previous city's coordinates.
  const { data: city, isPending: isCityPending } = useQuery(
    cityByIdQueryOptions(cityId),
  )
  const cityCoordinates = useMemo(
    () => (city ? { lat: city.lat, lon: city.lon } : null),
    [city],
  )

  const updateSearchFilters = useCallback(
    (update: SetStateAction<SearchFilterValues>) => {
      void navigate({
        search: (previous) => {
          const current = searchFiltersFromQueryParams(previous)
          const next = typeof update === 'function' ? update(current) : update

          return { ...previous, ...searchFiltersToQueryParams(next) }
        },
        replace: true,
      })
    },
    [navigate],
  )

  const {
    data,
    isPending,
    isPlaceholderData,
    isError,
    isFetchNextPageError,
    hasMorePages,
    loadMore,
    isFetchingNextPage,
    setRadiusFromMap,
  } = useDistanceVenues({
    cityId,
    filters: searchFilters,
    coordinates: cityCoordinates,
    enabled: !isCityPending,
  })

  useEffect(() => {
    const sentinel = sentinelRef.current

    if (
      !sentinel ||
      !hasMorePages ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((entry) => entry.isIntersecting) &&
          !isFetchingNextPage
        ) {
          loadMore()
        }
      },
      { rootMargin: '600px 0px' },
    )

    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [hasMorePages, isFetchingNextPage, loadMore])

  // While a city change is in flight the query keeps the previous city's
  // venues as placeholder data. Hide them so the list and markers always match
  // the city shown in the heading.
  const venues = useMemo(
    () => (isPlaceholderData ? [] : venuesFromPages(data)),
    [data, isPlaceholderData],
  )
  const totalVenues = isPlaceholderData
    ? 0
    : (venueCountFromPages(data) ?? venues.length)
  const cityName = city?.name ?? null
  const venueResults = useMemo(() => venues.map(venueToSearchResult), [venues])

  usePageTitle(cityName ? `${cityName} - G-Spotter` : 'G-Spotter')

  return (
    <main
      id="main-content"
      className="relative h-[calc(100svh_-_57px)] overflow-hidden sm:h-[calc(100svh_-_65px)]"
    >
      <h1 className="sr-only">
        {cityName ? `Venues in ${cityName}` : 'City venues'}
      </h1>

      <div className="absolute inset-3 overflow-hidden rounded-3xl bg-(--surface-strong) shadow-[0_24px_70px_rgba(0,0,0,0.28)] sm:inset-4">
        <ClientMap
          nearby={venueResults}
          userLocation={coordinates}
          isMockLocation={usingMockLocation}
          center={cityCoordinates}
          zoom={13}
          flyToUser={false}
          onRadiusChange={setRadiusFromMap}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-24 z-[950] flex justify-center sm:bottom-4">
        <div className="pointer-events-auto w-full max-w-xl">
          <MockLocationNotice />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-3 flex gap-4 rounded-3xl p-3 sm:inset-4 sm:p-4">
        <CityVenuesSidebar
          cityName={cityName}
          venues={venueResults}
          totalVenues={totalVenues}
          isPending={isPending || isPlaceholderData}
          isError={isError}
          hasMorePages={hasMorePages}
          isFetchingNextPage={isFetchingNextPage}
          isFetchNextPageError={isFetchNextPageError}
          locating={locating}
          locationError={locationError}
          onLoadMore={loadMore}
          onRefresh={() => void refreshLocation()}
          sentinelRef={sentinelRef}
        />

        <div className="pointer-events-auto relative z-[950] ml-auto flex w-full max-w-136 flex-col gap-2 self-start">
          <SearchBox
            coordinates={coordinates}
            filters={searchFilters}
            from="/$cityId/venues/"
          />
          <SearchFilters
            filters={searchFilters}
            coordinates={cityCoordinates}
            onChange={updateSearchFilters}
          />
        </div>
      </div>
    </main>
  )
}
