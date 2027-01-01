# Using Plugins

All features in milkdown are provided by plugin.
Such as syntax, components, etc.
Now we can try more plugins:

```typescript
import { Editor } from '@milkdown/kit/core'
import { history } from '@milkdown/kit/plugin/history'
import { listener } from '@milkdown/kit/plugin/listener'
import { commonmark } from '@milkdown/kit/preset/commonmark'

Editor.make().use(commonmark).use(history).use(listener).create()
```

---

## Toggling Plugins

You can also toggle plugins programmatically:

```typescript
import { Editor } from '@milkdown/kit/core'
import { someMilkdownPlugin } from 'some-milkdown-plugin'

const editor = await Editor.config(configForPlugin)
  .use(someMilkdownPlugin)
  .create()

// remove plugin
await editor.remove(someMilkdownPlugin)

// remove config
editor.removeConfig(configForPlugin)

// add another plugin
editor.use(anotherMilkdownPlugin)

// Recreate the editor to apply changes.
await editor.create()
```

---

## Official Plugins

Milkdown provides the following official plugins:

### Plugins provided by `@milkdown/kit`:

> 🙋‍♀️Why not all plugins are available in `@milkdown/kit`?
>
> `@milkdown/kit` is a collection of plugins that are commonly used in the editor.
> If you want to use a plugin that is not in `@milkdown/kit`, you can install it separately.
> The plugins in `@milkdown/kit` are also stable and well-tested.

| Package Name                                                     | Description                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| [@milkdown/kit/preset/commonmark](/docs/api/preset-commonmark)   | Add [commonmark](https://commonmark.org/) syntax support.           |
| [@milkdown/kit/preset/gfm](/docs/api/preset-gfm)                 | Add [gfm](https://github.github.com/gfm/) syntax support.           |
| [@milkdown/kit/plugin/history](/docs/api/plugin-history)         | Add undo & redo support.                                            |
| [@milkdown/kit/plugin/clipboard](/docs/api/plugin-clipboard)     | Add markdown copy & paste support.                                  |
| [@milkdown/kit/plugin/cursor](/docs/api/plugin-cursor)           | Add drop & gap cursor.                                              |
| [@milkdown/kit/plugin/listener](/docs/api/plugin-listener)       | Add listener support.                                               |
| [@milkdown/kit/plugin/indent](/docs/api/plugin-indent)           | Add tab indent support.                                             |
| [@milkdown/kit/plugin/upload](/docs/api/plugin-upload)           | Add drop and upload support.                                        |
| [@milkdown/kit/plugin/block](/docs/api/plugin-block)             | Add a drag handle for every block node.                             |
| [@milkdown/kit/plugin/tooltip](/docs/api/plugin-tooltip)         | Add universal tooltip support.                                      |
| [@milkdown/kit/plugin/slash](/docs/api/plugin-slash)             | Add universal slash commands support.                               |
| [@milkdown/kit/plugin/streaming](/docs/api/plugin-streaming)     | Stream markdown content into the editor, token by token.            |
| [@milkdown/kit/plugin/diff](/docs/api/plugin-diff)               | Review changes between documents with accept/reject.                |
| [@milkdown/kit/plugin/agent](/docs/api/plugin-agent)             | Give an AI agent tools that read and change the document.           |
| [@milkdown/kit/plugin/mdx](/docs/api/plugin-mdx)                 | Read and write MDX: JSX elements, imports and expressions.          |
| [@milkdown/kit/plugin/frontmatter](/docs/api/plugin-frontmatter) | Keep the YAML or TOML frontmatter at the start of a document.       |
| [@milkdown/kit/plugin/collab](/docs/api/plugin-collab)           | Add collaborative editing, powered by [yjs](https://docs.yjs.dev/). |
| [@milkdown/kit/plugin/emoji](/docs/api/plugin-emoji)             | Replace shortcodes such as `:+1:` with emoji characters.            |

### Other Plugins:

- [@milkdown/plugin-highlight](/docs/api/plugin-highlight)

  Highlight the code in code blocks. See [Code Highlighting](/docs/guide/code-highlighting) for the parsers. It replaces `@milkdown/plugin-prism`, which version 8 removed.

## Community plugins

Check out [awesome-milkdown](https://github.com/Milkdown/awesome-milkdown) to find community plugins. You can also submit a PR to list your plugins there.
