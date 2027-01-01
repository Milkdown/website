# Using @milkdown/kit

Milkdown provides a set of utilities to help you build your editor.
These utilities are re-exported from the `@milkdown/kit` package.
Thus, you don't need to install the common dependencies manually like `@milkdown/prose`, `@milkdown/core` or `@milkdown/preset-common` in your project.

## What's included

`@milkdown/kit` re-exports the following packages:

| Package                                                      | Import path                               | Scope     |
| ------------------------------------------------------------ | ----------------------------------------- | --------- |
| [@milkdown/core](/docs/api/core)                             | `@milkdown/kit/core`                      | Framework |
| [@milkdown/ctx](/docs/api/ctx)                               | `@milkdown/kit/ctx`                       | Framework |
| [@milkdown/prose](/docs/guide/prosemirror-api)               | `@milkdown/kit/prose`                     | Framework |
| [@milkdown/prose/\*](/docs/guide/prosemirror-api)            | `@milkdown/kit/prose/*`                   | Framework |
| [@milkdown/transformer](/docs/api/transformer)               | `@milkdown/kit/transformer`               | Framework |
| [@milkdown/utils](/docs/api/utils)                           | `@milkdown/kit/utils`                     | Framework |
| [@milkdown/preset-commonmark](/docs/api/preset-commonmark)   | `@milkdown/kit/preset/commonmark`         | Preset    |
| [@milkdown/preset-gfm](/docs/api/preset-gfm)                 | `@milkdown/kit/preset/gfm`                | Preset    |
| [@milkdown/plugin-block](/docs/api/plugin-block)             | `@milkdown/kit/plugin/block`              | Plugin    |
| [@milkdown/plugin-clipboard](/docs/api/plugin-clipboard)     | `@milkdown/kit/plugin/clipboard`          | Plugin    |
| [@milkdown/plugin-collab](/docs/api/plugin-collab)           | `@milkdown/kit/plugin/collab`             | Plugin    |
| [@milkdown/plugin-cursor](/docs/api/plugin-cursor)           | `@milkdown/kit/plugin/cursor`             | Plugin    |
| [@milkdown/plugin-diff](/docs/api/plugin-diff)               | `@milkdown/kit/plugin/diff`               | Plugin    |
| [@milkdown/plugin-emoji](/docs/api/plugin-emoji)             | `@milkdown/kit/plugin/emoji`              | Plugin    |
| [@milkdown/plugin-frontmatter](/docs/api/plugin-frontmatter) | `@milkdown/kit/plugin/frontmatter`        | Plugin    |
| [@milkdown/plugin-history](/docs/api/plugin-history)         | `@milkdown/kit/plugin/history`            | Plugin    |
| [@milkdown/plugin-indent](/docs/api/plugin-indent)           | `@milkdown/kit/plugin/indent`             | Plugin    |
| [@milkdown/plugin-listener](/docs/api/plugin-listener)       | `@milkdown/kit/plugin/listener`           | Plugin    |
| [@milkdown/plugin-mdx](/docs/api/plugin-mdx)                 | `@milkdown/kit/plugin/mdx`                | Plugin    |
| [@milkdown/plugin-slash](/docs/api/plugin-slash)             | `@milkdown/kit/plugin/slash`              | Plugin    |
| [@milkdown/plugin-streaming](/docs/api/plugin-streaming)     | `@milkdown/kit/plugin/streaming`          | Plugin    |
| [@milkdown/plugin-tooltip](/docs/api/plugin-tooltip)         | `@milkdown/kit/plugin/tooltip`            | Plugin    |
| [@milkdown/plugin-trailing](/docs/api/plugin-trailing)       | `@milkdown/kit/plugin/trailing`           | Plugin    |
| [@milkdown/plugin-upload](/docs/api/plugin-upload)           | `@milkdown/kit/plugin/upload`             | Plugin    |
| @milkdown/component                                          | `@milkdown/kit/component`                 | Component |
| @milkdown/component/code-block                               | `@milkdown/kit/component/code-block`      | Component |
| @milkdown/component/image-block                              | `@milkdown/kit/component/image-block`     | Component |
| @milkdown/component/image-inline                             | `@milkdown/kit/component/image-inline`    | Component |
| @milkdown/component/link-tooltip                             | `@milkdown/kit/component/link-tooltip`    | Component |
| @milkdown/component/list-item-block                          | `@milkdown/kit/component/list-item-block` | Component |
| @milkdown/component/table-block                              | `@milkdown/kit/component/table-block`     | Component |

## Taking Parts of a Preset

A preset is a list of plugins, and each part of it is exported on its own: `schema`, `remarkPlugins`, `prosePlugins`, `plugins`, `inputRules`, `markInputRules`, `commands` and `keymap` (and `pasteRules` in GFM).
Use them to take only what you need. For example, a server that only reads and writes markdown needs no input rule, no command and no keymap:

```typescript
import { Editor } from '@milkdown/kit/core'
import { remarkPlugins, schema } from '@milkdown/kit/preset/commonmark'

Editor.make().enableView(false).use(schema).use(remarkPlugins).create()
```

## Leaving a Node Out

Every plugin of a node or mark has the same group, so `withoutGroups` takes a node out of a preset together with its input rules, commands and keymap.
Add `remarkUnsupportedPlugin` to keep the markdown of the removed nodes as text instead of dropping it:

```typescript
import { Editor } from '@milkdown/kit/core'
import {
  commonmark,
  remarkUnsupportedPlugin,
} from '@milkdown/kit/preset/commonmark'
import { withoutGroups } from '@milkdown/kit/utils'

Editor.make()
  .use(withoutGroups(commonmark, 'Image', 'Hr'))
  .use(remarkUnsupportedPlugin)
  .create()
```

In the commonmark preset, these groups can be left out: `Heading`, `Hardbreak`, `Blockquote`, `CodeBlock`, `Hr`, `Image`, `Html`, `Emphasis`, `Strong`, `InlineCode` and `Link`.
In the GFM preset: `Table`, `Footnote` and `Strikethrough`.

## Task Checkboxes

The GFM list item only renders `data-item-type="task"` and `data-checked`, and leaves the checkbox to you.
If you don't use the list item block component, add `taskCheckboxPlugin` to get a native, accessible checkbox for each task:

```typescript
import { gfm, taskCheckboxPlugin } from '@milkdown/kit/preset/gfm'

Editor.make().use(commonmark).use(gfm).use(taskCheckboxPlugin).create()
```

Use `toggleTaskListCommand` to turn a list into a task list, and `toggleTaskCheckedCommand` to check or uncheck a task.
