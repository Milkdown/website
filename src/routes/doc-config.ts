export type DocConfigItem = {
  scope: string
  // The GitHub repository that contains the source files.
  // The default value is `website`.
  repo?: string
  // The directory in `docs` that contains the source files.
  // The default value is the scope.
  dir?: string
  items: string[]
}
export type APIConfigItem = {
  label: string
  items: string[]
}

export const scopeTitleMap: Record<string, string> = {
  guide: 'Guide',
  recipes: 'Recipes',
  plugin: 'Plugin',
  api: 'API',
}
Object.freeze(scopeTitleMap)

export const guideConfig: DocConfigItem = {
  scope: 'guide',
  items: [
    'why-milkdown',
    'getting-started',
    'architecture-overview',
    'using-crepe',
    'ai-feature',
    'styling',
    'code-highlighting',
    'interacting-with-editor',
    'commands',
    'keyboard-shortcuts',
    'macros',
    'using-milkdown-kit',
    'collaborative-editing',
    'prosemirror-api',
    'migrate-to-v8',
    'faq',
  ],
}
export const recipesConfig: DocConfigItem = {
  scope: 'recipes',
  items: [
    'react',
    'vue',
    'svelte',
    'solidjs',
    'nextjs',
    'nuxtjs',
    'angular',
    'vue2',
  ],
}
export const pluginConfig: DocConfigItem = {
  scope: 'plugin',
  items: [
    'using-plugins',
    'plugins-101',
    'composable-plugins',
    'example-iframe-plugin',
    'example-marker-plugin',
    'example-tooltip-plugin',
    'example-slash-plugin',
    'example-block-plugin',
    'using-components',
  ],
}
export const apiConfigByCategory: APIConfigItem[] = [
  {
    label: 'Component',
    items: [
      'component-code-block',
      'component-image-block',
      'component-image-inline',
      'component-link-tooltip',
      'component-list-item-block',
      'component-table-block',
    ],
  },
  {
    label: 'Preset',
    items: ['preset-commonmark', 'preset-gfm'],
  },
  {
    label: 'Plugin',
    items: [
      'plugin-listener',
      'plugin-history',
      'plugin-emoji',
      'plugin-highlight',
      'plugin-cursor',
      'plugin-tooltip',
      'plugin-slash',
      'plugin-block',
      'plugin-indent',
      'plugin-trailing',
      'plugin-upload',
      'plugin-clipboard',
      'plugin-collab',
      'plugin-streaming',
      'plugin-diff',
      'plugin-agent',
      'plugin-mdx',
      'plugin-frontmatter',
    ],
  },
  {
    label: 'Editor',
    items: ['crepe'],
  },
  {
    label: 'Framework',
    items: ['core', 'ctx', 'utils', 'transformer'],
  },
]
export const apiConfig: DocConfigItem = {
  scope: 'api',
  repo: 'milkdown',
  items: apiConfigByCategory.flatMap((x) => x.items),
}

export const docConfig: DocConfigItem[] = [
  guideConfig,
  recipesConfig,
  pluginConfig,
  apiConfig,
]

Object.freeze(apiConfigByCategory)
Object.freeze(guideConfig)
Object.freeze(recipesConfig)
Object.freeze(pluginConfig)
Object.freeze(apiConfig)
Object.freeze(docConfig)
