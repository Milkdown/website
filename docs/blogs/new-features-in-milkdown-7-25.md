# New Features in Milkdown 7.24 and 7.25

In the [last article](/blog/ai-editing-in-milkdown), I showed you the AI feature of Crepe.
But AI is not the only new thing in Milkdown.

Many projects use Milkdown as a part of a larger application.
Their developers told us about the problems that they have and the patches that they keep.
Milkdown@7.24 and Milkdown@7.25 solve many of these problems.

In this article, I will show you the most important new features.

## TL;DR

- `setMarkdown` changes only the parts of the document that are different.

- The editor can give back the markdown as you wrote it.

- The presets have a headless format state. You can build your own toolbar with it.

- You can create an editor without a view. For example, on a server.

- You can use a part of a preset, or remove a node from a preset.

- Bold and italic work next to Chinese, Japanese and Korean text.

- Crepe shows a different number style for each level of an ordered list.

## Update the Content

In the old versions, you used `replaceAll` to put new markdown into the editor.
It replaces the full document. Thus, the user loses the selection, and the editor makes all the node views again.

The new `setMarkdown` macro compares the document with the new markdown.
Then it changes only the parts that are different, in one transaction.
The editor keeps the selection, and the user can undo the change.

```ts
import { setMarkdown } from '@milkdown/kit/utils'

editor.action(setMarkdown('# New content', { origin: 'remote' }))
```

If you use Crepe, call `crepe.setMarkdown('# New content')`.

The `origin` tells the listeners where a change comes from.
For example, you do not want to save a change that came from your server.

```ts
ctx.get(listenerCtx).markdownUpdated((ctx, markdown, prevMarkdown, info) => {
  // Do not save the changes that we made with `setMarkdown`.
  if (info.origins.every((origin) => origin === 'remote')) return
  save(markdown)
})
```

## Keep the Original Markdown

There are many ways to write the same markdown.
For example, you can use different list markers and different emphasis markers.

By default, Milkdown writes the full document in one normal form.
Thus, the markdown that you get can be different from the markdown that you gave.
This is a problem when you keep the files in Git, because a save can change lines that the user did not edit.

Now you can tell the editor to keep the original text.

```ts
const crepe = new Crepe({
  root: '#editor',
  defaultValue: markdown,
  preserveSource: true,
})
```

With this option, the editor works as follows:

- If the user did not change the content, `getMarkdown` gives back the original markdown.
- After an edit, the editor writes only the changed blocks again. Each other block keeps its text.

If you use the Kit API, set `preserveSourceCtx` to `true`.

```ts
import { preserveSourceCtx } from '@milkdown/kit/core'

Editor.make().config((ctx) => {
  ctx.set(preserveSourceCtx, true)
})
```

## Build Your Own Toolbar

Milkdown is a headless editor, but a custom toolbar was not easy to build.
You had to read the ProseMirror state yourself to know which button is active.

Now the presets give you the format state and the toggle commands.
You draw the buttons. Milkdown tells you their state.

![Custom toolbar](/blogs/new-features-in-milkdown-7-25/custom-toolbar.gif)

The toolbar in this picture is plain HTML. This is the code behind it:

```ts
import type { Ctx } from '@milkdown/kit/ctx'
import type { EditorState } from '@milkdown/kit/prose/state'

import { listenerCtx } from '@milkdown/kit/plugin/listener'
import {
  getCommonmarkFormat,
  toggleBulletListCommand,
  toggleStrongCommand,
} from '@milkdown/kit/preset/commonmark'
import { callCommand } from '@milkdown/kit/utils'

function refresh(ctx: Ctx, state?: EditorState) {
  const format = getCommonmarkFormat(ctx, state)
  boldButton.classList.toggle('active', format.strong)
  bulletListButton.classList.toggle('active', format.list === 'bullet')
}

editor.action((ctx) => {
  // The listener does not run for the initial state. Thus, call the function one time.
  refresh(ctx)
  // The listener runs after each change of the document or the selection.
  ctx.get(listenerCtx).stateUpdated(refresh)
})

boldButton.onclick = () => editor.action(callCommand(toggleStrongCommand.key))
bulletListButton.onclick = () =>
  editor.action(callCommand(toggleBulletListCommand.key))
```

1. The new `stateUpdated` listener runs after each change of the editor state. It does not run for the initial state.
2. `getCommonmarkFormat` reads the format at the selection. It tells you about the marks, the link, the heading level, the list and the blockquote.
3. The toggle commands change the format when the user clicks a button.

If you use the GFM preset, use `getGfmFormat`. It also tells you about task lists and strikethrough.

## An Editor Without a View

Sometimes you only want to read and write markdown, and you do not have a browser.
For example, you want to get the outline of a document on your server.

Call `enableView(false)` to create an editor that does not use the DOM.

```ts
import { Editor, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { getMarkdown } from '@milkdown/kit/utils'

const editor = await Editor.make()
  .enableView(false)
  .config((ctx) => {
    ctx.set(defaultValueCtx, '# Hello')
  })
  .use(commonmark)
  .create()

const markdown = editor.action(getMarkdown())
```

Macros that only read the document, such as `getMarkdown` and `outline`, work without a view.
Plugins that need a view do not work, and you cannot run commands.

## Use a Part of a Preset

A preset is a list of plugins. Now each part of a preset is a public API.
The parts are `schema`, `remarkPlugins`, `prosePlugins`, `plugins`, `inputRules`, `markInputRules`, `commands` and `keymap`.

For example, an editor on a server does not need input rules, commands or a keymap.

```ts
import { Editor } from '@milkdown/kit/core'
import { remarkPlugins, schema } from '@milkdown/kit/preset/commonmark'

Editor.make().enableView(false).use(schema).use(remarkPlugins).create()
```

You can also remove a node from a preset.
`withoutGroups` removes the node together with its input rules, its commands and its keymap.

```ts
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

What occurs when a document has an image, but the editor has no image node?
With `remarkUnsupportedPlugin`, the editor keeps the markdown of the image as text. It does not delete it.

## Bold and Italic Next to CJK Text

CommonMark has a rule that causes a problem in Chinese, Japanese and Korean text.
A marker with punctuation on one side and a letter on the other side does not open or close a mark.

For example, CommonMark does not read this text as bold:

```markdown
これは**「重要」**です
```

Add `remarkCjkFriendlyPlugin` to make it work.
The plugin obeys the rules of [markdown-cjk-friendly](https://github.com/tats-u/markdown-cjk-friendly).

```ts
import {
  commonmark,
  remarkCjkFriendlyPlugin,
} from '@milkdown/kit/preset/commonmark'

Editor.make().use(commonmark).use(remarkCjkFriendlyPlugin).create()
```

## New in Crepe

Crepe also has some new things.
The [Crepe guide](/docs/guide/using-crepe) tells you about each option.

### Ordered Lists

Before Milkdown@7.25, each level of an ordered list showed a decimal number.
It was hard to see the levels. Now Crepe uses a different number style for each level.

![Ordered list](/blogs/new-features-in-milkdown-7-25/ordered-list.png)

This only changes the display. The markdown output keeps the decimal numbers.

You can set the styles with the `orderedListMarkers` option.
Use `['decimal']` to get the old display back.

```ts
const crepe = new Crepe({
  featureConfigs: {
    [CrepeFeature.ListItem]: {
      orderedListMarkers: ['decimal', 'upper-alpha', 'lower-roman'],
    },
  },
})
```

### Table Cells

By default, the first click in a table cell selects the cell. The second click puts the cursor in it.
Some users want the cursor on the first click. From Milkdown@7.25, there is an option for that.

```ts
const crepe = new Crepe({
  featureConfigs: {
    [CrepeFeature.Table]: { selectCellOnClick: false },
  },
})
```

### More

- You can change the theme of the code block after you create the editor. Use `setCodeMirrorTheme`.
- The new CSS variable `--crepe-base-font-size` sets the font size of the full editor.
- You can draw the slash menu with your own framework. Use the `renderMenu` option.
- Crepe makes the toolbar, the slash menu and the block handle only when it needs them. Thus, the editor does less work when it starts.

## Conclusion

These are the most important features of the last two releases.
You can find the full list in the [changelog](https://github.com/Milkdown/milkdown/blob/main/packages/kit/CHANGELOG.md).

Most of these features came from the feedback of our users.
If Milkdown does not do what you need, please tell us on [GitHub](https://github.com/Milkdown/milkdown/issues).
I hope you enjoy the new features.
