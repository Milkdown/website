import type { MetaDescriptor } from 'react-router'

const SITE_URL = 'https://milkdown.dev'
const DEFAULT_DESCRIPTION =
  'The plugin driven Markdown editor framework where humans and AI write together.'
const BANNER = `${SITE_URL}/banner.svg`

type SeoOptions = {
  // The page title without the ` | Milkdown` suffix. Use `undefined` for the home page.
  title?: string
  // The description for link previews. The `description` meta tag always uses the site description.
  ogDescription?: string
  pathname?: string
}

// React Router does not merge `meta` from parent routes, so each route returns the full set.
export function seo({
  title,
  ogDescription = DEFAULT_DESCRIPTION,
  pathname = '/',
}: SeoOptions = {}): MetaDescriptor[] {
  const ogTitle = title ?? 'Milkdown'
  // The prerender requests paths with a trailing slash, such as `/blog/`.
  const url = SITE_URL + (pathname.replace(/\/+$/, '') || '/')
  return [
    { title: title ? `${title} | Milkdown` : 'Milkdown' },
    { name: 'description', content: DEFAULT_DESCRIPTION },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:creator', content: '@mirone_saul' },
    { property: 'twitter:title', content: ogTitle },
    { property: 'twitter:image', content: BANNER },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: url },
    { property: 'og:title', content: ogTitle },
    { property: 'og:description', content: ogDescription },
    { property: 'og:image', content: BANNER },
  ]
}
