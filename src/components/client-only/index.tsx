import type { ComponentProps, ComponentType, ReactNode } from 'react'

import { lazy, Suspense } from 'react'

import { useHydrated } from '@/hooks'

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
