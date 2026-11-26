import { prisma } from '@t09-project-2/db'
import { GraphQLError } from 'graphql'

import { builder } from '../../builder.js'
import { requireAdmin } from '../shared/auth.js'

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const latDelta = toRadians(bLat - aLat)
  const lonDelta = toRadians(bLon - aLon)
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(toRadians(aLat)) *
      Math.cos(toRadians(bLat)) *
      Math.sin(lonDelta / 2) ** 2

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

builder.mutationFields((t) => ({
  createCity: t.prismaFieldWithInput({
    type: 'City',
    input: {
      name: t.input.string({ required: true }),
      displayName: t.input.string({
        required: false,
        description:
          'Full place name from Nominatim, including region and country.',
      }),
      country: t.input.string({
        required: true,
        description: 'ISO 3166-1 alpha-2 country code, for example NO.',
      }),
      lat: t.input.float({
        required: true,
        description: 'Latitude of the city centre.',
      }),
      lon: t.input.float({
        required: true,
        description: 'Longitude of the city centre.',
      }),
    },
    resolve: async (query, _parent, args, context) => {
      requireAdmin(context)

      const name = args.input.name.trim()
      const displayName = args.input.displayName?.trim() || null
      const country = args.input.country.trim().toUpperCase()
      const { lat, lon } = args.input

      if (!name) {
        throw new GraphQLError('City name is required', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      if (!/^[A-Z]{2}$/.test(country)) {
        throw new GraphQLError(
          'country must be a two-letter ISO 3166-1 alpha-2 code',
          { extensions: { code: 'BAD_USER_INPUT' } },
        )
      }

      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        throw new GraphQLError('lat must be between -90 and 90', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
        throw new GraphQLError('lon must be between -180 and 180', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const candidates = await prisma.city.findMany({
        where: {
          name: {
            equals: name,
            mode: 'insensitive',
          },
          country: {
            equals: country,
            mode: 'insensitive',
          },
        },
      })

      const normalizedDisplayName = displayName?.toLocaleLowerCase('nb-NO')
      const existing =
        candidates.find(
          (city) =>
            (normalizedDisplayName !== undefined &&
              city.displayName?.toLocaleLowerCase('nb-NO') ===
                normalizedDisplayName) ||
            distanceKm(lat, lon, city.centreLat, city.centreLon) <= 25,
        ) ?? null

      if (existing !== null) return existing

      return prisma.city.create({
        ...query,
        data: {
          name,
          displayName,
          country,
          centreLat: lat,
          centreLon: lon,
        },
      })
    },
  }),
}))
