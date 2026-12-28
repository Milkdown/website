import '@docsearch/css/dist/style.css'
import '@milkdown/crepe/theme/common/style.css'
import type { ReactNode } from 'react'

import clsx from 'clsx'
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from 'react-router'

import Footer from '@/components/footer'
import { Header } from '@/components/header'
import PwaUpdater from '@/components/pwa-updater'
import { usePathname } from '@/hooks'
import { DocSearchProvider, LayoutProvider } from '@/providers'
import '@/styles/crepe.css'
import '@/styles/docsearch.css'
import '@/styles/globals.css'
import '@/styles/liquid.css'
import '@/styles/playground.css'
import '@/styles/prosemirror.css'
import '@/styles/toast.css'
import { DocSearch } from '@/utils/types'

import type { Route } from './+types/root'

const googleFonts = [
  // Crepe Nord Theme Fonts
  'family=Inter:wght@100..900&display=swap',
  'family=Rubik:ital,wght@0,300..900;1,300..900&display=swap',
  'family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap',
  // Material Symbols, we cannot optional load icon set
  'family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@48,400,0,0',
  // Nunito font
  'family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap',
]

export const links: Route.LinksFunction = () => [
  // prism theme
  {
    rel: 'stylesheet',
    href: 'https://unpkg.com/prism-themes/themes/prism-nord.css',
  },
  ...googleFonts.map((query) => ({
    rel: 'stylesheet',
    href: `https://fonts.googleapis.com/css2?${query}`,
  })),
  // favicons for pwa
  { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  { rel: 'manifest', href: '/site.webmanifest' },
]

// Vite puts these values into the client bundle at build time. See `envPrefix` in `vite.config.ts`.
// The API key is the public search-only key of DocSearch.
const docSearch: DocSearch = {
  appId: import.meta.env.DOCSEARCH_APP_ID || '',
  apiKey: import.meta.env.DOCSEARCH_API_KEY || '',
  indexName: import.meta.env.DOCSEARCH_INDEX_NAME || '',
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width, shrink-to-fit=no, user-scalable=no, viewport-fit=cover"
        />
        <meta name="theme-color" content="#5E81AC" />
        <Meta />
        <Links />
      </head>
      <body>
        <div id="app">{children}</div>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  const pathname = usePathname()
  return (
    <DocSearchProvider docSearch={docSearch}>
      <LayoutProvider>
        <Header />
        <main
          className={clsx(
            'grow',
            pathname !== '/' ? 'mt-[72px]' : 'dark:bg-nord0 bg-white'
          )}
        >
          <Outlet />
        </main>
        <Footer />
        <PwaUpdater />
      </LayoutProvider>
    </DocSearchProvider>
  )
}

// Only the SPA fallback (`404.html`) uses this. All other pages are prerendered.
export function HydrateFallback() {
  return null
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong'
  return (
    <div className="mx-8 pt-24 pb-10 text-center">
      <h1 className="text-4xl">{message}</h1>
    </div>
  )
}
