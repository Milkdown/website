import { useLocation } from 'react-router'

import { useHydrated } from './useHydrated'
import { usePathname } from './usePathname'

// Returns the path with the search and the hash, like `router.asPath` in Next.js.
// Like Next.js, it returns only the pathname until hydration is complete.
export const useAsPath = () => {
  const { search, hash } = useLocation()
  const pathname = usePathname()
  const hydrated = useHydrated()
  return hydrated ? pathname + search + hash : pathname
}
