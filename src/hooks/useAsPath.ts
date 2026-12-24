import { useLocation } from 'react-router'

// Returns the path with the search and the hash, like `router.asPath` in Next.js.
export const useAsPath = () => {
  const { pathname, search, hash } = useLocation()
  return pathname + search + hash
}
