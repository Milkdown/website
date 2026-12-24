import { writeFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

import { blogConfig } from '../src/routes/blog-config'
import { docConfig } from '../src/routes/doc-config'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE_URL = 'https://milkdown.dev'

const docUrls = docConfig.flatMap(({ scope, items }) =>
  items.map((id) => `${SITE_URL}/docs/${scope}/${id}`)
)
const blogUrls = blogConfig.map(({ id }) => `${SITE_URL}/blog/${id}`)

const urls = [SITE_URL, `${SITE_URL}/playground`, `${SITE_URL}/blog`]
  .concat(docUrls, blogUrls)
  .map((url) => `  <url><loc>${url}</loc></url>`)
  .join('\n')

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`

writeFileSync(join(ROOT, 'public', 'sitemap.xml'), sitemap)
console.log(`Generated sitemap.xml with ${urls.split('\n').length} URLs.`)
