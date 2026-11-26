import { prisma } from '@t09-project-2/db'

import { builder } from '../../builder.js'
import { searchCities } from '../../geocoding.js'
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
        orderBy: { name: 'asc' },
      }),
  }),
  cityPlaceSearch: t.field({
    type: [cityPlaceRef],
    args: {
      name: t.arg.string({ required: true }),
    },
    description:
      'Search cities through Nominatim. Used by the admin form to find places outside the local database.',
    resolve: (_parent, args) => {
      const term = args.name.trim()

      return term.length < 2 ? [] : searchCities(term)
    },
  }),
}))
