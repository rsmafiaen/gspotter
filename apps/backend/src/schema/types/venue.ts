import { builder } from '../../builder.js'

builder.prismaObject('Venue', {
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    address: t.exposeString('address'),
    longAddress: t.exposeString('longAddress'),
    lat: t.exposeFloat('lat'),
    lon: t.exposeFloat('lon'),
    openingHours: t.relation('openingHours'),
    openingHoursNotes: t.relation('openingHoursNotes'),
    city: t.relation('city'),
    pricesSighted: t.relation('pricesSighted'),
    reviews: t.relation('reviews'),
  }),
})
