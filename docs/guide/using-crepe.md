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

For detailed configuration options of each feature, please refer to the [API documentation](/docs/api/crepe).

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
