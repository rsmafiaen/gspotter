import { builder } from '../../builder.js'

builder.prismaObject('Review', {
  fields: (t) => ({
    id: t.exposeString('id'),
    username: t.exposeString('username'),
    body: t.exposeString('body'),
    rating: t.exposeInt('rating'),
    timeCreated: t.expose('timeCreated', { type: 'DateTime' }),
    venueId: t.exposeString('venueId'),
  }),
})
