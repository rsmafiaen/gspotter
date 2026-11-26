import { builder } from '../../builder.js'

builder.prismaObject('City', {
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    country: t.exposeString('country'),
    displayName: t.exposeString('displayName', { nullable: true }),
    lat: t.exposeFloat('centreLat'),
    lon: t.exposeFloat('centreLon'),
  }),
})

interface CityPlace {
  id: string | null
  name: string
  displayName: string | null
  country: string
  lat: number
  lon: number
}

export const cityPlaceRef = builder
  .objectRef<CityPlace>('CityPlace')
  .implement({
    fields: (t) => ({
      id: t.exposeString('id', { nullable: true }),
      name: t.exposeString('name'),
      displayName: t.exposeString('displayName', { nullable: true }),
      country: t.exposeString('country'),
      lat: t.exposeFloat('lat'),
      lon: t.exposeFloat('lon'),
    }),
  })
