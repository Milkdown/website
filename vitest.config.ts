import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// The tests run the services without React Router, so this config does not
// load the plugins of `vite.config.ts`.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    server: {
      deps: {
        // `@enorim/di` 0.0.3 has relative imports without file extensions in
        // its ESM output, which Node cannot load. See `vite.config.ts`.
        inline: ['@enorim/di'],
      },
    },
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
  },
})
