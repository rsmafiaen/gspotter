import { prisma } from '@t09-project-2/db'

import { builder } from '../../builder.js'
import { glassSizeRef } from '../shared/enums.js'
import { searchResultRef } from '../types/search-result.js'
import { findFilteredVenues } from '../venue-search.js'

builder.queryFields((t) => ({
  search: t.field({
    type: [searchResultRef],
    args: {
      term: t.arg.string({ required: true }),
      lat: t.arg.float({
        description:
          'Latitude used to calculate distance to each venue and to filter by distance.',
      }),
      lon: t.arg.float({
        description:
          'Longitude used to calculate distance to each venue and to filter by distance.',
      }),
      maxDistanceKm: t.arg.float({
        description:
          'Only return venues within this many kilometres of lat/lon.',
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
    resolve: async (_parent, args) => {
      const sizes = args.sizes ?? []
      const hasVenueFilters =
        sizes.length > 0 ||
        args.minPrice != null ||
        args.maxPrice != null ||
        args.minRating != null ||
        (args.lat != null && args.lon != null && args.maxDistanceKm != null)

      const [rows, cities] = await Promise.all([
        findFilteredVenues({
          term: args.term,
          cityId: null,
          lat: args.lat ?? null,
          lon: args.lon ?? null,
          maxDistanceKm: args.maxDistanceKm ?? null,
          minPrice: args.minPrice ?? null,
          maxPrice: args.maxPrice ?? null,
          sizes,
          minRating: args.minRating ?? null,
        }),
        hasVenueFilters
          ? Promise.resolve([])
          : prisma.city.findMany({
              where: {
                name: {
                  contains: args.term,
                  mode: 'insensitive',
                },
              },
              orderBy: { name: 'asc' },
            }),
      ])

      const venues =
        rows.length === 0
          ? []
          : await prisma.venue.findMany({
              where: { id: { in: rows.map((row) => row.id) } },
              include: {
                openingHours: true,
                openingHoursNotes: true,
                pricesSighted: true,
              },
            })

      const venuesById = new Map(
        venues.map((venue) => [venue.id, venue] as const),
      )

      const venueResults = rows.flatMap((row) => {
        const venue = venuesById.get(row.id)

        if (!venue) return []

        const latestPriceSighting = row.price_sighting_id
          ? (venue.pricesSighted.find(
              (sighting) => sighting.id === row.price_sighting_id,
            ) ?? null)
          : null

        return [
          {
            id: venue.id,
            cityId: venue.cityId,
            type: 'venue' as const,
            name: venue.name,
            country: null,
            lat: venue.lat,
            lon: venue.lon,
            distanceKm: row.distance_km,
            address: venue.address,
            longAddress: venue.longAddress,
            openingHours: venue.openingHours,
            openingHoursNotes: venue.openingHoursNotes,
            latestPriceSighting,
            averageRating: row.average_rating,
            reviewCount: row.review_count,
          },
        ]
      })

      return [
        ...venueResults,
        ...cities.map((city) => ({
          id: city.id,
          cityId: null,
          type: 'city' as const,
          name: city.name,
          country: city.country,
          lat: city.centreLat,
          lon: city.centreLon,
          distanceKm: null,
          address: null,
          longAddress: null,
          openingHours: null,
          openingHoursNotes: null,
          latestPriceSighting: null,
          averageRating: null,
          reviewCount: 0,
        })),
      ]
    },
  }),
}))
