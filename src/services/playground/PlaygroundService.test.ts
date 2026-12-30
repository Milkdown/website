import { describe, expect, it, vi } from 'vitest'

import { JotaiStoreProvider } from '@/di'
import { ToastService } from '@/services/toast'
import { decode } from '@/utils/share'

import { PlaygroundService } from './PlaygroundService'

const setup = () => {
  const toast = new ToastService(new JotaiStoreProvider())
  const playground = new PlaygroundService(new JotaiStoreProvider(), toast)
  const crepe = { update: vi.fn(), getMarkdown: vi.fn(() => '# Crepe') }
  const codemirror = { update: vi.fn() }
  return { toast, playground, crepe, codemirror }
}

describe('PlaygroundService', () => {
  it('sets the first text only once', () => {
    const { playground } = setup()
    playground.hydrate('first')
    playground.hydrate('second')
    expect(playground.store.get(playground.markdownAtom)).toBe('first')
  })

  it('sends a Crepe change to CodeMirror', () => {
    const { playground, codemirror } = setup()
    playground.connectCodemirror(codemirror)
    playground.onCrepeChange('# Hi')
    expect(codemirror.update).toHaveBeenCalledWith('# Hi')
  })

  it('does not send a Crepe change while CodeMirror has the focus', () => {
    const { playground, codemirror } = setup()
    playground.connectCodemirror(codemirror)
    playground.setFocus('cm')
    playground.onCrepeChange('# Hi')
    expect(codemirror.update).not.toHaveBeenCalled()
  })

  it('sends a CodeMirror change to Crepe', () => {
    const { playground, crepe } = setup()
    playground.connectCrepe(crepe)
    playground.onCodemirrorChange(() => '# From CM')
    expect(crepe.update).toHaveBeenCalledWith('# From CM')
  })

  it('keeps a later connection when an earlier one disconnects', () => {
    const { playground, codemirror } = setup()
    const disconnectOld = playground.connectCodemirror({ update: vi.fn() })
    playground.connectCodemirror(codemirror)
    disconnectOld()
    playground.onCrepeChange('# Hi')
    expect(codemirror.update).toHaveBeenCalledWith('# Hi')
  })

  it('drops a connection on disconnect', () => {
    const { playground, codemirror } = setup()
    const disconnect = playground.connectCodemirror(codemirror)
    disconnect()
    playground.onCrepeChange('# Hi')
    expect(codemirror.update).not.toHaveBeenCalled()
  })

  it('gives each service its own editor ids', () => {
    const a = setup().playground
    const b = setup().playground
    expect([a.nextEditorId(), a.nextEditorId()]).toEqual([1, 2])
    expect(b.nextEditorId()).toBe(1)
  })

  it('claims the boot replay once for each editor id', () => {
    const { playground } = setup()
    expect(playground.claimBootReplay(1)).toBe(true)
    expect(playground.claimBootReplay(1)).toBe(false)
    expect(playground.claimBootReplay(2)).toBe(true)
    // A new page has a new service, so the same id plays again.
    expect(setup().playground.claimBootReplay(1)).toBe(true)
  })

  it('puts the text in the URL, copies it, and shows a toast', async () => {
    const { playground, crepe, toast } = setup()
    const writeText = vi.fn((_text: string) => Promise.resolve())
    const pushState = vi.fn()
    vi.stubGlobal('location', { href: 'https://milkdown.dev/playground' })
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('window', { history: { pushState } })
    const show = vi.spyOn(toast, 'show')

    playground.connectCrepe(crepe)
    playground.share()
    await Promise.resolve()

    const url = new URL(writeText.mock.calls[0][0])
    expect(decode(url.searchParams.get('text')!)).toBe('# Crepe')
    expect(pushState).toHaveBeenCalledWith({}, '', url.toString())
    expect(show).toHaveBeenCalledWith('Share link copied.', 'success')
  })

  it('does nothing on share without Crepe', () => {
    const { playground } = setup()
    expect(() => playground.share()).not.toThrow()
  })
})
