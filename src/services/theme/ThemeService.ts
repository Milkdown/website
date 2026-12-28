import '@/di/polyfill'
import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

import { disposeSymbol } from '@/di/polyfill'

const STORAGE_KEY = 'darkMode'

const readStoredDarkMode = (): boolean | null => {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? stored === 'true' : null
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
/// user makes a choice, the dark mode follows the system theme.
export class ThemeService {
  readonly store: JotaiStoreProvider['store']
  readonly darkModeAtom = atom(readInitialDarkMode())

  private teardown: (() => void) | null = null

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  setDarkMode(darkMode: boolean) {
    localStorage.setItem(STORAGE_KEY, String(darkMode))
    this.store.set(this.darkModeAtom, darkMode)
  }

  toggleDarkMode() {
    this.setDarkMode(!this.store.get(this.darkModeAtom))
  }

  /// Client only. Applies the theme to the document and follows the system
  /// theme. Call it from an effect, and call the result in the cleanup.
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

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = (event: MediaQueryListEvent) => {
      if (readStoredDarkMode() !== null) return
      this.store.set(this.darkModeAtom, event.matches)
    }
    media.addEventListener('change', onSystemChange)

    const teardown = () => {
      unsubscribe()
      media.removeEventListener('change', onSystemChange)
      if (this.teardown === teardown) this.teardown = null
    }
    this.teardown = teardown
    return teardown
  }

  [disposeSymbol]() {
    this.teardown?.()
  }
}
