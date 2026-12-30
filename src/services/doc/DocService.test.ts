import { describe, expect, it, vi } from 'vitest'

import { JotaiStoreProvider } from '@/di'

import { DocService } from './DocService'

const stubWindow = (hash: string) => {
  const target = new EventTarget()
  const win = Object.assign(target, { location: { hash } })
  vi.stubGlobal('window', win)
  return win
}

describe('DocService', () => {
  it('keeps the outline', () => {
    const doc = new DocService(new JotaiStoreProvider())
    const items = [{ text: 'Intro', level: 1, id: 'intro' }]
    doc.setOutline(items)
    expect(doc.store.get(doc.outlineAtom)).toBe(items)
  })

  it('reads the hash on connect and on each hashchange', () => {
    const win = stubWindow('#quick-start')
    const doc = new DocService(new JotaiStoreProvider())

    doc.connectHash()
    expect(doc.store.get(doc.activeIdAtom)).toBe('quick-start')

    win.location.hash = '#core-concepts'
    win.dispatchEvent(new Event('hashchange'))
    expect(doc.store.get(doc.activeIdAtom)).toBe('core-concepts')
  })

  it('reads an empty hash as no heading', () => {
    stubWindow('')
    const doc = new DocService(new JotaiStoreProvider())
    doc.store.set(doc.activeIdAtom, 'old')
    doc.connectHash()
    expect(doc.store.get(doc.activeIdAtom)).toBe('')
  })

  it('stops listening after the teardown', () => {
    const win = stubWindow('#a')
    const doc = new DocService(new JotaiStoreProvider())
    const teardown = doc.connectHash()
    teardown()
    win.location.hash = '#b'
    win.dispatchEvent(new Event('hashchange'))
    expect(doc.store.get(doc.activeIdAtom)).toBe('a')
  })

  it('removes the last listener when it connects again', () => {
    const win = stubWindow('#a')
    const remove = vi.spyOn(win, 'removeEventListener')
    const doc = new DocService(new JotaiStoreProvider())
    doc.connectHash()
    doc.connectHash()
    expect(remove).toHaveBeenCalledTimes(1)
  })
})
