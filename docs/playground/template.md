---
title: Welcome to Milkdown
version: 8.0.0
stable: true
released: 2027-01-01
tags:
  - markdown
  - editor
  - wysiwyg
---

# Milkdown

👋 Welcome to Milkdown. We are so glad to see you here!

💭 You may wonder, what is Milkdown? Please write something here.

> ⚠️ **Not the right side!**
>
> Please try something on the left side.

![1.00](/polar.jpeg 'Hello by a polar bear')

You're seeing this editor called **🥞Crepe**, which is an editor built on top of Milkdown.

If you want to install this editor, you can run `npm install @milkdown/crepe`. Then you can use it like this:

```js
import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
// We have some themes for you to choose, ex.
import '@milkdown/crepe/theme/frame.css'

// Or you can create your own theme
import './your-theme.css'

const crepe = new Crepe({
  root: '#app',
  defaultValue: '# Hello, Milkdown!',
})

crepe.create().then(() => {
  console.log('Milkdown is ready!')
})

// Before unmount
crepe.destroy()
```

---

## Structure

> 🍼 [Milkdown][repo] is a WYSIWYG markdown editor framework.
>
> Which means you can build your own markdown editor with Milkdown.

In the real world, a typical milkdown editor is built on top of 3 layers:

- [x] 🥛 Core: The core of Milkdown, which provides the plugin loading system with the editor concepts.
- [x] 🧇 Plugins: A set of plugins that can be used to extend the functionalities of the editor.
- [x] 🍮 Components: Some headless components that can be used to build your own editor.

At the start, you may find it hard to understand all these concepts.
But don't worry, we have this `@milkdown/crepe` editor for you to get started quickly.

---

## You can do more with Milkdown

In Milkdown, you can extend the editor in many ways:

| Feature      | Description                                          | Example                   |
| ------------ | ---------------------------------------------------- | ------------------------- |
| 🎨 Theme     | Create your own theme with CSS                       | Nord, Dracula             |
| 🧩 Plugin    | Create your own plugin to extend the editor          | Search, Collab            |
| 📦 Component | Create your own component to build your own editor   | Slash Menu, Toolbar       |
| 📚 Syntax    | Create your own syntax to extend the markdown parser | Image with Caption, LaTex |

We have provided a lot of plugins and components, with an out-of-the-box crepe editor for you to use and learn.

---

## Frontmatter and Footnotes

The table at the top of this document is the **frontmatter**: the YAML between the `---` fences at the start of the file. Click a value to edit it, or click **Source** to edit the YAML. To add a frontmatter to a new document, type `---` in its first paragraph.

Milkdown supports footnotes[^1] from GFM. Hover over a footnote reference, or select it, to read and edit its text in a tooltip[^2].

To add a footnote, type `[^3]` after a word, or press `Mod-Alt-f`. To refer to a footnote again, type `[^` and pick it from the menu.

[^1]: A footnote has a reference in the text and a definition, such as this one.

[^2]: The tooltip has a button to go to this definition. Press `Mod-Alt-ArrowUp` here to go back to the text.

---

## Diagrams

A code block with the language `mermaid` shows a [Mermaid](https://mermaid.js.org/) diagram below its code. Edit the code, and the diagram changes. To add a diagram, type `/` and pick **Diagram**.

```mermaid
flowchart LR
  Markdown -->|parse| Remark
  Remark -->|transform| ProseMirror
  ProseMirror -->|serialize| Markdown
```

---

## MDX

This editor can also edit [MDX](https://mdxjs.com/): markdown with JSX components, `import` and `export` statements, and JavaScript expressions in braces.

export const version = '8.0.0'

<Callout type="info" title="Components">

This editor knows three components: `Callout`, `Badge` and `Chart`. Put the cursor in a component, then click the button at its top end corner to edit its props.

Type `/` and find the **Components** group in the slash menu to insert a component.

</Callout>

A `Badge` is in a line of text, such as <Badge color="green">stable</Badge> or <Badge color="orange">beta</Badge>.

A `Chart` has no children. Its data is in its props:

<Chart title="Downloads per week" values="12, 18, 9, 24, 30, 21" />

An expression in a line of text is one piece of the text. For example, the version is {version}, and the answer is {40 + 2}. Click an expression to edit it.

The next line has a brace that is not closed. The editor keeps the text in a special block and shows the error. Remove the brace to fix it.

This line has a { brace that is not closed.

Read [MDX in Milkdown](/blog/mdx-in-milkdown) to learn more.

---

## Open Source

- Milkdown is an open-source project under the MIT license.
- Everyone is welcome to contribute to the project, and you can use it in your own project for free.
- Please let me know what you are building with Milkdown, I would be so glad to see that!

Maintaining Milkdown is a lot of work, and we are working on it in our spare time.
If you like Milkdown, please consider supporting us by [sponsoring][sponsor] the project.
We'll be so grateful for your support.

## Who built Milkdown?

Milkdown is built by [Mirone][mirone] and designed by [Meo][meo].

[repo]: https://github.com/Milkdown/milkdown
[mirone]: https://github.com/Saul-Mirone
[meo]: https://meo.cool
[sponsor]: https://github.com/sponsors/Saul-Mirone
