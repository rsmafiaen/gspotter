import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { OpenStatusChip } from '../OpenStatusChip'

const weekdayHours = {
  days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  opening: '2026-10-01T14:00:00.000Z',
  closing: '2026-10-02T02:00:00.000Z',
}

describe('OpenStatusChip', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows when a venue is open', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-05T15:00:00.000Z'))

    render(<OpenStatusChip openingHours={[weekdayHours]} timeZone="UTC" />)

    expect(screen.getByText('Open now')).toBeInTheDocument()
  })

  it('shows when a venue is closed', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-05T03:00:00.000Z'))

    render(<OpenStatusChip openingHours={[weekdayHours]} timeZone="UTC" />)

    expect(screen.getByText('Closed')).toBeInTheDocument()
  })

  it('shows an unknown state when hours are missing', () => {
    render(<OpenStatusChip openingHours={null} timeZone="UTC" />)

    expect(screen.getByText('Hours unknown')).toBeInTheDocument()
  })
})
