import type { ComponentProps, ComponentType, ReactNode } from 'react'

import { lazy, Suspense, useSyncExternalStore } from 'react'

const subscribe = () => () => {}

// Returns false during prerender and hydration, and true after hydration.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}

// Loads a component only in the browser. It replaces `next/dynamic` with `ssr: false`.
export function clientOnly<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
  fallback: ReactNode = null
) {
  const LazyComponent = lazy(load)

  function ClientOnly(props: ComponentProps<T>) {
    const hydrated = useHydrated()
    if (!hydrated) return fallback

    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    )
  }

  return ClientOnly
}
