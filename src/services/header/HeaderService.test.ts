import { describe, expect, it } from 'vitest'

import { JotaiStoreProvider } from '@/di'

import { HeaderService } from './HeaderService'

const setup = () => new HeaderService(new JotaiStoreProvider())

describe('HeaderService', () => {
  it('shows the header on the first scroll of the home page', () => {
    const header = setup()
    header.setDisplay(false)
    header.onHomeScroll(0)
    expect(header.store.get(header.displayAtom)).toBe(true)
  })

  it('hides the header again at the top of the page', () => {
    const header = setup()
    header.setDisplay(true)
    header.onHomeScroll(120)
    expect(header.store.get(header.displayAtom)).toBe(true)
    header.onHomeScroll(0)
    expect(header.store.get(header.displayAtom)).toBe(false)
  })

  it('keeps the sidebar state', () => {
    const header = setup()
    expect(header.isSidebarOpen()).toBe(false)
    header.setSidebarOpen(true)
    header.setSidebarScope('guide')
    expect(header.isSidebarOpen()).toBe(true)
    expect(header.store.get(header.sidebarScopeAtom)).toBe('guide')
  })
})
