import { GraphQLError } from 'graphql'

import type { Context } from '../../context.js'

export function requireAdmin(context: Context) {
  if (context.user?.role !== 'admin') {
    throw new GraphQLError('Unauthorized', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }
}
