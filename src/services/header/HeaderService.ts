import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

/// The state of the site header: if the header shows, and the state of the
/// mobile sidebar.
export class HeaderService {
  readonly store: JotaiStoreProvider['store']
  /// If the header shows. The home page hides it until the user scrolls.
  readonly displayAtom = atom(false)
  /// If the mobile sidebar is open.
  readonly sidebarOpenAtom = atom(false)
  /// The doc scope that the mobile sidebar shows, such as `guide`. An empty
  /// string shows the list of all scopes.
  readonly sidebarScopeAtom = atom('')

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  setDisplay(display: boolean) {
    this.store.set(this.displayAtom, display)
  }

  /// For the home page only. Shows the header when the page scrolls, and
  /// hides it again at the top of the page.
  onHomeScroll(scrollTop: number) {
    if (!this.store.get(this.displayAtom)) {
      this.setDisplay(true)
      return
    }
    if (scrollTop === 0) this.setDisplay(false)
  }

  isSidebarOpen() {
    return this.store.get(this.sidebarOpenAtom)
  }

  setSidebarOpen(open: boolean) {
    this.store.set(this.sidebarOpenAtom, open)
  }

  setSidebarScope(scope: string) {
    this.store.set(this.sidebarScopeAtom, scope)
  }
}
