import { Container } from '@enorim/di'

import { JotaiStoreProvider } from '@/di'

import { AgentDemoScope, AgentDemoService } from './agent-demo'
import { DocScope, DocService } from './doc'
import { DocSearchConfig } from './doc-search'
import { HeaderService } from './header'
import { PlaygroundScope, PlaygroundService } from './playground'
import { PwaService } from './pwa'
import { ThemeService } from './theme'
import { ToastService } from './toast'

// Vite puts these values into the client bundle at build time. See `envPrefix` in `vite.config.ts`.
// The API key is the public search-only key of DocSearch.
const docSearch: DocSearchConfig = {
  appId: import.meta.env.DOCSEARCH_APP_ID || '',
  apiKey: import.meta.env.DOCSEARCH_API_KEY || '',
  indexName: import.meta.env.DOCSEARCH_INDEX_NAME || '',
}

/// The services of all scopes. All registrations are done here, once.
/// The container holds only definitions. Each `useSetupDIProvider` call makes
/// its own instances, so prerendered pages do not share state.
export const rootContainer = new Container()

rootContainer
  .add(JotaiStoreProvider)
  .addImpl(DocSearchConfig, docSearch)
  .add(ThemeService, [JotaiStoreProvider])
  .add(ToastService, [JotaiStoreProvider])
  .add(HeaderService, [JotaiStoreProvider])
  .add(PwaService, [ToastService])
  // The Playground page has its own store, so its state goes away with it.
  .scope(PlaygroundScope)
  .add(JotaiStoreProvider)
  .add(PlaygroundService, [JotaiStoreProvider, ToastService])
  // Each agent demo has its own store, so its chat goes away with it.
  .scope(AgentDemoScope)
  .add(JotaiStoreProvider)
  .add(AgentDemoService, [JotaiStoreProvider])
  // Each doc or blog page has its own store.
  .scope(DocScope)
  .add(JotaiStoreProvider)
  .add(DocService, [JotaiStoreProvider])
