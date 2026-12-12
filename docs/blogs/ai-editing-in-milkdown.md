# AI Editing in Milkdown

In 2023, I wrote [Build Your Own Milkdown Copilot](/blog/build-your-own-milkdown-copilot).
In that article, we made a small plugin that showed a hint from OpenAI.
You had to write the backend, the plugin and the UI yourself.

After that, many users asked for more.
They want AI to change the text that is already in the document.
They also want to see each change before they accept it.

From Milkdown@7.21, Crepe has an AI feature that does this work for you.
Here is the result.

![Improve writing with AI](/blogs/ai-editing-in-milkdown/improve-writing.gif)

I will show you how to use it and how it works.

## TL;DR

- AI is a feature of Crepe. It is disabled by default.

- A provider is an async generator that gives markdown to the editor.

- Crepe has built-in providers for OpenAI and Anthropic.

- The editor shows the output while the model writes it.

- Users accept or reject the changes in a diff review.

- Two new plugins do the work: the streaming plugin and the diff plugin. You can use them without Crepe.

## Get Started

To enable the feature, set `CrepeFeature.AI` to `true` and give a provider to it.

```ts
import { Crepe, CrepeFeature } from '@milkdown/crepe'
import { createOpenAIProvider } from '@milkdown/crepe/llm-providers/openai'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'

const crepe = new Crepe({
  root: '#app',
  features: {
    [CrepeFeature.AI]: true,
  },
  featureConfigs: {
    [CrepeFeature.AI]: {
      provider: createOpenAIProvider({
        // The proxy on your server adds the API key.
        baseURL: 'https://your-app.example.com/openai-proxy',
        model: 'gpt-4o-mini',
      }),
    },
  },
})

await crepe.create()
```

Now select some text in the editor. The toolbar shows an AI button.
Click the button to open the instruction palette.

The palette has a list of suggestions:

- Improve writing.
- Fix grammar and spelling.
- Make shorter or make longer.
- Change tone.
- Translate.

You can also type your own instruction and send it as a prompt.

Some suggestions open a submenu. For example, **Translate** shows a list of languages.

![Translate with AI](/blogs/ai-editing-in-milkdown/translate.gif)

If you use Anthropic, you only change the provider.

```ts
import { createAnthropicProvider } from '@milkdown/crepe/llm-providers/anthropic'

const provider = createAnthropicProvider({
  baseURL: 'https://your-app.example.com/anthropic-proxy',
  model: 'claude-sonnet-5-5',
})
```

## Keep Your API Key Safe

**By default, the built-in providers do not send an `apiKey` from the browser.**
Each person who looks at the network traffic can read a key that is in the browser.

Thus, I recommend a small proxy on your server.
Set `baseURL` to the address of the proxy. The proxy adds the key to each request.

For a desktop application or an internal tool, you can send the key from the browser.
You must tell the provider that you know the risk.

```ts
createOpenAIProvider({
  apiKey: userSuppliedKey,
  model: 'gpt-4o-mini',
  dangerouslyAllowBrowser: true,
})
```

Do not use this option in a public web application where the users share one key.

## How It Works

The AI feature uses two new plugins:

- `@milkdown/kit/plugin/streaming` puts markdown into the editor, chunk by chunk.
- `@milkdown/kit/plugin/diff` shows the changes between two documents. The user can accept or reject them.

When a user starts an instruction, these steps occur:

1. Crepe makes the context. The context has the document, the selection and the instruction. Each of them is markdown.
2. Crepe calls the provider with the context.
3. The streaming plugin writes each chunk into the editor.
4. When the provider stops, the diff review starts.
5. The user accepts the changes, rejects them, or tries again.

The selection sets where the output goes.
If there is a selection, the output replaces it.
If there is no selection, the editor puts the output at the cursor.

During the stream, a small label shows what the AI does. For example: **Improving writing**.
The user can push `Esc` to cancel.
If the provider throws an error, the editor removes the partial output.

In the diff review, the editor shows the old text in red and the new text in green.
Each changed block has an **Accept** button and a **Reject** button.
A panel at the bottom of the editor has three more buttons:

- **Retry** sends the same instruction again.
- **Reject all** removes all the changes.
- **Accept all** applies all the changes. You can also push `Mod` + `Enter`.

If you do not want a review, set `diffReviewOnEnd` to `false`.
Then the editor keeps the output when the stream stops.

## Build Your Own Provider

The built-in providers are only helpers.
A provider is an async generator that gives chunks of markdown.
You can write one for a different model or for your own backend.

```ts
import type { AIProvider } from '@milkdown/crepe/feature/ai'

const customProvider: AIProvider = async function* (context, signal) {
  const response = await fetch('/api/ai', {
    method: 'POST',
    body: JSON.stringify(context),
    // Pass the signal to make sure that the user can cancel.
    signal,
  })
  if (!response.ok || !response.body) throw new Error('AI request failed')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  while (true) {
    const { done, value } = await reader.read()
    if (done || signal.aborted) return
    yield decoder.decode(value, { stream: true })
  }
}
```

The editor calls the provider with two parameters:

- `context` has the fields `document`, `selection` and `instruction`. The `selection` is empty when the user did not select text.
- `signal` is an `AbortSignal`. It aborts when the user cancels.

Give raw markdown to the editor. Do not put the output in a fenced code block.
The streaming plugin changes the chunks into ProseMirror nodes.

Compare this function with the plugin in the 2023 article.
The key handler, the hint widget and the parser code are not necessary now.
You write only the function that gets the text.

## Add Your Own Suggestions

The suggestion list is a builder that already has the default items.
You can add an item, remove an item, or add an item to a submenu.

```ts
import type { AISuggestionsBuilder } from '@milkdown/crepe/feature/ai'

const config = {
  provider: customProvider,
  buildAISuggestions: (builder: AISuggestionsBuilder) => {
    // Remove a default item by its id.
    builder.removeItem('grammar')

    // Add an item.
    builder.addItem('summarize', {
      icon: '<svg viewBox="0 0 24 24">…</svg>',
      label: 'Summarize',
      streamingLabel: 'Summarizing',
      prompt: 'Summarize this in one short paragraph.',
    })

    // Add an item to the translate submenu.
    builder.getSubmenu('translate')?.addItem('portuguese', {
      icon: '<svg viewBox="0 0 24 24">…</svg>',
      label: 'Portuguese',
      streamingLabel: 'Translating to Portuguese',
      prompt: 'Translate this to Portuguese.',
    })
  },
}
```

The `prompt` is the instruction that the provider gets.
The `streamingLabel` is the text that the label shows during the stream.

## Start AI from Your Code

The toolbar is not the only way to start an instruction.
You can also call the commands from your code.

```ts
import { runAICmd, abortAICmd } from '@milkdown/crepe/feature/ai'
import { callCommand } from '@milkdown/kit/utils'

// Start an instruction.
crepe.editor.action(
  callCommand(runAICmd.key, {
    instruction: 'Summarize this in two sentences.',
    label: 'Summarizing',
  })
)

// Cancel it and keep the text that is already in the editor.
crepe.editor.action(callCommand(abortAICmd.key, { keep: true }))
```

With these commands, you can connect the AI feature to your own button, menu or shortcut.

## Conclusion

In this article, I showed you the new AI feature of Crepe.
You give a provider to it, and the editor does the stream and the diff review.

You can find all the options in the [AI feature guide](/docs/guide/ai-feature).
If you do not use Crepe, read the API of the [streaming plugin](/docs/api/plugin-streaming) and the [diff plugin](/docs/api/plugin-diff).
I hope you enjoy it.
