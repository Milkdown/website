# Using Crepe Editor

Crepe is a powerful, feature-rich Markdown editor built on top of Milkdown. It provides a complete editing experience with a beautiful UI and extensive customization options.

## Why Choose Crepe?

---

- 🚀 **Ready to Use**: Works out of the box with sensible defaults
- 🎨 **Beautiful UI**: Modern design with multiple theme options
- 🔧 **Highly Customizable**: Extensive configuration options
- 📦 **Feature Complete**: Includes all essential Markdown editing features
- 🛠️ **Extensible**: Built on Milkdown's plugin system

## Quick Start

---

### Installation

```bash
# Using npm
npm install @milkdown/crepe

# Using yarn
yarn add @milkdown/crepe

# Using pnpm
pnpm add @milkdown/crepe
```

### Basic Usage

```typescript
import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'

// Choose your preferred theme

// Create editor instance
const crepe = new Crepe({
  root: document.getElementById('app'),
  defaultValue: '# Hello, Crepe!\n\nStart writing your markdown...',
})

// Initialize the editor
await crepe.create()

// Clean up when done
crepe.destroy()
```

::iframe{src="https://stackblitz.com/github/Milkdown/examples/tree/main/editor-crepe"}

## Themes

---

Crepe comes with several beautiful themes out of the box:

### Light Themes

- `frame` - Modern frame-based design
- `crepe` - Traditional editor look
- `nord` - Clean, minimal Nord color scheme

### Dark Themes

- `frame-dark` - Dark version of frame theme
- `crepe-dark` - Dark version of crepe theme
- `nord-dark` - Dark version of nord theme

To use a theme:

```typescript
// Import base styles first
import '@milkdown/crepe/theme/common/style.css'
// Then import your chosen theme
import '@milkdown/crepe/theme/frame.css'
```

### Custom Themes

You can create your own theme by extending the base styles. Check out the [existing themes](https://github.com/Milkdown/milkdown/tree/main/packages/crepe/src/theme) for reference.

## Features

---

Crepe includes a comprehensive set of features that can be enabled or disabled as needed.

### Feature Configuration

> **Note**: For any configuration that ends with `Icon` (like `boldIcon`, `linkIcon`, etc.), you can use an HTML string or a simple string. This applies to all icon configurations throughout Crepe's features.

```typescript
const crepe = new Crepe({
  features: {
    // Disable specific features
    [Crepe.Feature.CodeMirror]: false,
    [Crepe.Feature.Table]: false,
  },
  featureConfigs: {
    // Configure feature behavior
    [Crepe.Feature.LinkTooltip]: {
      inputPlaceholder: 'Enter URL...',
    },
  },
})
```

> **Note**: Arrays in `featureConfigs` replace the default arrays instead of being merged with them.

### Available Features

#### 1. Code Editor (`CodeMirror`)

Syntax highlighting and editing for code blocks with language support, theme customization, and preview capabilities.

The theme can be switched after the editor is created, for example when the page switches between light and dark mode. Pass `[]` to drop the theme:

```typescript
import { oneDark } from '@codemirror/theme-one-dark'
import { setCodeMirrorTheme } from '@milkdown/crepe/feature/code-mirror'

crepe.editor.action(setCodeMirrorTheme(isDark ? oneDark : []))
```

#### 2. List Management (`ListItem`)

Support for bullet lists, ordered lists, and todo lists with customizable icons and formatting.

Nested ordered lists are numbered by level: `1.` at the top level, `a.` one level down, `i.` two levels down, then `1.` again. Use `orderedListMarkers` to set the styles, they repeat for deeper levels. The available styles are `decimal`, `lower-alpha`, `upper-alpha`, `lower-roman` and `upper-roman`. Pass `['decimal']` to number every level with digits:

```typescript
const crepe = new Crepe({
  featureConfigs: {
    [Crepe.Feature.ListItem]: {
      orderedListMarkers: ['decimal', 'upper-alpha', 'lower-roman'],
    },
  },
})
```

This only changes the display, the markdown output keeps decimal numbers.

#### 3. Link Management (`LinkTooltip`)

Enhanced link editing and preview with customizable tooltips, edit/remove actions, and copy functionality.

#### 4. Image Handling (`ImageBlock`)

Image upload and management with resizing, captions, and support for both inline and block images.

Set `resizable` to `false` to hide the resize handle of an image block. The alt is then plain alt text, with no ratio in it:

```typescript
const crepe = new Crepe({
  featureConfigs: {
    [Crepe.Feature.ImageBlock]: { resizable: false },
  },
})
```

#### 5. Block Editing (`BlockEdit`)

Drag-and-drop block management and slash commands for quick content insertion and organization.

The block handle and the slash menu are created the first time they are needed. If you want to draw the slash menu with your own framework, pass `renderMenu`: Crepe still decides when the menu opens, where it is and which items it has, and you render the items into the container it gives you. See [rendering the slash menu yourself](/docs/api/crepe) in the API reference for a full example.

#### 6. Table Support (`Table`)

Full-featured table editing with row/column management, alignment options, and drag-and-drop functionality.

By default, the first click in a table cell selects the cell, and a click in the selected cell puts the caret in it. Set `selectCellOnClick` to `false` to put the caret at the click point on the first click:

```typescript
const crepe = new Crepe({
  featureConfigs: {
    [Crepe.Feature.Table]: { selectCellOnClick: false },
  },
})
```

With the caret in a table, `Alt-F10` moves the focus to the buttons of the column, and `Alt-Shift-F10` moves it to the buttons of the row. Tab and Shift-Tab move between the buttons, and Escape moves the focus back to the editor.

#### 7. Toolbar (`Toolbar`)

Formatting toolbar for selected text with customizable icons and actions.

Every toolbar button has an accessible name (configurable with `boldLabel`, `italicLabel`, `linkLabel`, etc. for localization) and shows its keyboard shortcut. The shortcut is read from the keymap that binds it, so it stays correct when the key is rebound. For a custom button, point it at its keymap with `keymapRef`:

```typescript
import { keymapRef } from '@milkdown/crepe/feature/toolbar'
import { strongKeymap } from '@milkdown/kit/preset/commonmark'

builder.addGroup('custom', 'Custom').addItem('bold', {
  icon: boldIcon,
  label: 'Bold',
  keymap: keymapRef(strongKeymap.key, 'ToggleBold'),
  active: (ctx) => isBoldActive(ctx),
  onRun: (ctx) => toggleBold(ctx),
})
```

The toolbar and the link tooltip are created the first time they are shown.

#### 8. Cursor (`Cursor`)

Enhanced cursor experience with drop cursor and gap cursor for better content placement.

#### 9. Placeholder (`Placeholder`)

Document or block level placeholders to guide users when content is empty.

#### 10. Latex (`Latex`)

Mathematical formula support with both inline and block math rendering using KaTeX.

#### 11. Top Bar (`TopBar`)

A fixed toolbar at the top of the editor with heading selector, formatting buttons, insert actions, and block commands. Unlike the floating Toolbar feature, the TopBar is always visible. This feature is **disabled by default**.

#### 12. AI (`AI`)

AI-powered editing with streaming output and diff review. Provides a toolbar entry, an instruction palette with built-in suggestions (improve writing, fix grammar, change tone, translate, etc.), an inline streaming indicator, and a floating panel to accept or reject the AI's changes. Works with any provider you supply, and ships with built-in OpenAI and Anthropic providers. This feature is **disabled by default** — you must provide a `provider` to enable it. See the [AI feature guide](/docs/guide/ai-feature) for full configuration and examples. If you replace the toolbar with your own, `useAIProviderConfig` and `useAIInstructionTooltipAPI` from `@milkdown/crepe/feature/ai` let you reproduce its AI button.

#### 13. MDX (`Mdx`)

Read and write [MDX](https://mdxjs.com/): JSX components, `import` and `export` statements, and expressions in braces. Each component that you declare gets an item in the slash menu and a panel to edit its props. When the `CodeMirror` feature is on, statements and expressions are edited in CodeMirror. This feature is **disabled by default**, because MDX is not markdown: turn it on only for documents that are MDX.

```typescript
import type { MdxComponentSpec } from '@milkdown/crepe/feature/mdx'

const Callout: MdxComponentSpec = {
  content: 'block',
  label: 'Callout',
  props: {
    type: { type: 'enum', options: ['info', 'warning'], default: 'info' },
  },
}

const crepe = new Crepe({
  features: { [Crepe.Feature.Mdx]: true },
  featureConfigs: {
    [Crepe.Feature.Mdx]: { components: { Callout } },
  },
})
```

The editor never runs the code of a document. To show a component with React or Vue, use `useMdxComponentRender` from `@milkdown/react` or `@milkdown/vue`. See the [Mdx feature](/docs/api/crepe) and [@milkdown/plugin-mdx](/docs/api/plugin-mdx) for all options.

#### 14. Frontmatter (`Frontmatter`)

Read and write the frontmatter of a document: the YAML between the `---` fences at its start. The editor keeps the text of the frontmatter as it is. A YAML frontmatter shows as a table of properties. In the table, you can edit a value, add, remove and rename a property, and drag a property to a new position. Each property has a type: text, number, checkbox, date, date and time, or list. Click **Source** to edit the YAML in CodeMirror. A frontmatter that the table cannot show, for example a frontmatter with nested maps, always shows its source.

To add a frontmatter, type `---` in the first paragraph of the document, or use the **Frontmatter** item of the slash menu.

This feature is **enabled by default**. Without it, the fences are thematic breaks and the YAML is text, so the frontmatter is lost when the document is written. Disable it when your documents can start with a thematic break that is followed by another `---` line later.

```typescript
const crepe = new Crepe({
  featureConfigs: {
    [Crepe.Feature.Frontmatter]: {
      // The first format is the format of a new frontmatter.
      formats: ['yaml', 'toml'],
      // Show the YAML source first, not the table of properties.
      defaultView: 'source',
    },
  },
})
```

To read the data of the frontmatter, use `getFrontmatter` from `@milkdown/kit/plugin/frontmatter`. See [@milkdown/plugin-frontmatter](/docs/api/plugin-frontmatter) for the node, the commands and the macro.

For detailed configuration options of each feature, please refer to the [API documentation](/docs/api/crepe).

## Footnotes

---

Footnotes are a part of the GFM support of Crepe. They have no feature flag. To make an editor without them, exclude the `Footnote` format (see [Limiting the Formats](#limiting-the-formats)).

- Type `text[^1]` to make a reference. The editor adds an empty definition when the label has none.
- Type `[^1]: ` at the start of a paragraph to make a definition.
- Use the footnote item of the toolbar or of the top bar, or press `Mod-Alt-f`, to insert a footnote after the selection.
- To add one more reference to a footnote, type `[^` in the text. A menu of the footnotes opens under the cursor. Type more text to filter them by label and by content, then press `Enter` or click to add the reference.

A reference has a tooltip, on hover and when it is selected. The tooltip has an editor for the text of the footnote, a button to go to the definition and a button to remove the reference. `Mod-Alt-ArrowDown` goes from a reference to its definition, and `Mod-Alt-ArrowUp` goes back.

The editor does not change a label, so the numbers in the text are not always in order. The editor also removes no footnote on its own:

- A reference without a definition shows `?` after its label. Its tooltip has a button to add the definition.
- A definition without a reference is dimmed and has a button to remove it.

A pasted footnote whose label is already in the document gets a free label. See [@milkdown/preset-gfm](/docs/api/preset-gfm) for the footnote commands, such as `renumberFootnotesCommand`.

## Localization

---

Every text of the Crepe UI has a key. Pass the texts of your language as `locale`. A key that you leave out keeps its English text, so a locale can be partial:

```typescript
import { Crepe, type CrepeLocale } from '@milkdown/crepe'

const de: Partial<CrepeLocale> = {
  'format.bold': 'Fett',
  'format.italic': 'Kursiv',
  'block.heading1': 'Überschrift 1',
  'link.placeholder': 'Link einfügen...',
}

const crepe = new Crepe({ root: '#editor', locale: de })
```

To change the language of an editor that is created, call `setLocale`. The UI shows the new texts at once, and the document, the selection and the history stay:

```typescript
crepe.setLocale(ja)
```

The `*Label` and `*Placeholder` options of a feature win over the locale. `defaultLocale` from `@milkdown/crepe` holds the English texts and the full list of keys. The built-in suggestions of the AI feature use the locale too. See [Localization](/docs/api/crepe) in the API reference for all keys.

## Limiting the Formats

---

An editor for a short field, such as a comment or a bio, often allows only some of markdown. List the formats to leave out in `exclude`:

```typescript
const crepe = new Crepe({
  root: '#bio-editor',
  exclude: ['Heading', 'Table', 'Image', 'Footnote'],
})
```

These formats can be excluded: `Heading`, `Blockquote`, `CodeBlock`, `Hr`, `Image`, `Html`, `Hardbreak`, `Strong`, `Emphasis`, `InlineCode`, `Link`, `Strikethrough`, `Table` and `Footnote`. The paragraph and the lists are in every editor.

An excluded format has no node or mark in the schema, so it cannot be typed, pasted or set. Its items in the toolbar, the top bar and the slash menu go away. The features that work only on it are not added: `Table` for `Table`, `LinkTooltip` for `Link`, `ImageBlock` for `Image`, and `CodeMirror` and `Latex` for `CodeBlock`. Markdown with the syntax of an excluded format is kept as text, so nothing is lost.

## Accessibility

---

The editable area has the `textbox` role. Give it a name, so that a screen reader can announce it. When the editor sits in a form, set `tabIndent` to `false`, so that Tab moves the focus out of the editor, as it does in a `<textarea>`:

```typescript
const crepe = new Crepe({
  root: '#bio-editor',
  ariaLabelledBy: 'bio-label', // <label id="bio-label">Bio</label>
  tabIndent: false,
})
```

Use `ariaLabel` to give the name as text. With `tabIndent: false`, list items still nest with `Mod-]` and lift with `Mod-[`.

The buttons of the toolbar, the top bar, the tables, the link tooltip and the block handle have accessible names, and a focused button runs on Enter or Space. The buttons of the top bar are in the tab order.

## Editor Instance Methods

---

#### `crepe.editor`

Access the underlying Milkdown editor instance.

```typescript
const editor = crepe.editor
editor.use(customPlugin)
editor.action(insert('Hello'))
```

#### `crepe.create()`

Initialize the editor.

```typescript
await crepe.create()
```

#### `crepe.destroy()`

Clean up the editor instance.

```typescript
crepe.destroy()
```

#### `crepe.setReadonly(value: boolean)`

Toggle readonly mode.

```typescript
crepe.setReadonly(true) // Make editor read-only
crepe.setReadonly(false) // Make editor editable
```

#### `crepe.setMarkdown(markdown: string, options?)`

Set the markdown content. Only the parts that differ are changed, so the selection is kept and the change can be undone. Before the editor is created, the markdown becomes its initial content in place of `defaultValue`.

```typescript
crepe.setMarkdown('# Hello Milkdown', { origin: 'host' })
```

The `origin` is reported to the listeners, so you can tell your own changes apart from the user's. See [setMarkdown](/docs/guide/macros#setmarkdown) for all options.

#### `crepe.on`

Add event listeners.

```typescript
crepe.on((listener) => {
  listener.markdownUpdated((ctx, markdown, prevMarkdown, info) => {
    // Skip the changes that came from `crepe.setMarkdown(..., { origin: 'host' })`
    if (info.origins.every((origin) => origin === 'host')) return
    console.log('Markdown updated:', markdown)
  })

  listener.updated((ctx, doc, prevDoc) => {
    console.log('Document updated')
  })

  listener.focus((ctx) => {
    console.log('Editor focused')
  })

  listener.blur((ctx) => {
    console.log('Editor blurred')
  })
})
```

#### `crepe.getMarkdown()`

Get current markdown content.

```typescript
const markdown = crepe.getMarkdown()
```

By default the markdown is written in a normalized form, so it can differ from the markdown you loaded even if nothing was edited (for example a different list marker or emphasis style). Set `preserveSource` to keep the original text: `getMarkdown` then returns the markdown the editor was loaded from as long as the content is the same, and after an edit only the blocks that changed are written again.

```typescript
const crepe = new Crepe({
  root: '#editor',
  defaultValue: markdown,
  preserveSource: true,
})
```

## Next Steps

---

- Learn about [Milkdown's architecture](/docs/guide/architecture-overview)
- Explore [available plugins](/docs/plugin/using-plugins)
- Read the [API reference](/docs/api/crepe)
