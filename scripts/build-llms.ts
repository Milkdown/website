import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

import { blogConfig } from '../src/routes/blog-config'
import {
  apiConfigByCategory,
  guideConfig,
  pluginConfig,
  recipesConfig,
  type DocConfigItem,
} from '../src/routes/doc-config'
import { toTitle } from '../src/utils/title'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DOCS_DIR = join(ROOT, 'docs')
const PUBLIC_DIR = join(ROOT, 'public')
const SITE_URL = 'https://milkdown.dev'

type Page = {
  title: string
  description: string
  // Path of the markdown copy, served from `public/`.
  mdPath: string
  content: string
}

type Section = {
  title: string
  pages: Page[]
  // Whether the section is included in `llms-full.txt`.
  full: boolean
}

const missing: string[] = []

const write = (path: string, content: string) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

const readTitle = (content: string, fallback: string) =>
  content.match(/^#\s+(.+)$/m)?.[1].trim() ?? fallback

// The first paragraph between the H1 and the next heading, in one line.
const readDescription = (content: string) => {
  const intro =
    content.match(/^#\s+.+$\n([\s\S]*?)(?=^#{1,6}\s|(?![\s\S]))/m)?.[1] ?? ''
  const blocks = intro.split(/\n\s*\n/).map((block) => block.trim())
  const paragraph = blocks.find(
    (block) => block && !/^(#|```|!\[|<|>|\||-|\*|\d+\.)/.test(block)
  )
  if (!paragraph) return ''
  const text = paragraph
    .replace(/\s+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  return text.length > 200 ? `${text.slice(0, 197).trimEnd()}...` : text
}

const loadPage = (
  sourcePath: string,
  mdPath: string,
  id: string,
  description?: string
): Page | null => {
  if (!existsSync(sourcePath)) {
    missing.push(sourcePath.slice(ROOT.length + 1))
    return null
  }
  const content = readFileSync(sourcePath, 'utf-8')
  return {
    title: readTitle(content, toTitle(id)),
    description: description ?? readDescription(content),
    mdPath,
    content,
  }
}

const loadDocs = ({ scope, dir, items }: DocConfigItem) =>
  items
    .map((id) =>
      loadPage(
        join(DOCS_DIR, dir ?? scope, `${id}.md`),
        `/docs/${scope}/${id}.md`,
        id
      )
    )
    .filter((page): page is Page => page !== null)

const loadApi = (items: string[]) =>
  items
    .map((id) =>
      loadPage(join(DOCS_DIR, 'api', `${id}.md`), `/docs/api/${id}.md`, id)
    )
    .filter((page): page is Page => page !== null)
    .map((page) => ({
      ...page,
      description: page.description || `API reference for ${page.title}.`,
    }))

const loadBlogs = () =>
  blogConfig
    .map(({ id, desc }) =>
      loadPage(join(DOCS_DIR, 'blogs', `${id}.md`), `/blog/${id}.md`, id, desc)
    )
    .filter((page): page is Page => page !== null)

const INTRO = `# Milkdown

> Milkdown is a plugin-driven WYSIWYG markdown editor framework, built on top of ProseMirror and Remark. People edit rich text, and models read and write the same Markdown: AI output streams into the document, and AI agents change it with tools while the user reviews each change. Use \`@milkdown/crepe\` for a ready-to-use editor, or \`@milkdown/kit\` to build a headless editor from plugins.

- Website: ${SITE_URL}
- Repository: https://github.com/Milkdown/milkdown
- Each link below points to the raw markdown of the page. Drop the \`.md\` suffix to get the HTML page.
- [Full documentation in one file](${SITE_URL}/llms-full.txt): the guide, recipes and plugin docs, without the API reference and blogs.
`

function buildIndex(sections: Section[]) {
  const body = sections
    .filter(({ pages }) => pages.length > 0)
    .map(({ title: sectionTitle, pages }) => {
      const list = pages
        .map(({ title, description, mdPath }) => {
          const desc = description ? `: ${description}` : ''
          return `- [${title}](${SITE_URL}${mdPath})${desc}`
        })
        .join('\n')
      return `## ${sectionTitle}\n\n${list}`
    })
    .join('\n\n')
  return `${INTRO}\n${body}\n`
}

function buildFull(sections: Section[]) {
  const body = sections
    .filter(({ full }) => full)
    .flatMap(({ pages }) => pages)
    .map(
      ({ content, mdPath }) =>
        `<!-- Source: ${SITE_URL}${mdPath.replace(/\.md$/, '')} -->\n\n${content.trim()}`
    )
    .join('\n\n---\n\n')
  return `${INTRO}\n---\n\n${body}\n`
}

function main() {
  const sections: Section[] = [
    { title: 'Guide', pages: loadDocs(guideConfig), full: true },
    { title: 'Recipes', pages: loadDocs(recipesConfig), full: true },
    { title: 'Plugin', pages: loadDocs(pluginConfig), full: true },
    ...apiConfigByCategory.map(({ label, items }) => ({
      title: `API: ${label}`,
      pages: loadApi(items),
      full: false,
    })),
    { title: 'Optional', pages: loadBlogs(), full: false },
  ]

  for (const { pages } of sections) {
    for (const { mdPath, content } of pages) {
      write(join(PUBLIC_DIR, mdPath), content)
    }
  }
  write(join(PUBLIC_DIR, 'llms.txt'), buildIndex(sections))
  write(join(PUBLIC_DIR, 'llms-full.txt'), buildFull(sections))

  if (missing.length > 0) {
    console.warn(
      `Skipped ${missing.length} missing docs (run \`pnpm build:doc\` to generate the API docs):\n${missing.map((path) => `  - ${path}`).join('\n')}`
    )
  }
  const count = sections.reduce((sum, { pages }) => sum + pages.length, 0)
  console.log(`Generated llms.txt, llms-full.txt and ${count} markdown pages.`)
}

main()
