import '@/di/polyfill'
import { Container } from '@enorim/di'

import { JotaiStoreProvider } from '@/di'

import { DocSearchConfig } from './doc-search'
import { ThemeService } from './theme'
import { ToastService } from './toast'

// Vite puts these values into the client bundle at build time. See `envPrefix` in `vite.config.ts`.
// The API key is the public search-only key of DocSearch.
const docSearch: DocSearchConfig = {
  appId: import.meta.env.DOCSEARCH_APP_ID || '',
  apiKey: import.meta.env.DOCSEARCH_API_KEY || '',
  indexName: import.meta.env.DOCSEARCH_INDEX_NAME || '',
}

/// The services of the root scope. All registrations are done here, once.
/// The container holds only definitions. Each `useSetupDIProvider` call makes
/// its own instances, so prerendered pages do not share state.
export const rootContainer = new Container()

rootContainer
  .add(JotaiStoreProvider)
  .addImpl(DocSearchConfig, docSearch)
  .add(ThemeService, [JotaiStoreProvider])
  .add(ToastService, [JotaiStoreProvider])
