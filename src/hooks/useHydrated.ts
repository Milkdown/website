import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

// Returns false during prerender and hydration, and true after hydration.
//
// The prerendered HTML does not know the search and the hash of the URL.
// If the first render in the browser reads them, the result can be different
// from the HTML. React does not fix different attributes, such as `className`,
// during hydration. Read the search and the hash only when this returns true.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
