import { prisma } from '@t09-project-2/db'

import { builder } from '../../builder.js'
import { searchCities } from '../../geocoding.js'
import { requireAdmin } from '../shared/auth.js'
import { cityPlaceRef } from '../types/city.js'

builder.queryFields((t) => ({
  city: t.prismaField({
    type: ['City'],
    args: {
      name: t.arg.string({ required: true }),
    },
    resolve: (query, _parent, args) =>
      prisma.city.findMany({
        ...query,
        where: {
          name: {
            contains: args.name,
            mode: 'insensitive',
          },
        },
        orderBy: [{ name: 'asc' }, { country: 'asc' }],
      }),
  }),
  citySearch: t.field({
    type: [cityPlaceRef],
    description:
      'Search the local cities first and only fall back to Nominatim when there are no existing matches.',
    args: {
      name: t.arg.string({ required: true }),
    },
    resolve: async (_parent, args, context) => {
      requireAdmin(context)

      const term = args.name.trim()

      if (!term) return []

      const dbCities = await prisma.city.findMany({
        where: {
          name: {
            contains: term,
            mode: 'insensitive',
          },
        },
        orderBy: [{ name: 'asc' }, { country: 'asc' }],
      })

      // Returning local matches without contacting Nominatim keeps the number
      // of external requests down; Nominatim allows at most one per second.
      if (dbCities.length > 0) {
        return dbCities.map((city) => ({
          id: city.id,
          name: city.name,
          displayName: city.displayName,
          country: city.country,
          lat: city.centreLat,
          lon: city.centreLon,
        }))
      }

      return term.length < 2 ? [] : await searchCities(term)
    },
  }),
  cityById: t.prismaField({
    type: 'City',
    nullable: true,
    args: {
      id: t.arg.string({ required: true }),
    },
    resolve: (query, _parent, args) =>
      prisma.city.findUnique({
        ...query,
        where: { id: args.id },
      }),
  }),
}))
