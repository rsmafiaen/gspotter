import { builder } from '../../builder.js'
import { dayRef } from './enums.js'

export const openingHoursInputRef = builder.inputType('OpeningHoursInput', {
  fields: (t) => ({
    days: t.field({ type: [dayRef], required: true }),
    opening: t.field({ type: 'DateTime', required: true }),
    closing: t.field({ type: 'DateTime', required: true }),
  }),
})

export const openingHoursNoteInputRef = builder.inputType(
  'OpeningHoursNoteInput',
  {
    fields: (t) => ({
      days: t.field({ type: [dayRef], required: true }),
      note: t.string({ required: true }),
    }),
  },
)
