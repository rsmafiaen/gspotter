import { DAYS } from './days'
import type { Day } from './days'
import { formatOpeningTime } from './format-opening-hours'

/**
 * Opening hours are stored as `timetz` values. The date part is only a
 * reference and never shown, so we attach times to a fixed date in the
 * Norwegian winter offset used by the seed data.
 */
export function timeToIso(time: string): string {
  return new Date(`2000-01-01T${time}:00+01:00`).toISOString()
}

export interface OpeningHoursLike {
  days: string[]
  opening: string
  closing: string
}

export type OpenStatus = 'open' | 'closed' | 'unknown'

const localTimeFormatters = new Map<string, Intl.DateTimeFormat>()

function getLocalTimeFormatter(timeZone: string) {
  const existing = localTimeFormatters.get(timeZone)

  if (existing) return existing

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  localTimeFormatters.set(timeZone, formatter)

  return formatter
}

function isDay(value: string): value is Day {
  return (DAYS as readonly string[]).includes(value)
}

function getLocalDayAndMinutes(now: Date, timeZone: string) {
  const parts = getLocalTimeFormatter(timeZone).formatToParts(now)
  const day = (parts.find((part) => part.type === 'weekday')?.value ?? '')
    .slice(0, 3)
    .toUpperCase()
  const hour = Number(parts.find((part) => part.type === 'hour')?.value)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value)

  if (!isDay(day) || !Number.isFinite(hour) || !Number.isFinite(minute)) {
    return null
  }

  return { day, minutes: hour * 60 + minute }
}

function timeToMinutes(iso: string, timeZone: string) {
  try {
    const [hour, minute] = formatOpeningTime(iso, timeZone)
      .split(':')
      .map(Number)

    return Number.isFinite(hour) && Number.isFinite(minute)
      ? hour * 60 + minute
      : null
  } catch {
    return null
  }
}

/**
 * Returns whether any opening-hours interval covers the current moment.
 * Overnight intervals belong to the day they open, so the previous day's
 * schedule is also checked for closures after midnight.
 */
export function getOpenStatus(
  entries: readonly OpeningHoursLike[] | null | undefined,
  timeZone = 'Europe/Oslo',
  now = new Date(),
): OpenStatus {
  if (!entries || entries.length === 0) return 'unknown'

  const local = getLocalDayAndMinutes(now, timeZone)

  if (!local) return 'unknown'

  const todayIndex = DAYS.indexOf(local.day)
  const yesterday = DAYS[(todayIndex + DAYS.length - 1) % DAYS.length]
  let hasValidSchedule = false

  for (const entry of entries) {
    const days = entry.days.map((day) => day.toUpperCase())
    const opening = timeToMinutes(entry.opening, timeZone)
    const closing = timeToMinutes(entry.closing, timeZone)

    if (opening === null || closing === null || !days.some(isDay)) {
      continue
    }

    hasValidSchedule = true

    const opensToday = days.includes(local.day)
    const openedYesterday = days.includes(yesterday)

    if (opening === closing) {
      if (opensToday) return 'open'
      continue
    }

    if (closing > opening) {
      if (opensToday && local.minutes >= opening && local.minutes < closing) {
        return 'open'
      }
    } else {
      if (opensToday && local.minutes >= opening) return 'open'
      if (openedYesterday && local.minutes < closing) return 'open'
    }
  }

  return hasValidSchedule ? 'closed' : 'unknown'
}
