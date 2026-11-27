import { describe, expect, it } from 'vitest'

import { getOpenStatus } from '../opening-hours'

const weekdayHours = {
  days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  opening: '2026-10-01T14:00:00.000Z',
  closing: '2026-10-02T02:00:00.000Z',
}

describe('getOpenStatus', () => {
  it('returns open during a same-day interval', () => {
    expect(
      getOpenStatus(
        [weekdayHours],
        'UTC',
        new Date('2026-10-05T15:00:00.000Z'),
      ),
    ).toBe('open')
  })

  it('returns closed before opening', () => {
    expect(
      getOpenStatus(
        [weekdayHours],
        'UTC',
        new Date('2026-10-05T03:00:00.000Z'),
      ),
    ).toBe('closed')
  })

  it('returns open after midnight for the previous day schedule', () => {
    expect(
      getOpenStatus(
        [weekdayHours],
        'UTC',
        new Date('2026-10-06T01:00:00.000Z'),
      ),
    ).toBe('open')
    expect(
      getOpenStatus(
        [weekdayHours],
        'UTC',
        new Date('2026-10-03T01:00:00.000Z'),
      ),
    ).toBe('open')
  })

  it('returns closed after an overnight interval ends', () => {
    expect(
      getOpenStatus(
        [weekdayHours],
        'UTC',
        new Date('2026-10-06T03:00:00.000Z'),
      ),
    ).toBe('closed')
  })

  it('returns open for a matching weekend schedule', () => {
    expect(
      getOpenStatus(
        [
          {
            days: ['SAT', 'SUN'],
            opening: '2026-10-01T12:00:00.000Z',
            closing: '2026-10-01T23:00:00.000Z',
          },
        ],
        'UTC',
        new Date('2026-10-04T15:00:00.000Z'),
      ),
    ).toBe('open')
  })

  it('returns unknown when no usable schedule exists', () => {
    expect(getOpenStatus([], 'UTC', new Date())).toBe('unknown')
    expect(
      getOpenStatus(
        [{ ...weekdayHours, days: [] }],
        'UTC',
        new Date('2026-10-05T15:00:00.000Z'),
      ),
    ).toBe('unknown')
  })
})
