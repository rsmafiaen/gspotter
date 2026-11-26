import { GlassSize } from '@t09-project-2/db'

import { builder } from '../../builder.js'

export const glassSizeRef = builder.enumType('GlassSize', {
  values: {
    PINT: { value: GlassSize.PINT },
    HALF_LITER: { value: GlassSize.HALF_LITER },
    QUARTER_LITER: { value: GlassSize.QUARTER_LITER },
    CAN: { value: GlassSize.CAN },
    OTHER: { value: GlassSize.OTHER },
  },
})

export const dayRef = builder.enumType('Day', {
  values: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const,
})

export const limitationsRef = builder.enumType('Limitations', {
  values: ['TIME', 'MEMBERSHIP'] as const,
})
