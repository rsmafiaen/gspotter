import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readStoredLocation, writeStoredLocation } from '../location'

const LOCATION_STORAGE_KEY = 'g-spotter:location'
const LOCATION_TTL_MS = 60 * 60 * 1000

const coordinates = { lat: 63.415458, lon: 10.406021 }

function storedLocation() {
  const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY)

  return raw === null ? null : JSON.parse(raw)
}

describe('stored location', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-27T12:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('stores coordinates with a one hour expiry', () => {
    writeStoredLocation(coordinates)

    expect(storedLocation()).toEqual({
      ...coordinates,
      expiry: Date.now() + LOCATION_TTL_MS,
    })
  })

  it('reads coordinates while the cache is still fresh', () => {
    writeStoredLocation(coordinates)
    vi.advanceTimersByTime(LOCATION_TTL_MS - 1)

    expect(readStoredLocation()).toEqual(coordinates)
  })

  it('drops coordinates once the cache has expired', () => {
    writeStoredLocation(coordinates)
    vi.advanceTimersByTime(LOCATION_TTL_MS)

    expect(readStoredLocation()).toBeNull()
    expect(storedLocation()).toBeNull()
  })

  it('ignores entries stored with the old savedAt timestamp', () => {
    window.localStorage.setItem(
      LOCATION_STORAGE_KEY,
      JSON.stringify({ ...coordinates, savedAt: Date.now() }),
    )

    expect(readStoredLocation()).toBeNull()
    expect(storedLocation()).toBeNull()
  })

  it('clears malformed entries', () => {
    window.localStorage.setItem(LOCATION_STORAGE_KEY, 'not json')

    expect(readStoredLocation()).toBeNull()
    expect(storedLocation()).toBeNull()
  })
})
