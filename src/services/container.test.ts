import type { ServiceScope, Type } from '@enorim/di'

import { describe, expect, it } from 'vitest'

import { JotaiStoreProvider } from '@/di'

import { AgentDemoScope, AgentDemoService } from './agent-demo'
import { rootContainer } from './container'
import { DocScope, DocService } from './doc'
import { DocSearchConfig } from './doc-search'
import { HeaderService } from './header'
import { PlaygroundScope, PlaygroundService } from './playground'
import { PwaService } from './pwa'
import { ThemeService } from './theme'
import { ToastService } from './toast'

describe('rootContainer', () => {
  it('resolves every root service', () => {
    const root = rootContainer.provider()
    expect(root.get(JotaiStoreProvider)).toBeInstanceOf(JotaiStoreProvider)
    expect(root.get(DocSearchConfig)).toHaveProperty('indexName')
    expect(root.get(ThemeService)).toBeInstanceOf(ThemeService)
    expect(root.get(ToastService)).toBeInstanceOf(ToastService)
    expect(root.get(HeaderService)).toBeInstanceOf(HeaderService)
    expect(root.get(PwaService)).toBeInstanceOf(PwaService)
  })

  it('gives each scope its own store, and the root services from the parent', () => {
    const root = rootContainer.provider()
    const check = <T extends { store: unknown }>(
      scope: ServiceScope,
      service: Type<T>
    ) => {
      const provider = rootContainer.provider(scope, root)
      const instance = provider.get(service)
      expect(instance).toBeInstanceOf(service)
      expect(provider.get(JotaiStoreProvider)).not.toBe(
        root.get(JotaiStoreProvider)
      )
      // A service registered in the root by mistake would use the root store.
      expect(instance.store).toBe(provider.get(JotaiStoreProvider).store)
      expect(provider.get(ToastService)).toBe(root.get(ToastService))
    }
    check(PlaygroundScope, PlaygroundService)
    check(AgentDemoScope, AgentDemoService)
    check(DocScope, DocService)
  })

  it('makes new instances for each provider, so prerendered pages do not share state', () => {
    const a = rootContainer.provider()
    const b = rootContainer.provider()
    expect(a.get(HeaderService)).not.toBe(b.get(HeaderService))
  })
})
