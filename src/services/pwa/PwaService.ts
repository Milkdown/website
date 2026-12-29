import type { ToastService } from '@/services/toast'

import { disposeSymbol } from '@/di/polyfill'

/// Registers the service worker, and asks the user to reload when a new
/// version waits.
export class PwaService {
  private teardown: (() => void) | null = null

  constructor(private readonly toast: ToastService) {}

  /// Client only. Call it from an effect, and call the result in the
  /// cleanup. The cleanup stops a registration that did not start yet. A
  /// started registration stays, because the service worker belongs to the
  /// page and not to the effect.
  connect(): () => void {
    this.teardown?.()

    let active = true
    const teardown = () => {
      active = false
      if (this.teardown === teardown) this.teardown = null
    }
    this.teardown = teardown

    // vite-plugin-pwa writes `sw.js` only in the production build.
    if (import.meta.env.DEV) return teardown
    if (!('serviceWorker' in navigator)) return teardown

    import('workbox-window').then(({ Workbox }) => {
      if (!active) return

      const wb = new Workbox('/sw.js')
      wb.addEventListener('waiting', () => {
        this.toast.show(
          'New version available, reload to update',
          'info',
          () => {
            wb.addEventListener('controlling', () => {
              window.location.reload()
            })
            // Tell the waiting service worker to activate.
            wb.messageSkipWaiting()
          }
        )
      })
      wb.register()
    })

    return teardown
  }

  [disposeSymbol]() {
    this.teardown?.()
  }
}
