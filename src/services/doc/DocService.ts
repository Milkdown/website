import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

import { disposeSymbol } from '@/di/polyfill'

export type OutlineItem = { text: string; level: number; id: string }

const readHash = () => window.location.hash.split('#')[1] ?? ''

/// The state of one doc or blog page: the outline of the document, and the
/// heading that the URL hash points to.
export class DocService {
  readonly store: JotaiStoreProvider['store']
  readonly outlineAtom = atom<OutlineItem[]>([])
  /// The id of the heading in the URL hash, or an empty string.
  readonly activeIdAtom = atom('')

  private teardown: (() => void) | null = null

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  setOutline(items: OutlineItem[]) {
    this.store.set(this.outlineAtom, items)
  }

  /// Client only. Reads the URL hash now, and again on each `hashchange`.
  /// A router navigation does not fire `hashchange`, so call it again when
  /// the location changes. Call the result in the cleanup.
  connectHash(): () => void {
    this.teardown?.()

    const sync = () => this.store.set(this.activeIdAtom, readHash())
    sync()
    window.addEventListener('hashchange', sync)

    const teardown = () => {
      window.removeEventListener('hashchange', sync)
      if (this.teardown === teardown) this.teardown = null
    }
    this.teardown = teardown
    return teardown
  }

  [disposeSymbol]() {
    this.teardown?.()
  }
}
