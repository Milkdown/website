import type { Config } from '@react-router/dev/config'

import { blogConfig } from './src/routes/blog-config'
import { docConfig } from './src/routes/doc-config'

export default {
  appDirectory: 'src/app',
  // There is no runtime server. Cloudflare Workers serves `build/client` as static assets.
  ssr: false,
  prerender: {
    paths: [
      '/',
      '/playground',
      '/blog',
      ...blogConfig.map(({ id }) => `/blog/${id}`),
      ...docConfig.flatMap(({ scope, items }) =>
        items.map((id) => `/docs/${scope}/${id}`)
      ),
    ],
    concurrency: 8,
  },
} satisfies Config
