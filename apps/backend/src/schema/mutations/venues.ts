import { prisma } from '@t09-project-2/db'
import type { Prisma } from '@t09-project-2/db'
import { GraphQLError } from 'graphql'

import { builder } from '../../builder.js'
import { countryName } from '../../country.js'
import { geocodeAddress } from '../../geocoding.js'
import { requireAdmin } from '../shared/auth.js'
import {
  openingHoursInputRef,
  openingHoursNoteInputRef,
} from '../shared/inputs.js'

builder.mutationFields((t) => ({
  createVenue: t.prismaFieldWithInput({
    type: 'Venue',
    input: {
      name: t.input.string({ required: true }),
      address: t.input.string({
        required: true,
        description:
          'Street address used to look up the venue coordinates with Nominatim, together with the city and country.',
      }),
      cityId: t.input.string({
        required: true,
        description:
          'ID of an existing city, for example from the city search.',
      }),
      openingHours: t.input.field({
        type: [openingHoursInputRef],
        required: false,
      }),
      openingHoursNotes: t.input.field({
        type: [openingHoursNoteInputRef],
        required: false,
      }),
    },
    resolve: async (query, _parent, args, context) => {
      requireAdmin(context)

      const city = await prisma.city.findUnique({
        where: { id: args.input.cityId },
        select: { id: true, name: true, country: true },
      })

      if (city === null) {
        throw new GraphQLError(`Unknown city: ${args.input.cityId}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const coordinates = await geocodeAddress(
        args.input.address,
        city.name,
        countryName(city.country) ?? city.country,
      )

      if (coordinates === null) {
        throw new GraphQLError(
          `Could not geocode address: ${args.input.address}`,
          { extensions: { code: 'BAD_USER_INPUT' } },
        )
      }

      return prisma.venue.create({
        ...query,
        data: {
          name: args.input.name,
          address: args.input.address,
          longAddress: coordinates.longAddress,
          lat: coordinates.lat,
          lon: coordinates.lon,
          city: { connect: { id: city.id } },
          openingHours: args.input.openingHours
            ? {
                create: args.input.openingHours.map((hours) => ({
                  days: [...hours.days],
                  opening: hours.opening,
                  closing: hours.closing,
                })),
              }
            : undefined,
          openingHoursNotes: args.input.openingHoursNotes
            ? {
                create: args.input.openingHoursNotes.map((note) => ({
                  days: [...note.days],
                  note: note.note,
                })),
              }
            : undefined,
        },
      })
    },
  }),
  updateVenue: t.prismaFieldWithInput({
    type: 'Venue',
    description:
      'Update a venue. Only the provided fields are changed; providing opening hours replaces the existing entries.',
    input: {
      id: t.input.string({ required: true }),
      name: t.input.string({ required: false }),
      address: t.input.string({
        required: false,
        description:
          'Street address used to refresh the venue coordinates when it changes.',
      }),
      longAddress: t.input.string({
        required: false,
        description:
          'Full address used as the Google Maps directions destination. It is regenerated from Nominatim when the address or city changes.',
      }),
      cityId: t.input.string({
        required: false,
        description:
          'ID of an existing city, for example from the city search.',
      }),
      openingHours: t.input.field({
        type: [openingHoursInputRef],
        required: false,
      }),
      openingHoursNotes: t.input.field({
        type: [openingHoursNoteInputRef],
        required: false,
      }),
    },
    resolve: async (query, _parent, args, context) => {
      requireAdmin(context)

      const existing = await prisma.venue.findUnique({
        where: { id: args.input.id },
        select: { id: true, address: true, longAddress: true, cityId: true },
      })

      if (existing === null) {
        throw new GraphQLError(`Unknown venue: ${args.input.id}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const address = args.input.address ?? existing.address
      const cityId = args.input.cityId ?? existing.cityId
      const city = await prisma.city.findUnique({
        where: { id: cityId },
        select: { id: true, name: true, country: true },
      })

      if (city === null) {
        throw new GraphQLError(`Unknown city: ${cityId}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const addressOrCityChanged =
        address !== existing.address || cityId !== existing.cityId
      const coordinates = addressOrCityChanged
        ? await geocodeAddress(
            address,
            city.name,
            countryName(city.country) ?? city.country,
          )
        : null

      if (addressOrCityChanged && coordinates === null) {
        throw new GraphQLError(`Could not geocode address: ${address}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const longAddress = args.input.longAddress?.trim()
      const longAddressChanged =
        longAddress != null &&
        longAddress.length > 0 &&
        longAddress !== existing.longAddress
      const data: Prisma.VenueUpdateInput = {
        ...(args.input.name != null ? { name: args.input.name } : {}),
        ...(args.input.address != null ? { address } : {}),
        ...(args.input.cityId != null
          ? { city: { connect: { id: city.id } } }
          : {}),
        ...(coordinates !== null
          ? {
              lat: coordinates.lat,
              lon: coordinates.lon,
              longAddress: longAddressChanged
                ? longAddress
                : coordinates.longAddress,
            }
          : longAddressChanged
            ? { longAddress }
            : {}),
        ...(args.input.openingHours != null
          ? {
              openingHours: {
                deleteMany: {},
                create: args.input.openingHours.map((hours) => ({
                  days: [...hours.days],
                  opening: hours.opening,
                  closing: hours.closing,
                })),
              },
            }
          : {}),
        ...(args.input.openingHoursNotes != null
          ? {
              openingHoursNotes: {
                deleteMany: {},
                create: args.input.openingHoursNotes.map((note) => ({
                  days: [...note.days],
                  note: note.note,
                })),
              },
            }
          : {}),
      }

      return prisma.venue.update({
        ...query,
        where: { id: args.input.id },
        data,
      })
    },
  }),
  deleteVenue: t.field({
    type: 'Boolean',
    description:
      'Permanently delete a venue together with its opening hours, prices and reviews.',
    args: {
      id: t.arg.string({ required: true }),
    },
    resolve: async (_parent, args, context) => {
      requireAdmin(context)

      const venue = await prisma.venue.findUnique({
        where: { id: args.id },
        select: { id: true },
      })

      if (venue === null) {
        throw new GraphQLError(`Unknown venue: ${args.id}`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      await prisma.$transaction([
        prisma.openingHours.deleteMany({ where: { venueId: args.id } }),
        prisma.openingHoursNote.deleteMany({ where: { venueId: args.id } }),
        prisma.priceSighting.deleteMany({ where: { venueId: args.id } }),
        prisma.review.deleteMany({ where: { venueId: args.id } }),
        prisma.venue.delete({ where: { id: args.id } }),
      ])

      return true
    },
  }),
}))
