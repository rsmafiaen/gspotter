import { IconRouteSquare } from '@tabler/icons-react'
import { HarpIcon } from '#/components/HarpIcon'
import { OpenStatusChip } from '#/components/OpenStatusChip'
import {
  formatOpeningDays,
  formatOpeningTime,
} from '#/lib/format-opening-hours'
import { formatPrice } from '#/lib/format-price'
import { useUserTimeZone } from '#/lib/use-user-time-zone'
import type { SearchResult } from '#/types/search'

export function ViewVenue({
  venue,
  showDirections = false,
}: {
  venue: SearchResult
  showDirections?: boolean
}) {
  const timeZone = useUserTimeZone()
  const directionsAddress = venue.longAddress || venue.address

  return (
    <article className="rounded-2xl bg-(--surface-strong) p-5 text-(--sea-ink)">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mt-1 text-xl font-extrabold">{venue.name}</h2>
            <OpenStatusChip
              openingHours={venue.openingHours}
              timeZone={timeZone}
            />
          </div>
        </div>
        {venue.averageRating != null && (
          <p
            title={`Average rating ${venue.averageRating.toFixed(1)} out of 5 from ${
              venue.reviewCount ?? 0
            } ${(venue.reviewCount ?? 0) === 1 ? 'review' : 'reviews'}`}
            className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold text-(--sea-ink)"
          >
            <span className="hidden sm:block">Average rating:</span>
            <HarpIcon />
            <span>{venue.averageRating.toFixed(1)}</span>
            <span className="sr-only">
              out of 5 from {venue.reviewCount ?? 0}{' '}
              {(venue.reviewCount ?? 0) === 1 ? 'review' : 'reviews'}
            </span>
          </p>
        )}
      </div>

      {showDirections && directionsAddress ? (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-(--sea-ink-soft)">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
              directionsAddress,
            )}`}
            target="_blank"
            rel="noreferrer"
            title={directionsAddress}
            aria-label="Get directions"
            className="inline-flex items-center gap-1 font-bold text-(--lagoon-deep) hover:underline"
          >
            <span>{venue.address}</span>
            <IconRouteSquare aria-hidden="true" className="size-4" />
          </a>
        </p>
      ) : (
        <p className="mt-1 text-sm text-(--sea-ink-soft)">{venue.address}</p>
      )}
      {venue.latestPriceSighting && (
        <p className="mt-3 text-sm">
          <span className="font-semibold">Latest price:</span>{' '}
          {formatPrice(venue.latestPriceSighting)}
        </p>
      )}
      <h3 className="mt-4 text-sm font-bold">Opening hours</h3>
      {venue.openingHours?.length || venue.openingHoursNotes?.length ? (
        <ul className="mt-1">
          {venue.openingHours?.map((openingHours, index) => (
            <li
              key={index}
              className="flex items-baseline justify-between gap-4 py-2 text-sm"
            >
              <span className="font-semibold">
                {formatOpeningDays(openingHours.days)}
              </span>
              <span className="text-(--sea-ink-soft)">
                {formatOpeningTime(openingHours.opening, timeZone)} -{' '}
                {formatOpeningTime(openingHours.closing, timeZone)}
              </span>
            </li>
          ))}
          {venue.openingHoursNotes?.map((openingHoursNote, index) => (
            <li
              key={`note-${index}`}
              className="flex items-baseline justify-between gap-4 py-2 text-sm"
            >
              <span className="font-semibold">
                {formatOpeningDays(openingHoursNote.days)}
              </span>
              <span className="text-(--sea-ink-soft)">
                {openingHoursNote.note}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-(--sea-ink-soft)">
          No opening hours listed.
        </p>
      )}
    </article>
  )
}
