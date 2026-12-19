# MDX in Milkdown

Many documentation sites write their pages in [MDX](https://mdxjs.com/).
MDX is markdown with JSX components, `import` and `export` statements, and JavaScript expressions in braces.
Until now, Milkdown could not edit these pages.

From Milkdown@7.26, Milkdown can read and write MDX.
Crepe has a new `Mdx` feature, and `@milkdown/kit` has a new MDX plugin.

In this article, I will show you how it works.

## TL;DR

- Turn on the `Mdx` feature of Crepe to edit MDX documents.

- Tell the editor about your components. The slash menu lists them, and a panel edits their props.

- Type `<Chart />` to make an element. Click an expression to edit it.

- `import` and `export` statements are edited in CodeMirror.

- Text that is not valid MDX is kept. You can fix it in the editor.

- Show your components with React or Vue.

- The editor never runs the code of a document.

## Turn On MDX

The `Mdx` feature is off by default. Turn it on in Crepe:

```ts
import { Crepe } from '@milkdown/crepe'

const crepe = new Crepe({
  root: '#editor',
  defaultValue: mdxDocument,
  features: {
    [Crepe.Feature.Mdx]: true,
  },
})
```

MDX is not markdown. It is a different language, and some markdown has a different meaning in it:

- HTML is read as JSX. A tag that is not closed, such as `<br>`, is an error.
- `{` and `<` are syntax. The editor escapes them in the text that it writes.
- Autolinks such as `<https://example.com>` and indented code are not read.

Thus, turn on this feature only for documents that are MDX.

## Components

Tell the editor about your components with `components`.
Each component has a spec. The spec tells the editor how to make a new element and how to show it.

![Insert a component and edit its props](/blogs/mdx-in-milkdown/components.gif)

This is the config of the editor in the picture:

```ts
import type { MdxComponentSpec } from '@milkdown/crepe/feature/mdx'

const Callout: MdxComponentSpec = {
  content: 'block',
  label: 'Callout',
  props: {
    type: { type: 'enum', options: ['info', 'warning'], default: 'info' },
    title: { type: 'string' },
  },
  render: ({ props }) => {
    const dom = document.createElement('div')
    dom.className = 'callout'
    dom.dataset.variant = typeof props.type === 'string' ? props.type : 'info'
    if (typeof props.title === 'string' && props.title) {
      const title = document.createElement('div')
      title.className = 'callout-title'
      title.textContent = props.title
      dom.append(title)
    }
    // The children of the element go in this element.
    const contentDOM = document.createElement('div')
    dom.append(contentDOM)
    return { dom, contentDOM }
  },
}

// A component with no children.
const Chart: MdxComponentSpec = {
  content: 'none',
  label: 'Chart',
  render: renderChart,
}

const crepe = new Crepe({
  features: { [Crepe.Feature.Mdx]: true },
  featureConfigs: {
    [Crepe.Feature.Mdx]: {
      components: { Callout, Chart },
    },
  },
})
```

1. `content` tells the editor where the children go. `'block'` is for an element with blocks in it, `'inline'` is for an element in a line of text, and `'none'` is for an element with no children.
2. `props` gives the type and the default value of each prop.
3. `render` gives the view of the component in the editor. The children are content of the document, so they are not passed to `render`. Give the editor a `contentDOM` element for them.

The slash menu has a "Components" group with an item for each component.
When the selection is in an element, a small bar shows at its top end corner.
Click the button on the bar to open a form for the props.
The form has a field for each prop. Each change goes into the MDX, and you can undo it.

A component that is not in `components` is not lost. The editor shows its tag and its content.

## Tags and Expressions

You can also type a component.
When you type the self-closing tag of a component, such as `<Chart />`, the tag becomes an element.

An expression in a line of text, such as `{40 + 2}`, is one piece of the text.
Click it to open a tooltip, and edit the expression in the tooltip.

![Edit an expression and type a tag](/blogs/mdx-in-milkdown/expression.gif)

The editor checks the expression before it writes it.
If the expression is not valid, such as `a +`, the tooltip tells you, and the document does not change.

## Code Editors

When the `CodeMirror` feature is on, the code of MDX is edited in CodeMirror, as a code block is:

- `import` and `export` statements.
- An expression between blocks, such as `{props.footer}`.
- Text that is not valid MDX.

The code is highlighted as JSX when that language is in the `languages` of the `CodeMirror` feature.

## Text That Is Not Valid MDX

A document can have errors. For example, a writer forgets a brace, or a tool makes bad MDX.
The parser of MDX stops at the first error. Thus, many editors cannot open such a document.

Milkdown keeps the text around the error in a special block.
The block shows the message of the parser, and you can edit the text in it.
The rest of the document is read as usual.

When the text is valid again and the cursor leaves the block, the block becomes MDX again.

![Fix text that is not valid MDX](/blogs/mdx-in-milkdown/invalid-mdx.gif)

In this picture, the brace makes three errors: the opening tag, the text and the closing tag.
When the brace is removed, the three blocks become one `Callout` again.

The editor writes the text of these blocks back as it was. Thus, nothing is lost when you save.

## React and Vue

You can show a component of your framework in the editor.
`@milkdown/react` and `@milkdown/vue` have `useMdxComponentRender`.
It makes the `render` of a spec from a React or a Vue component.

```tsx
import type { MdxComponentProps } from '@milkdown/react'
import type { FC } from 'react'

import { Editor, rootCtx } from '@milkdown/kit/core'
import { mdx, mdxComponentsConfig } from '@milkdown/kit/plugin/mdx'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { Milkdown, useEditor, useMdxComponentRender } from '@milkdown/react'

const Callout: FC<MdxComponentProps> = ({ props, contentRef }) => (
  <div className="callout" data-variant={String(props.type ?? 'info')}>
    <div ref={contentRef} />
  </div>
)

const MilkdownEditor: FC = () => {
  const render = useMdxComponentRender()
  useEditor((root) =>
    Editor.make()
      .config((ctx) => {
        ctx.set(rootCtx, root)
        ctx.update(mdxComponentsConfig.key, (prev) => ({
          ...prev,
          components: {
            ...prev.components,
            Callout: { content: 'block', render: render(Callout) },
          },
        }))
      })
      .use(commonmark)
      .use(mdx)
  )
  return <Milkdown />
}
```

Give `contentRef` as the `ref` of the element that holds the children.
The components are in the tree of `MilkdownProvider`, so they can read the same contexts as the rest of your app.

## The Code Does Not Run

The editor never runs the JavaScript of a document.
`import` and `export` statements and expressions are text.
A prop such as `count={3}` is given to `render` as `{ expression: '3' }`, not as the number `3`.

Also, the editor finds a component by the name of its tag. It does not read the `import` statements.
Thus, a component that you show in the editor is often a version of your real component, made for editing.

## Use It Without Crepe

If you build your own editor with `@milkdown/kit`, use the MDX plugin:

```ts
import { Editor } from '@milkdown/kit/core'
import { mdx, mdxComponentsConfig } from '@milkdown/kit/plugin/mdx'
import { commonmark } from '@milkdown/kit/preset/commonmark'

const editor = await Editor.make()
  .config((ctx) => {
    ctx.update(mdxComponentsConfig.key, (prev) => ({
      ...prev,
      components: { ...prev.components, Callout },
    }))
  })
  .use(commonmark)
  .use(mdx)
  .create()
```

The plugin gives you the nodes, the views and the commands.
For example, `insertMdxJsxCommand` inserts a component, and `updateMdxJsxAttributesCommand` changes its props.
See [@milkdown/plugin-mdx](/docs/api/plugin-mdx) for all of the API.

## More in 7.26

MDX is the largest change in this release, but it is not the only change:

- Crepe has a `locale` option. You can put all the texts of the UI in your language, and change the language with `crepe.setLocale`.
- The `exclude` option makes an editor without some formats. For example, an editor for a comment can have no headings and no tables.
- The toolbar, the top bar and the tables can be used with the keyboard and a screen reader. Set `tabIndent: false` when the editor is in a form.
- On a narrow screen, Crepe uses less padding and keeps its menus in the screen.
- The new CSS variable `--crepe-z-index-floating` sets the z-index of the menus.

See [Using Crepe](/docs/guide/using-crepe) for these features.

## Conclusion

You can find the full list of changes in the [changelog](https://github.com/Milkdown/milkdown/blob/main/packages/kit/CHANGELOG.md).
The [API reference of the Mdx feature](/docs/api/crepe) tells you about all of its options.

MDX support is new. If you find a document that Milkdown does not read correctly, please tell us on [GitHub](https://github.com/Milkdown/milkdown/issues).
I hope you enjoy it.
