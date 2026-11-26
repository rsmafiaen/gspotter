import type {
  OpeningHours,
  OpeningHoursNote,
  PriceSighting,
} from '@t09-project-2/db'

import { builder } from '../../builder.js'
import { openingHoursNoteRef, openingHoursRef } from './opening-hours.js'
import { priceSightingRef } from './price-sighting.js'

type SearchResultItem = {
  id: string
  cityId: string | null
  type: 'venue' | 'city'
  name: string
  country: string | null
  lat: number
  lon: number
  distanceKm: number | null
  address: string | null
  longAddress: string | null
  openingHours: OpeningHours[] | null
  openingHoursNotes: OpeningHoursNote[] | null
  latestPriceSighting: PriceSighting | null
  averageRating: number | null
  reviewCount: number
}

export const searchResultRef = builder
  .objectRef<SearchResultItem>('SearchResult')
  .implement({
    fields: (t) => ({
      id: t.exposeString('id'),
      cityId: t.exposeString('cityId', { nullable: true }),
      type: t.exposeString('type'),
      name: t.exposeString('name'),
      country: t.exposeString('country', { nullable: true }),
      lat: t.exposeFloat('lat'),
      lon: t.exposeFloat('lon'),
      distanceKm: t.exposeFloat('distanceKm', { nullable: true }),
      address: t.exposeString('address', { nullable: true }),
      longAddress: t.exposeString('longAddress', { nullable: true }),
      openingHours: t.expose('openingHours', {
        type: [openingHoursRef],
        nullable: { list: true, items: false },
      }),
      openingHoursNotes: t.expose('openingHoursNotes', {
        type: [openingHoursNoteRef],
        nullable: { list: true, items: false },
      }),
      latestPriceSighting: t.expose('latestPriceSighting', {
        type: priceSightingRef,
        nullable: true,
      }),
      averageRating: t.exposeFloat('averageRating', { nullable: true }),
      reviewCount: t.exposeInt('reviewCount'),
    }),
  })
