import { useEffect } from 'react'

import { useService } from '@/di'
import { ToastService } from '@/services/toast'

export default function PwaUpdater() {
  const toast = useService(ToastService)
  useEffect(() => {
    // vite-plugin-pwa writes `sw.js` only in the production build.
    if (import.meta.env.DEV) return
    if (!('serviceWorker' in navigator)) return

    let active = true
    import('workbox-window').then(({ Workbox }) => {
      if (!active) return

      const wb = new Workbox('/sw.js')
      const promptNewVersionAvailable = () => {
        toast.show('New version available, reload to update', 'info', () => {
          wb.addEventListener('controlling', () => {
            window.location.reload()
          })

          // Send a message to the waiting service worker, instructing it to activate.
          wb.messageSkipWaiting()
        })
      }

      wb.addEventListener('waiting', promptNewVersionAvailable)

      wb.register()
    })

    return () => {
      active = false
    }
  }, [toast])

  return <></>
}
