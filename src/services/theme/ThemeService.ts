import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

import { disposeSymbol } from '@/di/polyfill'

const STORAGE_KEY = 'darkMode'

// The storage can throw, for example when the browser blocks site data.
// The theme then works for the page session only.
const readStoredDarkMode = (): boolean | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? stored === 'true' : null
  } catch {
    return null
  }
}

const writeStoredDarkMode = (darkMode: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY, String(darkMode))
  } catch {
    // Keep the in-memory value.
  }
}

const readInitialDarkMode = () => {
  // The server renders the light theme. The client reads the stored value
  // or the system theme for its first render.
  if (typeof window === 'undefined') return false
  return (
    readStoredDarkMode() ??
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

/// Owns the dark mode. The user choice is kept in `localStorage`. Until the
/// user makes a choice, each page load uses the system theme.
export class ThemeService {
  readonly store: JotaiStoreProvider['store']
  readonly darkModeAtom = atom(readInitialDarkMode())

  private teardown: (() => void) | null = null

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  setDarkMode(darkMode: boolean) {
    this.store.set(this.darkModeAtom, darkMode)
    writeStoredDarkMode(darkMode)
  }

  toggleDarkMode() {
    this.setDarkMode(!this.store.get(this.darkModeAtom))
  }

  /// Client only. Applies the theme to the document and keeps it applied.
  /// Call it from an effect, and call the result in the cleanup.
  ///
  /// It does not follow a system theme change while the page is open: a
  /// theme change recreates the editors, and the Playground editor then
  /// loses its undo history. The next page load reads the system theme again.
  connect(): () => void {
    this.teardown?.()

    const apply = () => {
      const darkMode = this.store.get(this.darkModeAtom)
      // For Algolia DocSearch
      document.documentElement.setAttribute(
        'data-theme',
        darkMode ? 'dark' : 'light'
      )
      // For TailwindCSS
      document.documentElement.classList.toggle('dark', darkMode)
    }
    apply()
    const unsubscribe = this.store.sub(this.darkModeAtom, apply)

    const teardown = () => {
      unsubscribe()
      if (this.teardown === teardown) this.teardown = null
    }
    this.teardown = teardown
    return teardown
  }

  [disposeSymbol]() {
    this.teardown?.()
  }
}
