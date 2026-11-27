import { getOpenStatus } from '#/lib/opening-hours'
import { useNow } from '#/lib/use-now'
import type { OpeningHoursLike, OpenStatus } from '#/lib/opening-hours'

const STATUS_LABELS: Record<OpenStatus, string> = {
  open: 'Open now',
  closed: 'Closed',
  unknown: 'Hours unknown',
}

const STATUS_TITLES: Record<OpenStatus, string> = {
  open: 'Open right now',
  closed: 'Closed right now',
  unknown: 'No opening hours available',
}

const STATUS_STYLES: Record<OpenStatus, string> = {
  open: 'border-emerald-600/30 bg-emerald-500/15 text-(--sea-ink)',
  closed: 'border-rose-600/30 bg-rose-500/15 text-(--sea-ink)',
  unknown: 'border-(--line) bg-(--chip-bg) text-(--sea-ink-soft)',
}

const DOT_STYLES: Record<OpenStatus, string> = {
  open: 'bg-emerald-500',
  closed: 'bg-rose-500',
  unknown: 'bg-(--sea-ink-soft)',
}

export function OpenStatusChip({
  openingHours,
  timeZone = 'Europe/Oslo',
  className = '',
}: {
  openingHours: readonly OpeningHoursLike[] | null | undefined
  timeZone?: string
  className?: string
}) {
  const now = useNow()
  const status = getOpenStatus(openingHours, timeZone, now)

  return (
    <span
      title={STATUS_TITLES[status]}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-bold ${STATUS_STYLES[status]} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${DOT_STYLES[status]}`}
      />
      {STATUS_LABELS[status]}
    </span>
  )
}

export default OpenStatusChip
