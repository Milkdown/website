// The service worker loads this script with `importScripts`. See `vite.config.ts`.
//
// When a new service worker activates, the precache removes the scripts of
// the previous build. The `pages` cache can still have HTML from that build,
// and that HTML refers to the removed scripts. Offline, such a page shows but
// cannot hydrate. Thus remove the `pages` cache, so that each cached page
// agrees with the active build.
//
// Also remove the runtime caches of the old next-pwa service worker.
const KEEP = new Set([
  'assets',
  'google-fonts-stylesheets',
  'google-fonts-webfonts',
])

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => !name.startsWith('workbox-precache') && !KEEP.has(name)
            )
            .map((name) => caches.delete(name))
        )
      )
  )
})
