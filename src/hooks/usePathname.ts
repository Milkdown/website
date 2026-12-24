import { useLocation } from 'react-router'

// Returns the pathname without a trailing slash.
//
// The prerender renders each page at a path with a trailing slash, such as
// `/blog/`. The browser uses `/blog`. Use this hook to compare the pathname,
// so that the prerendered HTML and the first render in the browser agree.
export const usePathname = () => {
  const { pathname } = useLocation()
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}
