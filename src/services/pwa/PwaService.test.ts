import { beforeEach, describe, expect, it, vi } from 'vitest'

import { JotaiStoreProvider } from '@/di'
import { ToastService } from '@/services/toast'

import { PwaService } from './PwaService'

const workbox = vi.hoisted(() => ({
  instances: [] as {
    listeners: Map<string, (() => void)[]>
    emit: (name: string) => void
    register: ReturnType<typeof vi.fn>
    messageSkipWaiting: ReturnType<typeof vi.fn>
  }[],
}))

vi.mock('workbox-window', () => ({
  Workbox: class {
    // Keeps every listener, as an event target does, so a second listener
    // for the same event shows in the test.
    listeners = new Map<string, (() => void)[]>()
    register = vi.fn()
    messageSkipWaiting = vi.fn()
    constructor() {
      workbox.instances.push(this)
    }
    addEventListener(name: string, listener: () => void) {
      this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener])
    }
    emit(name: string) {
      for (const listener of this.listeners.get(name) ?? []) listener()
    }
  },
}))

// Waits until the dynamic import of `workbox-window` settles.
const flush = () => new Promise((resolve) => setTimeout(resolve))

const setup = () => {
  const toast = new ToastService(new JotaiStoreProvider())
  return { toast, pwa: new PwaService(toast) }
}

describe('PwaService', () => {
  beforeEach(() => {
    workbox.instances.length = 0
    vi.stubEnv('DEV', false)
    vi.stubGlobal('navigator', { serviceWorker: {} })
  })

  it('does not register in development', async () => {
    vi.stubEnv('DEV', true)
    setup().pwa.connect()
    await flush()
    expect(workbox.instances).toHaveLength(0)
  })

  it('does not register without service worker support', async () => {
    vi.stubGlobal('navigator', {})
    setup().pwa.connect()
    await flush()
    expect(workbox.instances).toHaveLength(0)
  })

  it('registers the service worker', async () => {
    setup().pwa.connect()
    await flush()
    expect(workbox.instances).toHaveLength(1)
    expect(workbox.instances[0].register).toHaveBeenCalled()
  })

  it('does not register when the teardown comes first', async () => {
    const teardown = setup().pwa.connect()
    teardown()
    await flush()
    expect(workbox.instances).toHaveLength(0)
  })

  it('asks the user to reload when a new version waits, then activates it', async () => {
    const reload = vi.fn()
    vi.stubGlobal('window', { location: { reload } })
    const { toast, pwa } = setup()
    pwa.connect()
    await flush()
    const wb = workbox.instances[0]

    wb.emit('waiting')
    const state = toast.store.get(toast.toastAtom)
    expect(state.open).toBe(true)
    expect(state.desc).toBe('New version available, reload to update')

    expect(reload).not.toHaveBeenCalled()

    state.onConfirm!()
    expect(wb.messageSkipWaiting).toHaveBeenCalled()
    // The page reloads only when the new worker takes control.
    expect(reload).not.toHaveBeenCalled()
    wb.emit('controlling')
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
