import { describe, expect, it, vi } from 'vitest'

import { JotaiStoreProvider } from '@/di'

import { ThemeService } from './ThemeService'

const stubDocument = () => {
  const root = {
    setAttribute: vi.fn(),
    classList: { toggle: vi.fn() },
  }
  vi.stubGlobal('document', { documentElement: root })
  return root
}

describe('ThemeService', () => {
  it('starts in light mode on the server', () => {
    const theme = new ThemeService(new JotaiStoreProvider())
    expect(theme.store.get(theme.darkModeAtom)).toBe(false)
  })

  it('keeps the choice of the user in the storage', () => {
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { setItem })
    const theme = new ThemeService(new JotaiStoreProvider())
    theme.toggleDarkMode()
    expect(theme.store.get(theme.darkModeAtom)).toBe(true)
    expect(setItem).toHaveBeenCalledWith('darkMode', 'true')
  })

  it('keeps the theme in memory when the storage throws', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('blocked')
      },
    })
    const theme = new ThemeService(new JotaiStoreProvider())
    expect(() => theme.setDarkMode(true)).not.toThrow()
    expect(theme.store.get(theme.darkModeAtom)).toBe(true)
  })

  it('applies the theme to the document until the teardown', () => {
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    const root = stubDocument()
    const theme = new ThemeService(new JotaiStoreProvider())

    const teardown = theme.connect()
    expect(root.setAttribute).toHaveBeenLastCalledWith('data-theme', 'light')
    expect(root.classList.toggle).toHaveBeenLastCalledWith('dark', false)

    theme.setDarkMode(true)
    expect(root.setAttribute).toHaveBeenLastCalledWith('data-theme', 'dark')
    expect(root.classList.toggle).toHaveBeenLastCalledWith('dark', true)

    teardown()
    theme.setDarkMode(false)
    expect(root.setAttribute).toHaveBeenLastCalledWith('data-theme', 'dark')
  })
})
