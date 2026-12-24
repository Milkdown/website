import { useLocation } from 'react-router'

import { useHydrated } from './useHydrated'

// Returns the path with the search and the hash, like `router.asPath` in Next.js.
// Like Next.js, it returns only the pathname until hydration is complete.
export const useAsPath = () => {
  const { pathname, search, hash } = useLocation()
  const hydrated = useHydrated()
  return hydrated ? pathname + search + hash : pathname
}
