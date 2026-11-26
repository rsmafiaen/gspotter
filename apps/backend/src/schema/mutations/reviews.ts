import { prisma } from '@t09-project-2/db'
import { GraphQLError } from 'graphql'

import { builder } from '../../builder.js'
import { requireAdmin } from '../shared/auth.js'

builder.mutationFields((t) => ({
  createReview: t.prismaFieldWithInput({
    type: 'Review',
    input: {
      venueId: t.input.string({ required: true }),
      username: t.input.string({ required: true }),
      body: t.input.string({ required: true }),
      rating: t.input.int({ required: true }),
    },
    resolve: (query, _parent, args) =>
      prisma.review.create({
        ...query,
        data: {
          ...args.input,
        },
      }),
  }),
  deleteReview: t.field({
    type: 'Boolean',
    description: 'Permanently delete a review.',
    args: {
      id: t.arg.string({ required: true }),
    },
    resolve: async (_parent, args, context) => {
      requireAdmin(context)

      const review = await prisma.review.findUnique({
        where: { id: args.id },
        select: { id: true },
      })

      if (review === null) {
        throw new GraphQLError(`Unknown review: ${args.id}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      await prisma.review.delete({ where: { id: args.id } })

      return true
    },
  }),
}))
