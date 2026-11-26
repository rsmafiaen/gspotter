import { useEffect } from 'react'

/**
 * Keeps the browser tab title in sync with the currently displayed page.
 * Route `head` metadata handles the initial SSR title where possible; this hook
 * covers titles that depend on data loaded by React Query.
 */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}
