import { builder } from '../../builder.js'

export const openingHoursRef = builder.prismaObject('OpeningHours', {
  fields: (t) => ({
    days: t.exposeStringList('days'),
    opening: t.expose('opening', { type: 'DateTime' }),
    closing: t.expose('closing', { type: 'DateTime' }),
  }),
})

export const openingHoursNoteRef = builder.prismaObject('OpeningHoursNote', {
  fields: (t) => ({
    days: t.exposeStringList('days'),
    note: t.exposeString('note'),
  }),
})
