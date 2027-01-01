# Migrate to Version 8

This guide tells you how to move an editor from Milkdown 7 to Milkdown 8.

Most of the changes are in the parts that plugins use. If you use Crepe with its default features and store markdown, it is usually sufficient to update the packages.

## Before You Upgrade

---

Do these steps with version 7:

1. Update to the latest version 7.
2. **Look for `emoji` nodes in your stored data.** This is necessary only if you use `@milkdown/plugin-emoji` and store ProseMirror JSON or Yjs documents. Version 8 cannot read these nodes. Convert the documents first. See [Emoji](#emoji).
3. If you store only markdown, no conversion is necessary.

## Update the Packages

---

Update all `@milkdown/*` packages to the same version:

```bash
npm install @milkdown/kit@8 @milkdown/crepe@8
```

- **`@milkdown/plugin-prism` is removed.** Use `@milkdown/plugin-highlight` with the refractor parser. See [the migration steps](/docs/api/plugin-highlight).
- **`@milkdown/crepe` has no CommonJS output.** Replace `require('@milkdown/crepe')` with `import`, or with `import()` in a CommonJS file.
- **The Yjs packages are peer dependencies.** If you use the collab plugin, install `yjs`, `y-prosemirror` and `y-protocols` in your app. You can now import the plugin from `@milkdown/kit/plugin/collab`.

## Crepe and AI

---

`diffReviewOnEnd` is removed from the AI feature and from the streaming plugin. Use `mode`:

| Version 7                | Version 8        |
| ------------------------ | ---------------- |
| `diffReviewOnEnd: true`  | `mode: 'review'` |
| `diffReviewOnEnd: false` | `mode: 'direct'` |

The default of the AI feature is `'review'`, and the default of the streaming plugin is `'direct'`. In the review mode, the output does not change the document until the user accepts it.

If you use the streaming plugin directly:

- `endStreamingCmd` has no `diffReview` option. Set the `mode` when you start the stream.
- `startStreamingCmd` returns `false` while a diff review is active.
- `StreamingState` has `baseDoc` in place of `originalDoc`.

If you use the agent plugin, delete `history: proseHistoryAdapter` from `agentConfig`. Each write of an agent is now one undo step with no configuration.

## Document Data

---

Some attributes came from the content or from the position of a node. Version 8 shows them with decorations and does not store them in the document. Stored JSON and Yjs documents that have these attributes still load.

| Removed attribute                  | Use this as an alternative                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| `id` of `heading`                  | `getHeadingIds(state)`, or the `outline` macro                                |
| `label`, `listType` of `list_item` | `getListItemLabels(state)`, or `getListItemLabel(decorations)` in a node view |
| `alignment` of `table_cell`        | The `alignment` of the header cell of the column                              |

```typescript
import { editorViewCtx } from '@milkdown/kit/core'
import { getHeadingIds } from '@milkdown/kit/preset/commonmark'

editor.action((ctx) => {
  const { state } = ctx.get(editorViewCtx)
  // The position of each heading, and its id.
  getHeadingIds(state).forEach((id, pos) => {
    console.log(pos, id)
  })
})
```

These changes also have an effect on the output and on the commands:

- The HTML of `getHTML` and of the clipboard has no heading ids, and no `data-label` and `data-list-type` on list items.
- An ordered item that moves to the start of a bullet list becomes a bullet item.
- `setAlignCommand` sets the alignment of the columns of the selection. It also works from a body cell.
- `remarkAddOrderInListPlugin` is removed.
- Keep `syncListOrderPlugin` in your editor. Without it, the list item block shows a bullet for each item.

### Emoji

An emoji is now usual text. The `emoji` node, `emojiSchema`, `emojiAttr` and `remarkTwemojiPlugin` are removed.

- The shortcodes have the names that GitHub uses. Some names are new, some are removed, and some give another emoji.
- `remarkEmojiPlugin` has no options.
- The fonts of the page draw the emoji. To show the same emoji on all platforms, use an emoji font.

To convert stored JSON or Yjs documents, and to see the names that changed, read [the migration part of the emoji plugin](/docs/api/plugin-emoji).

## Listeners and Undo

---

**Listeners get more reports.** `updated` and `markdownUpdated` now also report the changes of the peers in a collaborative editor. If your server keeps the shared document, you can skip these reports:

```typescript
import { remoteOrigin } from '@milkdown/kit/core'
import { listenerCtx } from '@milkdown/kit/plugin/listener'

editor.config((ctx) => {
  ctx.get(listenerCtx).markdownUpdated((_, markdown, __, { origins }) => {
    if (origins.every((origin) => origin === remoteOrigin)) return
    save(markdown)
  })
})
```

Do not skip them if the listeners are the only thing that saves the document. A change that two peers made at the same time can then be missing from the saved document.

A transaction with `addToHistory` set to `false` is also reported when it has an origin.

**The collab plugin replaces the undo history while it is connected.** For your own undo buttons, use `undoCommand` and `redoCommand`, not the functions of `y-prosemirror` or `prosemirror-history`:

```typescript
import { undoCommand } from '@milkdown/kit/plugin/history'
import { callCommand } from '@milkdown/kit/utils'

editor.action(callCommand(undoCommand.key))
```

**The collab service checks the schema.** `connect`, `bindDoc`, `bindXmlFragment` and `applyTemplate` throw an error with the code `collabSchemaMismatch` when the shared document has a node or a mark that the editor does not know. The shared document does not change.

## Custom Plugins

---

### Properties of composables

All editors on a page share the object of a plugin. Thus the properties that had the data of one editor are removed:

| Composable                | Removed             | Use this as an alternative                                           |
| ------------------------- | ------------------- | -------------------------------------------------------------------- |
| `$command`                | `run(payload)`      | `callCommand(command.key, payload)`                                  |
| `$node`, `$mark`          | `schema`            | `node.type(ctx).spec`                                                |
| `$prose`                  | `plugin()`, `key()` | A `PluginKey` in your module                                         |
| `$view`                   | `view`              | `ctx.get(nodeViewCtx)` or `ctx.get(markViewCtx)`                     |
| `$inputRule`              | `inputRule`         | No direct alternative. `ctx.get(inputRulesCtx)` has all input rules. |
| `$pasteRule`              | `pasteRule`         | No direct alternative. `ctx.get(pasteRulesCtx)` has all paste rules. |
| `$shortcut`, `$useKeymap` | `keymap`            | No alternative                                                       |

The async versions of the composables change in the same way.

```typescript
import { toggleStrongCommand } from '@milkdown/kit/preset/commonmark'
import { callCommand } from '@milkdown/kit/utils'

// Version 7
toggleStrongCommand.run()

// Version 8
editor.action(callCommand(toggleStrongCommand.key))
```

For `$prose`, make the key in your module:

```typescript
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { $prose } from '@milkdown/kit/utils'

const counterKey = new PluginKey<number>('counter')

const counter = $prose(
  () =>
    new Plugin<number>({
      key: counterKey,
      state: {
        init: () => 0,
        apply: (tr, count) => (tr.docChanged ? count + 1 : count),
      },
    })
)

// Later: counterKey.getState(view.state)
```

Two types also change: `$View<T, V>` is now `$View<T>`, and the runner function of `addTimer` does not get the plugin object.

### Slices and timers

- **To read a slice too early throws an error.** This applies to slices such as `editorViewCtx`, `schemaCtx` and `parserCtx`. Before, you got an empty object. Wait for the timer that the error names, for example `await ctx.wait(SchemaReady)`.
- **`ctx.inject` throws an error if the ctx already has the slice.** Use `ctx.set` to change the value.
- **You cannot read the slice of a plugin after the editor is destroyed.** For example, this applies to `listenerCtx`.
- **You cannot add a node, a mark or a remark plugin after the schema is made.** Add them in the setup of your plugin, or before `SchemaReady`.

The editor now removes the slices and the timers that a plugin adds in its setup. It is not necessary to remove them in your cleanup, but you can continue to do so.

### Editor state

After the create, `prosePluginsCtx` does not have the plugins of the editor itself. If you used it to make an `EditorState`, use `editorStateManagerCtx`:

```typescript
import { editorStateManagerCtx } from '@milkdown/kit/core'

editor.action((ctx) => {
  const manager = ctx.get(editorStateManagerCtx)
  const { doc } = manager.get()
  // A new state with the plugins and the options of the editor.
  manager.replace(manager.create(doc))
})
```

### Errors

`code` of `MilkdownError` is now a string. `ErrorCode` does not have the codes of the collab, agent and AI plugins. Compare the code with the string, such as `'aiProviderError'` or `'collabSchemaMismatch'`.

A timer that is not done in time gives a `MilkdownError` with the code `timerTimeout`. The message tells which plugins waited for the timer.

### Inspector

`editor.inspect()` returns an `Inspection` object, not a list of `Telemetry`. The types `Telemetry` and `Inspector` are removed.

```typescript
const { plugins, slices, timers, events } = editor.inspect()

// The inspection has no values. Read one by the name of the slice.
const schema = editor.inspectSlice('schema')
```

Call `editor.enableInspector()` before `editor.create()`. A later call does nothing and gives a warning.

### Other changes

- `dropCursorConfig` is removed. Use `dropIndicatorConfig`. The options are the same.
- `CodeMirrorBlock` and `CodeMirrorNodeView` need a `getHistory` argument.
- `pluginKey()` of the slash, tooltip and block plugins returns one key that all editors share. It does not return a `key` that you set in the spec.

## More Information

---

- [The changelog of version 8](https://github.com/Milkdown/milkdown/blob/main/packages/kit/CHANGELOG.md) has the number of the pull request for each change.
- If a step of this guide does not work for you, [open an issue](https://github.com/Milkdown/milkdown/issues).
