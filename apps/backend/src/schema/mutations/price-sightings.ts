import { prisma } from '@t09-project-2/db'
import { GraphQLError } from 'graphql'

import { builder } from '../../builder.js'
import { glassSizeRef, limitationsRef } from '../shared/enums.js'
import { requireAdmin } from '../shared/auth.js'

builder.mutationFields((t) => ({
  createPriceSighting: t.prismaFieldWithInput({
    type: 'PriceSighting',
    input: {
      venueId: t.input.string({ required: true }),
      price: t.input.float({
        required: true,
        description: 'Price in NOK.',
      }),
      size: t.input.field({ type: glassSizeRef, required: true }),
      sizeMl: t.input.float({
        description: 'Serving size in millilitres, when known.',
      }),
      limitation: t.input.field({
        type: [limitationsRef],
        required: false,
        description: 'Defaults to no limitations.',
      }),
      timeStart: t.input.field({
        type: 'DateTime',
        description: 'Start of the time-limited offer. Requires TIME.',
      }),
      timeEnd: t.input.field({
        type: 'DateTime',
        description: 'End of the time-limited offer. Requires TIME.',
      }),
    },
    resolve: async (query, _parent, args) => {
      const { venueId, price, size, sizeMl, timeStart, timeEnd } = args.input
      const limitation = args.input.limitation ?? []

      if (!Number.isFinite(price) || price <= 0) {
        throw new GraphQLError('Price must be greater than 0', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      if (sizeMl != null && (!Number.isFinite(sizeMl) || sizeMl <= 0)) {
        throw new GraphQLError('sizeMl must be greater than 0', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const hasTimeLimit = limitation.includes('TIME')

      if (hasTimeLimit !== (timeStart != null && timeEnd != null)) {
        throw new GraphQLError(
          'timeStart and timeEnd are required when limitation includes TIME, and must otherwise be omitted',
          { extensions: { code: 'BAD_USER_INPUT' } },
        )
      }

      const venue = await prisma.venue.findUnique({
        where: { id: venueId },
        select: { id: true },
      })

      if (venue === null) {
        throw new GraphQLError(`Unknown venue: ${venueId}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      return prisma.priceSighting.create({
        ...query,
        data: {
          venue: { connect: { id: venueId } },
          price,
          size,
          sizeMl: sizeMl ?? null,
          limitation: [...limitation],
          timeStart: timeStart ?? null,
          timeEnd: timeEnd ?? null,
          timeSighted: new Date(),
        },
      })
    },
  }),
  deletePriceSighting: t.field({
    type: 'Boolean',
    description: 'Permanently delete a price sighting.',
    args: {
      id: t.arg.string({ required: true }),
    },
    resolve: async (_parent, args, context) => {
      requireAdmin(context)

      const sighting = await prisma.priceSighting.findUnique({
        where: { id: args.id },
        select: { id: true },
      })

      if (sighting === null) {
        throw new GraphQLError(`Unknown price sighting: ${args.id}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      await prisma.priceSighting.delete({ where: { id: args.id } })

      return true
    },
  }),
}))
