import { useEffect, useState } from 'react'

/**
 * Keeps a Date ticking so time-sensitive UI (such as an open-now chip)
 * refreshes while the page stays open.
 */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), intervalMs)

    return () => window.clearInterval(interval)
  }, [intervalMs])

  return now
}
