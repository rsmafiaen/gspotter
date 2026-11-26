import { builder } from '../../builder.js'

builder.prismaObject('City', {
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    displayName: t.exposeString('displayName', { nullable: true }),
    lat: t.exposeFloat('centreLat'),
    lon: t.exposeFloat('centreLon'),
  }),
})

interface CityPlace {
  name: string
  displayName: string
  lat: number
  lon: number
}

export const cityPlaceRef = builder
  .objectRef<CityPlace>('CityPlace')
  .implement({
    fields: (t) => ({
      name: t.exposeString('name'),
      displayName: t.exposeString('displayName'),
      lat: t.exposeFloat('lat'),
      lon: t.exposeFloat('lon'),
    }),
  })
