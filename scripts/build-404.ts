import { renameSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const CLIENT_DIR = fileURLToPath(new URL('../build/client', import.meta.url))

// Cloudflare Workers serves `404.html` with the 404 status for paths that have no asset.
// The SPA fallback of React Router renders only the root route. Then the browser renders
// the catch-all route for the current path. Thus there is no hydration mismatch.
renameSync(
  join(CLIENT_DIR, '__spa-fallback.html'),
  join(CLIENT_DIR, '404.html')
)
console.log('Generated 404.html.')
