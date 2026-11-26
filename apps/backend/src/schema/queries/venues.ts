import { prisma } from '@t09-project-2/db'

import { builder } from '../../builder.js'
import { latestPriceSightings } from '../price-sightings.js'
import type { VenueWithPriceSightings } from '../price-sightings.js'
import { glassSizeRef } from '../shared/enums.js'
import { countFilteredVenues, findFilteredVenues } from '../venue-search.js'

function applyLatestPriceSightings(venues: VenueWithPriceSightings[]) {
  for (const venue of venues) {
    if (venue.pricesSighted) {
      venue.pricesSighted = latestPriceSightings(venue.pricesSighted)
    }
  }
}

builder.queryFields((t) => ({
  venue: t.prismaField({
    type: ['Venue'],
    args: {
      cityId: t.arg.string({
        description: 'Only return venues in this city.',
      }),
      lat: t.arg.float(),
      lon: t.arg.float(),
      limit: t.arg.int({
        description:
          'Return at most this many venues. Omit to return every venue.',
      }),
      cursor: t.arg.string({
        description:
          'Return venues after this cursor, i.e. the id of the last venue from the previous page. Use the same filters and location as the previous page.',
      }),
      maxDistanceKm: t.arg.float({
        description:
          'Only return venues within this distance in kilometres of lat/lon.',
      }),
      minPrice: t.arg.float({
        description:
          'Only return venues with a latest regular price of at least this amount (NOK).',
      }),
      maxPrice: t.arg.float({
        description:
          'Only return venues with a latest regular price of at most this amount (NOK).',
      }),
      sizes: t.arg({
        type: [glassSizeRef],
        description:
          'Only return venues with a latest regular price for at least one of these serving sizes.',
      }),
      minRating: t.arg.float({
        description:
          'Only return venues whose average review rating is at least this value.',
      }),
    },
    resolve: async (query, _parent, args) => {
      const rows = await findFilteredVenues(
        {
          term: null,
          cityId: args.cityId ?? null,
          lat: args.lat ?? null,
          lon: args.lon ?? null,
          maxDistanceKm: args.maxDistanceKm ?? null,
          minPrice: args.minPrice ?? null,
          maxPrice: args.maxPrice ?? null,
          sizes: args.sizes ?? [],
          minRating: args.minRating ?? null,
        },
        {
          orderByDistance: args.lat != null && args.lon != null,
          limit: args.limit,
          cursor: args.cursor,
        },
      )

      const venues = await prisma.venue.findMany({
        ...query,
        where: { id: { in: rows.map((row) => row.id) } },
      })

      const byId = new Map(venues.map((venue) => [venue.id, venue] as const))

      const sorted = rows.flatMap((row) => {
        const venue = byId.get(row.id)
        return venue ? [venue] : []
      })

      applyLatestPriceSightings(sorted as VenueWithPriceSightings[])

      return sorted
    },
  }),
  venueCount: t.field({
    type: 'Int',
    args: {
      cityId: t.arg.string({
        description: 'Only count venues in this city.',
      }),
      lat: t.arg.float(),
      lon: t.arg.float(),
      maxDistanceKm: t.arg.float({
        description:
          'Only count venues within this distance in kilometres of lat/lon.',
      }),
      minPrice: t.arg.float({
        description:
          'Only count venues with a latest regular price of at least this amount (NOK).',
      }),
      maxPrice: t.arg.float({
        description:
          'Only count venues with a latest regular price of at most this amount (NOK).',
      }),
      sizes: t.arg({
        type: [glassSizeRef],
        description:
          'Only count venues with a latest regular price for at least one of these serving sizes.',
      }),
      minRating: t.arg.float({
        description:
          'Only count venues whose average review rating is at least this value.',
      }),
    },
    resolve: (_parent, args) =>
      countFilteredVenues({
        term: null,
        cityId: args.cityId ?? null,
        lat: args.lat ?? null,
        lon: args.lon ?? null,
        maxDistanceKm: args.maxDistanceKm ?? null,
        minPrice: args.minPrice ?? null,
        maxPrice: args.maxPrice ?? null,
        sizes: args.sizes ?? [],
        minRating: args.minRating ?? null,
      }),
  }),
}))
