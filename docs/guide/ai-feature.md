# AI Feature

Crepe 7.21 ships a first-class AI editing experience as an opt-in feature of the Crepe editor. It bundles a toolbar entry, an instruction palette with built-in suggestions, an inline streaming indicator, and a diff accept/reject panel — all wired up behind a single `provider` callback that yields markdown tokens.

## Overview

---

- 🤖 **Bring your own provider**: any `AsyncIterable<string>` of markdown chunks works.
- 🔌 **Built-in providers**: factory functions for OpenAI Chat Completions and the Anthropic Messages API.
- ✨ **Instruction palette**: search box, free-text prompts, and pre-populated suggestions (Improve writing, Fix grammar, Make shorter / longer, Change tone, Translate).
- 🌊 **Live streaming**: the output shows in real time with an inline status pill.
- 🔍 **Diff review**: when streaming ends, users can accept, reject, or retry each changed block.
- 🧑‍💻 **Agent sessions**: give a model tools that read and change the document, and let the user review the changes. See [Agent Sessions](#agent-sessions).
- 🚫 **Disabled by default**: the AI feature is opt-in — you must enable `CrepeFeature.AI` and provide a `provider`.

The feature lives in `@milkdown/crepe/feature/ai`. Under the hood it composes the lower-level `@milkdown/plugin-streaming`, `@milkdown/plugin-diff` and `@milkdown/plugin-agent` plugins, so manual streaming or diff-only setups remain possible without enabling AI.

## Quick Start with a Built-in Provider

---

### OpenAI

Use `createOpenAIProvider` to talk to any OpenAI-compatible Chat Completions endpoint.

```typescript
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
        // Route through your backend so the key never reaches the browser.
        baseURL: 'https://your-app.example.com/openai-proxy',
        model: 'gpt-4o-mini',
      }),
    },
  },
})

await crepe.create()
```

By default the provider hits `https://api.openai.com/v1/chat/completions` with `stream: true`. Override `baseURL` to point at your own proxy, or pass extra headers via `headers` (e.g. session tokens). You can also forward additional request fields through `body`:

```typescript
createOpenAIProvider({
  model: 'gpt-4o-mini',
  baseURL: 'https://your-app.example.com/openai-proxy',
  body: { temperature: 0.4, top_p: 0.95 },
})
```

### Anthropic

`createAnthropicProvider` calls Anthropic's `/v1/messages` streaming endpoint. Anthropic requires `max_tokens`, so the factory defaults it to `4096`:

```typescript
import { createAnthropicProvider } from '@milkdown/crepe/llm-providers/anthropic'

const provider = createAnthropicProvider({
  baseURL: 'https://your-app.example.com/anthropic-proxy',
  model: 'claude-sonnet-4-5',
  maxTokens: 4096,
  // anthropicVersion defaults to '2023-06-01'.
})
```

Both factories share a small common config (`apiKey`, `baseURL`, `headers`, `model`, `systemPrompt`, `dangerouslyAllowBrowser`) plus a few provider-specific knobs. See the [Crepe API reference](/docs/api/crepe) for the full type definitions.

## UI Surfaces

---

### Toolbar button

The AI button appears in the selection toolbar's function group whenever a `provider` is configured. Clicking it opens the instruction palette. The icon is overridable at the feature level via `aiIcon`, or per-toolbar via the Toolbar feature's own `aiIcon`.

### Instruction palette

The palette is the main entry point. It contains:

- A search/filter input — placeholder configurable via `instructionPlaceholder`.
- A **Suggestions** section with the built-in items.
- A **Send as prompt** entry for free-text instructions ("Ask AI: …").
- A round submit button (its accessible name is set via `submitButtonLabel`).

The built-in suggestions include:

- **Improve writing** — preserves the original meaning.
- **Fix grammar & spelling**.
- **Make shorter** / **Make longer**.
- **Change tone…** submenu — Professional, Casual, Confident, Friendly, Direct, Formal.
- **Translate…** submenu — English, Chinese (Simplified), Japanese, Korean, Spanish, French, German.

Every label exposed in the palette is configurable: `suggestionsHeaderLabel`, `sendAsPromptHeaderLabel`, `sendAsPromptLabel`, `listboxLabel`. Icons can be swapped via `sendIcon`, `sendPromptIcon`, `enterKeyIcon`, `chevronLeftIcon`, `chevronRightIcon`.

### Streaming indicator

While the provider is yielding chunks, an inline pill is rendered at the insertion point. It shows:

- A small spinner.
- An active-form label such as **Improving writing** or **Translating to Japanese**. When `runAICmd` is invoked without a `label`, the indicator falls back to `streamingIndicator.fallbackLabel` (default `"Generating"`).
- A keyboard hint `streamingIndicator.cancelHint` (default `"Esc to cancel"`).

### Diff actions panel

With `mode: 'review'` (the default), the output shows as a diff review that grows while the provider streams. When the stream ends, the user can use the three actions of the floating panel at the bottom of the editor:

- **Retry** — re-runs the same instruction on the original text range.
- **Reject all** — discards every pending diff block.
- **Accept all** — applies every pending diff block. Also bound to <kbd>Mod</kbd>+<kbd>Enter</kbd>.

All three labels and icons are configurable via `diffActions`:

```typescript
{
  diffActions: {
    retryLabel: 'Try again',
    rejectAllLabel: 'Discard',
    acceptAllLabel: 'Apply all',
    modSymbol: 'Ctrl', // override the auto-detected ⌘ glyph
  },
}
```

The panel is only shown for diffs created by AI sessions, so it does not appear when the diff plugin is started manually via `startDiffReviewCmd`.

## Customizing Suggestions

---

Pass `buildAISuggestions` to mutate the suggestion list. The builder is pre-populated with the defaults, so you can add to, remove, or replace any of them — or call `builder.clear()` first and rebuild from scratch.

```typescript
import type { AISuggestionsBuilder } from '@milkdown/crepe/feature/ai'

const config = {
  provider: /* … */,
  buildAISuggestions: (builder: AISuggestionsBuilder) => {
    // Remove a default item by id.
    builder.removeItem('grammar')

    // Add a custom item.
    builder.addItem('summarize', {
      icon: '<svg viewBox="0 0 24 24">…</svg>',
      label: 'Summarize',
      streamingLabel: 'Summarizing',
      prompt: 'Summarize this in one short paragraph.',
    })

    // Mutate an existing submenu (Translate / Tone).
    builder.getSubmenu('translate')?.addItem('portuguese', {
      icon: '<svg viewBox="0 0 24 24">…</svg>',
      label: 'Portuguese',
      streamingLabel: 'Translating to Portuguese',
      prompt: 'Translate this to Portuguese.',
    })
  },
}
```

The `AISuggestionItem` shape is `{ icon, label, streamingLabel?, prompt }`. `prompt` is what gets sent to the provider as the user instruction; `streamingLabel` is the active-form text shown in the streaming indicator while that suggestion runs.

To add a brand-new submenu:

```typescript
builder.addSubmenu(
  'rewrite',
  {
    icon: '<svg viewBox="0 0 24 24">…</svg>',
    label: 'Rewrite as…',
    title: 'Rewrite',
    searchPlaceholder: 'Search formats…',
  },
  (sub) => {
    sub
      .addItem('headline', {
        icon: '<svg viewBox="0 0 24 24">…</svg>',
        label: 'Headline',
        streamingLabel: 'Rewriting as headline',
        prompt: 'Rewrite this as a punchy headline.',
      })
      .addItem('bullets', {
        icon: '<svg viewBox="0 0 24 24">…</svg>',
        label: 'Bullet list',
        streamingLabel: 'Converting to bullets',
        prompt: 'Rewrite this as a bullet list of key points.',
      })
  }
)
```

## Building a Custom Provider

---

A provider is just an async generator that yields markdown chunks:

```typescript
import type { AIProvider } from '@milkdown/crepe/feature/ai'

const customProvider: AIProvider = async function* (context, signal) {
  const response = await fetch('/api/ai', {
    method: 'POST',
    body: JSON.stringify(context),
    signal, // forward the abort signal so cancellation works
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

The provider is called with two arguments:

- `context: AIPromptContext` — `{ document, selection, instruction }`, all serialized as markdown. `selection` is empty when the user has no text selected (the AI is generating, not rewriting).
- `signal: AbortSignal` — fires when the user clicks **Cancel** or hits <kbd>Esc</kbd>. Always forward it to `fetch` and stop yielding once it aborts.

Yield raw markdown — the streaming plugin parses chunks back into ProseMirror nodes. Do **not** wrap output in fenced code blocks (the built-in providers' default system prompt already enforces this).

If you need to send something other than the full document (e.g. only the surrounding paragraph, or a project-scoped context window), override `buildContext`:

```typescript
import type { AIFeatureConfig } from '@milkdown/crepe/feature/ai'

const config: AIFeatureConfig = {
  provider: customProvider,
  buildContext: (ctx, instruction) => ({
    document: shortenedDocument(ctx),
    selection: currentSelectionMarkdown(ctx),
    instruction,
  }),
}
```

## Streaming and Diff Review Flow

---

The AI feature wires together the streaming and diff plugins so most users never need to touch them directly. The high-level flow:

1. **Trigger** — the user picks a suggestion or types a prompt. The toolbar dispatches `runAICmd({ instruction, label })`.
2. **Insertion mode auto-selected** — if the selection is non-empty, streamed output replaces it; otherwise it is inserted at the cursor.
3. **Stream** — the chunks of the provider show as a diff review that grows. The document does not change, so in a collaborative editor the peers do not see the output.
4. **End** — when the generator returns, the buttons of the review become active.
5. **Review** — the user accepts, rejects, or retries each block from the floating diff actions panel.

Set `mode: 'direct'` if you want the output to go into the document while it streams, without a review step — useful for high-trust workflows where the AI is acting as a typing aid rather than as an editor.

You can also drive the feature programmatically:

```typescript
import { runAICmd, abortAICmd } from '@milkdown/crepe/feature/ai'
import { callCommand } from '@milkdown/kit/utils'

// Start a session.
crepe.editor.action(
  callCommand(runAICmd.key, {
    instruction: 'Summarize this in two sentences.',
    label: 'Summarizing',
  })
)

// Cancel it.
crepe.editor.action(callCommand(abortAICmd.key, { keep: true }))
```

`runAICmd` returns `false` if there is no provider, an AI session is already running, streaming/diff review is already active, or the editor is read-only. `abortAICmd`'s `keep` option mirrors the streaming plugin: `true` leaves the already-streamed text in place, `false` rolls it back.

## Error Handling

---

Provide an `onError` callback to surface failures. The feature emits two error codes:

- `aiProviderError` — the provider threw or the upstream API returned a non-2xx status.
- `aiBuildContextError` — `buildContext` threw while assembling the prompt.

```typescript
import type { MilkdownError } from '@milkdown/kit/exception'

const config = {
  provider: /* … */,
  onError: (error: MilkdownError) => {
    if (error.code === 'aiProviderError') {
      toast.error('AI request failed. Please try again.')
    } else {
      toast.error('Could not assemble the prompt context.')
    }
    console.error(error)
  },
}
```

When the provider throws, the streaming indicator is cleared and any partial output rolled back, so the document is left in a consistent state.

Provide an `onAbort` callback to know when a running session stops before its normal end. It gets one of these reasons:

- `'user'` — `abortAICmd` stopped the session, for example when the user pressed <kbd>Esc</kbd>.
- `'readonly'` — the editor became read-only while the session ran.
- `'stream'` — your code ended the stream of the session, for example with `endStreamingCmd`, or a change of a peer conflicted with the output, while the provider still ran.

```typescript
const config = {
  provider: /* … */,
  onAbort: (reason: 'user' | 'readonly' | 'stream') => {
    // Called after the abort is complete.
  },
}
```

`onAbort` is not called at the normal end of a run, for a provider error, or when the editor is destroyed.

## Read-Only Editors

---

The AI flow does not change a read-only editor, for example after `crepe.setReadonly(true)`:

- The toolbar does not show the AI button, and the instruction palette does not open.
- `runAICmd` returns `false` and does not call the provider.
- A session that runs when the editor becomes read-only stops. The document goes back to its state before the session, and `onAbort` gets `'readonly'`.
- In an open diff review, **Accept all** and the **Accept** button of each change are disabled. **Reject** stays enabled, because a reject does not change the document.

When the editor is editable again, the AI flow works again.

## Agent Sessions

---

The AI feature above rewrites one selection with one prompt. An agent session lets a model work on the whole document: it gives the model tools that read and change the document, such as `read_document`, `search_document`, `edit_block` and `replace_blocks`. The tools come from [`@milkdown/plugin-agent`](/docs/api/plugin-agent), which the AI feature loads.

Your app owns the model call, the agent loop and the chat UI. Crepe shows the changes of the agent and lets the user accept or reject them.

Create the session after `crepe.create()`. Use the `'review'` mode, so that the user reviews the changes of the agent:

```typescript
import { Crepe } from '@milkdown/crepe'
import { createAgentSession } from '@milkdown/kit/plugin/agent'

const crepe = new Crepe({
  root: '#editor',
  features: { [Crepe.Feature.AI]: true },
  featureConfigs: {
    [Crepe.Feature.AI]: {
      agentPending: { reviewLabel: 'Show changes' },
    },
  },
})
await crepe.create()

const session = crepe.editor.action(createAgentSession({ mode: 'review' }))
```

Then run the agent loop:

1. Map `session.tools` to the tool format of your model provider. `@milkdown/kit/plugin/agent` has helpers for the Anthropic Messages API, the OpenAI Responses and Chat Completions APIs, and the Model Context Protocol, such as `toAnthropicTools` and `toAnthropicToolResult`.
2. For each tool call of the model, call `await session.call(name, input)`, and send the result back to the model. Run the tool calls of one response one after the other.
3. When the model stops calling tools, call `session.commit()` to show the changes to the user. It returns a status. `review` starts the review, and `empty` tells that there is no pending change. With `locked` or `busy`, the pending changes stay: the editor is read-only, a stream is active, or another review is active. Call `commit` again later, for example when the editor is editable again.
4. Call `session.dispose()` at the end of the conversation, after the review ends. `dispose` drops the pending changes. During a review, it sends no `review` event.

Keep the API key on your backend. The agent loop and the tools run in the browser, and the model call goes through your backend. See [Connect a Model](/docs/api/plugin-agent) for a full example with the Anthropic API.

What the user sees:

1. **While the agent works**, the document does not change. A floating indicator at the bottom of the editor shows the number of pending changes, such as _2 pending changes_. **Review** calls `session.commit()`, and **Discard** calls `session.discard()`.
2. **During the review**, the editor shows the diff of the changes, and the diff actions panel shows **Reject all** and **Accept all**. **Retry** does not show, because your app owns the agent loop. While the review is active, each tool call returns an `editor_locked` error.
3. **When the review ends**, the session emits `review`. Use `formatReviewResult` to tell the model which changes the user accepted:

```typescript
import { formatReviewResult } from '@milkdown/kit/plugin/agent'

const notes: string[] = []
session.on('review', (result) => {
  // Add this text to the next message to the model.
  notes.push(formatReviewResult(result))
})
```

Set `agentPending` to `false` when your app shows the pending changes in its own UI. The default texts of the indicator come from the `locale` of the editor: `ai.pendingChange`, `ai.pendingChanges`, `ai.pendingChangesGroup`, `ai.review` and `ai.discard`.

To use the tools without Crepe, add `agent` from `@milkdown/kit/plugin/agent` to your editor. See [@milkdown/plugin-agent](/docs/api/plugin-agent) for the tools, the block refs, the direct mode and custom tools.

## Browser Safety

---

Both built-in providers refuse to send an `apiKey` directly from the browser by default. The recommended pattern is to deploy a thin server proxy and point `baseURL` at it, letting the proxy inject the secret server-side:

```typescript
createOpenAIProvider({
  baseURL: 'https://your-app.example.com/openai-proxy',
  model: 'gpt-4o-mini',
  // no apiKey — the proxy adds Authorization itself
  headers: { 'x-session-token': sessionToken },
})
```

If you really need direct browser → provider calls (desktop apps, internal tools, or BYOK setups where each user supplies their own key), opt in explicitly:

```typescript
createOpenAIProvider({
  apiKey: userSuppliedKey,
  model: 'gpt-4o-mini',
  dangerouslyAllowBrowser: true,
})
```

Setting `dangerouslyAllowBrowser: true` is an explicit acknowledgement that the API key will be visible to anyone inspecting network traffic. Do not enable it for end-user web apps where keys are shared across users.

## API Reference

---

- [Crepe API reference](/docs/api/crepe) — the full `AIFeatureConfig` interface, all label and icon options, and provider config shapes.
- [`@milkdown/plugin-streaming`](/docs/api/plugin-streaming) — lower-level streaming commands (`startStreamingCmd`, `pushChunkCmd`, `endStreamingCmd`, `abortStreamingCmd`) used by `CrepeFeature.AI` under the hood.
- [`@milkdown/plugin-diff`](/docs/api/plugin-diff) — lower-level diff commands (`startDiffReviewCmd`, `acceptDiffChunkCmd`, `rejectDiffChunkCmd`) used by the diff review step.
- [`@milkdown/plugin-agent`](/docs/api/plugin-agent) — the agent session, its tools and the helpers for each model provider.
