# Localization in Crepe

Crepe is used in many languages, but until now its UI was only in English.
To translate it, you had to find the option of each feature: `boldLabel` for the toolbar, `inputPlaceholder` for the link tooltip, and many more.
The same text, such as "Heading 1", had a different option in each feature that shows it.

From Milkdown@7.26, Crepe has a `locale` option.
All the texts of the UI are in one object, and you can change the language of an editor at any time.

![Change the language of the editor](/blogs/localization-in-crepe/set-locale.gif)

In this article, I will show you how it works.

## TL;DR

- Give the texts of your language to the `locale` option. A key that you do not give keeps its English text.

- Call `crepe.setLocale` to change the language. The document, the selection and the history stay.

- One key is one text. The toolbar and the top bar both use `format.bold`.

- The options of a feature, such as `boldLabel`, still work, and they win over the locale.

- The built-in suggestions of the AI feature are translated too.

- Your own plugins can read the texts with `useCrepeLocale`.

## Give the Texts of Your Language

Each text of the Crepe UI has a key.
Give the texts of your language as `locale`:

```ts
import { Crepe, type CrepeLocale } from '@milkdown/crepe'

const ja: Partial<CrepeLocale> = {
  'placeholder.text': '入力してください...',
  'format.bold': '太字',
  'format.italic': '斜体',
  'block.heading1': '見出し 1',
  'slashMenu.textGroup': 'テキスト',
  'image.uploadFile': 'ファイルをアップロード',
  'code.copy': 'コピー',
}

const crepe = new Crepe({ root: '#editor', locale: ja })
```

The locale can be partial. A key that you do not give keeps its English text.
Thus, you can start with the texts that your users see most, and add the others later.

Crepe has only the English texts. You give the texts of the other languages.
`defaultLocale` has all the English texts, and its keys are the full list:

```ts
import { defaultLocale } from '@milkdown/crepe'

console.log(Object.keys(defaultLocale))
```

## One Key for One Text

A key tells what the text says. It does not tell which feature shows the text.

For example, the toolbar and the top bar both have a "Bold" button. Both read `format.bold`.
The top bar and the slash menu both have "Heading 1". Both read `block.heading1`.
Thus, you translate each text one time, and the features always agree.

The keys have these groups:

| Group         | Texts                                                   |
| ------------- | ------------------------------------------------------- |
| `format.*`    | The marks, in the toolbar and the top bar.              |
| `block.*`     | The blocks, in the top bar and the slash menu.          |
| `slashMenu.*` | The groups of the slash menu, and some of its items.    |
| `link.*`      | The link tooltip.                                       |
| `image.*`     | The image block.                                        |
| `code.*`      | The code block.                                         |
| `table.*`     | The buttons of a table.                                 |
| `ai.*`        | The AI feature.                                         |
| `mdx.*`       | The [MDX feature](/blog/mdx-in-milkdown).               |
| Other         | `common.confirm`, `placeholder.text`, `blockHandle.add` |

## Change the Language

Many apps let the user change the language.
Call `setLocale` with the texts of the new language:

```ts
crepe.setLocale(ja)
```

`setLocale` takes the same object as the `locale` option.
A key that it does not give gets its English text again. Thus, the texts of the old language do not stay.

You do not need to create the editor again:

- The UI shows the new texts at once.
- The document, the selection and the history do not change.
- The menus and the tooltips are made again. Thus, a menu that is open closes.
- The views of the nodes, such as the code blocks and the images, are made again.

You can call `setLocale` before the editor is created, too.
Then the editor starts with the new texts.

There is one limit. When an image is uploading, its view is made again, and the result of the upload is lost.
Thus, do not call `setLocale` while an upload is running.

If your app loads its translations when they are needed, load the texts first, then call `setLocale`:

```ts
const loaders = {
  ja: () => import('./locales/ja'),
  ko: () => import('./locales/ko'),
}

let latestRequest = 0

async function changeLanguage(lang: keyof typeof loaders) {
  const request = ++latestRequest
  const { default: locale } = await loaders[lang]()
  // The user selected another language while this one was loading.
  if (request !== latestRequest) return
  crepe.setLocale(locale)
}
```

## Check Your Translations

`CrepeLocale` is the type of a full locale.
If you give a full translation, use this type in place of `Partial<CrepeLocale>`:

```ts
import type { CrepeLocale } from '@milkdown/crepe'

export const ja: CrepeLocale = {
  'common.confirm': '確認',
  'placeholder.text': '入力してください...',
  // All the other keys.
}
```

TypeScript then tells you when a key is missing.
When a new version of Crepe adds a text, the build tells you to translate it.

## Feature Options

The options of a feature that set a text still work, for example `boldLabel` of the toolbar or `inputPlaceholder` of the link tooltip.
They win over the locale.

Use them when one feature needs other words:

```ts
const crepe = new Crepe({
  locale: ja,
  featureConfigs: {
    [Crepe.Feature.LinkTooltip]: {
      inputPlaceholder: 'URL を貼り付け...',
    },
  },
})
```

Set a text with the option of the feature, not with the config of its component, such as `tableBlockConfig`.
A feature writes its texts to that config, and it replaces a text that is there.

The texts of the locale are plain text. Characters such as `<` and `&` show as they are.

## The AI Feature

The [AI feature](/docs/guide/ai-feature) has built-in suggestions, such as "Improve writing" and "Translate…".
Their labels come from the locale, under the `ai.*` keys.
The prompts that go to the model stay in English, because they are for the model, not for the user.

One text has a variable. `{language}` is the name of the language:

```ts
const ja: Partial<CrepeLocale> = {
  'ai.translatingTo': '{language}に翻訳中',
  'ai.language.english': '英語',
}
```

If you change the list of suggestions with `buildAISuggestions`, it runs again at each `setLocale`.
Thus, your suggestions can also use the texts of the new language.

## Your Own Plugins

A plugin that adds a button to the UI also needs a label in the language of the editor.
Read the texts with `useCrepeLocale`:

```ts
import { useCrepeLocale } from '@milkdown/crepe'

const label = useCrepeLocale(ctx)['format.bold']
```

`useCrepeLocale` gives the texts of the editor: the English texts with the texts of `locale` over them.

## Conclusion

Localization is a part of Milkdown@7.26.
You can find all the keys and their English texts in the [API reference](/docs/api/crepe).

If you translate Crepe into your language, please share your translation with the community on [GitHub](https://github.com/Milkdown/milkdown/discussions).
I hope Crepe speaks the language of your users now.
