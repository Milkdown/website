import type { Atom, Store } from 'jotai'

import {
  Container,
  type GeneralServiceIdentifier,
  type ServiceProvider,
  type ServiceScope,
} from '@enorim/di'
import { useAtomValue } from 'jotai'
import {
  createContext,
  createElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

export const DIContext = createContext<ServiceProvider | null>(null)

const useParentProvider = () => useContext(DIContext)

/// Makes one provider for each mount of the calling component, and disposes it
/// on unmount. Give the result to the children with `<DIContext value={...}>`.
///
/// Without `scope`, it makes a root provider. With `scope`, it makes a scoped
/// provider whose parent is the provider from the nearest `DIContext`. When
/// that parent changes, it makes a new provider, so the services of the scope
/// never resolve from a disposed parent.
///
/// The provider and its services stay the same for the whole mount. React
/// StrictMode runs an effect, its cleanup, and the effect again. Thus the
/// cleanup does not dispose at once: it waits one task, and the second effect
/// run cancels it. A component that captured a service in an effect, such as
/// an editor callback, then keeps writing to the service that React reads.
///
/// On the server, effects do not run and the provider is not disposed. Thus a
/// service must not hold a resource that needs a cleanup until a client-only
/// method, such as `connect()`, starts it.
export function useSetupDIProvider(
  container: Container,
  scope?: ServiceScope
): ServiceProvider {
  const parent = useParentProvider()
  const create = (): ServiceProvider => {
    if (!scope) return container.provider()
    if (!parent) {
      throw new Error('A scoped DI provider needs a parent DIContext.')
    }
    return container.provider(scope, parent)
  }
  const [state, setState] = useState(() => ({ parent, provider: create() }))
  const pendingDispose = useRef<{
    provider: ServiceProvider
    timer: ReturnType<typeof setTimeout>
  } | null>(null)

  let current = state
  if (scope && state.parent !== parent) {
    // Update during render: React renders this component again at once,
    // before the children see the old provider.
    current = { parent, provider: create() }
    setState(current)
  }
  const { provider } = current

  useEffect(() => {
    const pending = pendingDispose.current
    if (pending?.provider === provider) {
      // StrictMode ran the effect again: keep the provider.
      clearTimeout(pending.timer)
      pendingDispose.current = null
    }
    return () => {
      const timer = setTimeout(() => {
        if (pendingDispose.current?.timer === timer) {
          pendingDispose.current = null
        }
        provider.dispose()
      })
      pendingDispose.current = { provider, timer }
    }
  }, [provider])

  return provider
}

/// Gives its children a provider for `scope`, made with
/// `useSetupDIProvider`. Without `scope`, it gives a root provider.
///
/// @example
/// <DIScope container={rootContainer} scope={DocScope}>
///   <DocPage />
/// </DIScope>
export function DIScope({
  container,
  scope,
  children,
}: {
  container: Container
  scope?: ServiceScope
  children: ReactNode
}) {
  const provider = useSetupDIProvider(container, scope)
  return createElement(DIContext, { value: provider }, children)
}

export function useService<T>(identifier: GeneralServiceIdentifier<T>): T {
  const provider = useParentProvider()
  if (!provider) {
    throw new Error('useService must be called below a DIContext.')
  }
  return provider.get(identifier)
}

type AtomKey<S> = {
  [K in keyof S & string]: K extends `${infer Name}Atom`
    ? S[K] extends Atom<unknown>
      ? Name
      : never
    : never
}[keyof S & string]

type AtomValueOf<S, K extends string> =
  S[`${K}Atom` & keyof S] extends Atom<infer Value> ? Awaited<Value> : never

/// Reads `service[key + 'Atom']` from the store of the service.
///
/// Do not call `useAtomValue(service.fooAtom)` directly. It reads from the
/// nearest jotai `Provider`, which is not the store that the service writes
/// to. The component then gets the default value of the atom, and nothing
/// throws.
export function useServiceAtomValue<
  S extends { readonly store: Store },
  K extends AtomKey<S>,
>(service: S, key: K): AtomValueOf<S, K> {
  const target = service[`${key}Atom` as keyof S] as Atom<AtomValueOf<S, K>>
  return useAtomValue(target, { store: service.store }) as AtomValueOf<S, K>
}
