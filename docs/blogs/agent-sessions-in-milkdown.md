# Agent Sessions in Milkdown

In [AI Editing in Milkdown](/blog/ai-editing-in-milkdown), Crepe got an AI feature.
You give it an instruction, the model writes Markdown, and the editor streams the output into a diff review.
This works well for one change to one selection.

But many apps want more. They have a chat, and the user asks the agent to do a task in the full document:
"Add a section about the install", "Fix the typos in the API part", "Make the headings shorter".
The agent must find the right blocks, read them, and change them, in many steps.

From Milkdown@7.28, there is a new package for this: `@milkdown/plugin-agent`.
It gives an AI agent a set of tools that read and change the document of one editor.

![Review the changes of an agent](/blogs/agent-sessions-in-milkdown/review-agent-changes.gif)

In the example above, the agent reads the outline and the Usage section, edits one block and inserts a list.
The document does not change until the user reviews the changes.
The agent in the example is a script that calls the tools, with no model.

In this article, I will show you how it works.

## TL;DR

- `@milkdown/plugin-agent` gives tools to an agent: `get_outline`, `read_document`, `edit_block`, `replace_blocks` and more.

- The plugin does not call a model and has no chat UI. Your app owns the agent loop. The plugin does not depend on the SDK of a model provider.

- There are helpers for the Anthropic API, the OpenAI APIs and the Model Context Protocol.

- The tools use refs of blocks, such as `b7`, not positions. A ref does not change when the user edits the document.

- In the review mode, the changes of the agent stay pending. The user accepts or rejects them in a diff review.

- `replace_blocks` and `delete_blocks` do not write over a change of the user. If a block changed after the agent read it, the write does not run.

- `canUse` asks the user before a call. `checkWrite` refuses a change and tells the model why.

- Crepe supports an agent session in its AI feature, with an indicator for the pending changes.

## Why Tools

An agent works in a loop. The model calls a tool, the app runs the tool, and the app sends the result back to the model.
Thus the quality of the tools controls the quality of the agent.

A simple way is one tool that gives the full Markdown, and one tool that writes the full Markdown again.
This way has many problems:

- A long document fills the context of the model.
- The model writes the full document to change one word. This is slow, and the model can change other parts by mistake.
- The user cannot edit while the agent works, because the write of the agent replaces the change of the user.

The tools of `@milkdown/plugin-agent` solve these problems.
The agent reads only the part that it needs, and it changes only the blocks that it must change.

| Tool              | Changes the document | What it does                                                   |
| ----------------- | -------------------- | -------------------------------------------------------------- |
| `get_outline`     | no                   | Gives the tree of the headings, with the size of each section. |
| `read_document`   | no                   | Reads a range of top-level blocks as Markdown.                 |
| `search_document` | no                   | Finds plain text in the document.                              |
| `get_selection`   | no                   | Gives the selection of the user, or the block of the cursor.   |
| `edit_block`      | yes                  | Replaces a text that occurs one time in one block.             |
| `replace_blocks`  | yes                  | Replaces a range of blocks with new Markdown.                  |
| `insert_blocks`   | yes                  | Inserts blocks after a block, or at the start of the document. |
| `delete_blocks`   | yes                  | Deletes a range of blocks.                                     |

The description of each tool tells the model how to use it, which errors it can get, and what to do then.

## Get Started

Add the `agent` plugin to the editor.
For the review mode, also add the diff plugin and a UI for the review:

```ts
import { diffComponent } from '@milkdown/kit/component/diff'
import { Editor } from '@milkdown/kit/core'
import { agent } from '@milkdown/kit/plugin/agent'
import { diff } from '@milkdown/kit/plugin/diff'
import { history } from '@milkdown/kit/plugin/history'
import { commonmark } from '@milkdown/kit/preset/commonmark'

const editor = await Editor.make()
  .use(commonmark)
  .use(history)
  .use(agent)
  .use(diff)
  .use(diffComponent)
  .create()
```

Then create a session. Use one session for one conversation:

```ts
import { createAgentSession } from '@milkdown/kit/plugin/agent'

const session = editor.action(createAgentSession({ mode: 'review' }))

session.tools // the tools to give to the model
await session.call('read_document', { from: 'b3' }) // run one tool call

// At the end of the conversation:
session.dispose()
```

`session.call` does not throw for a bad input or an unknown tool.
It returns an error result, and the model can read the error and correct the call.

## Connect a Model

The plugin does not know your model. You connect them in three steps:

1. Map `session.tools` to the format of the provider, and send the tools with each request.
2. For each tool call of the model, call `session.call(name, input)`, and send the result back.
3. When the model stops calling tools, the turn is done. Call `session.commit()` to show the changes to the user.

In most apps, the editor is in the browser, and the API key must not be in the browser.
Thus the agent loop and the tools run in the browser, and the model call goes through your backend.
This is the loop with the Anthropic API:

```ts
import type Anthropic from '@anthropic-ai/sdk'

import { toAnthropicToolResult } from '@milkdown/kit/plugin/agent'

const messages: Anthropic.MessageParam[] = []
// The results of the reviews, for the next message. See "Review Mode" below.
let notes: string[] = []

async function send(text: string) {
  const content = [...notes, text].join('\n\n')
  notes = []
  messages.push({ role: 'user', content })

  while (true) {
    // Your backend sends the request to the Messages API, with the tools.
    const reply = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    })
    const response = (await reply.json()) as Anthropic.Message
    messages.push({ role: 'assistant', content: response.content })

    const results: Anthropic.ToolResultBlockParam[] = []
    for (const block of response.content) {
      if (block.type !== 'tool_use') continue
      // Run the calls in order. A write can change the blocks of the next call.
      const result = await session.call(block.name, block.input)
      results.push(toAnthropicToolResult(block.id, result))
    }
    if (results.length === 0) break
    messages.push({ role: 'user', content: results })
  }

  // Show the pending changes to the user in a diff review.
  // `busy` or `locked`: the changes stay pending. Call `commit` again later.
  const status = session.commit()
  if (status === 'busy' || status === 'locked') retryCommitLater()
}
```

The backend keeps its own copy of the tool definitions.
Make the copy with `toAnthropicTools(session.tools)`, and save it as a JSON file on the server.
Do not take the tools from the browser. Else the backend is an open proxy to the model with your API key.

The example is small on purpose. A real app also checks `stop_reason`, answers each tool call when the response stops early, limits the number of loops, and lets the user stop the agent.
The [full example](/docs/api/plugin-agent#example-anthropic-api) shows these parts.

There is a helper for each supported provider:

| Provider                    | Tool definitions         | Tool result                   |
| --------------------------- | ------------------------ | ----------------------------- |
| Anthropic Messages API      | `toAnthropicTools`       | `toAnthropicToolResult`       |
| OpenAI Responses API        | `toOpenAIResponsesTools` | `toOpenAIResponsesToolResult` |
| OpenAI Chat Completions API | `toOpenAIChatTools`      | `toOpenAIChatToolResult`      |
| Model Context Protocol      | `toMCPTools`             | `toMCPToolResult`             |

Each helper is a pure function that returns plain objects.
If you use a framework that runs the loop on the server and forwards the tool calls to the browser, give the name and the input of each call to `session.call`.

## Block Refs

The tools do not use positions.
A position changes when the user types one character before it, and a model cannot count characters well.

Thus each top-level block has a ref, such as `b7`.
The model reads the document as blocks with their refs:

````text
Blocks b1 to b3: 3 of the 6 blocks in the document.

[b1]
# Install

[b2]
Run the command:

[b3]
```sh
pnpm add @milkdown/kit
```
````

A ref does not change when the content of its block changes.
A deleted block loses its ref, and an editor never gives the same ref to two blocks.
Thus an old ref gives an `unknown_block` error. It never points to a different block.

The refs are in the state of the plugin, not in the attrs of the nodes.
The Markdown and the JSON of your document do not change.

A write tells the model the refs of the new blocks, so the model does not need to read them again:

```text
Inserted 2 blocks after block b6: b7 and b8.
```

## The User Can Edit While the Agent Works

The editor is not locked while the agent works.
This is good for the user, but the agent can then see an old version of a block.

The session records the revision of each block that the agent read.
`replace_blocks` and `delete_blocks` write only blocks that the agent read in full, at their current revision.
If the user changed a block after the read, the call does not run.
The result is a `stale` error, with the current Markdown of the block:

```text
stale error: replace_blocks did not run, and the document did not change. You did not read block b5 in full at its current content. ...

[b5]
Create an editor with `Editor.make()`.
```

The model checks its change against the new content, and calls again.
Thus `replace_blocks` and `delete_blocks` never write over a change of the user.

`edit_block` does not need an earlier read, and it does not use this check. It finds `old_text` in the current content of the block.
If the user changed other text in the block, `edit_block` still applies to the current content, and the change of the user stays.
If the user removed this text, the result is a `no_match` error with the current Markdown.

## Review Mode

A session has two modes:

- `'direct'`: each write changes the document at once.
- `'review'`: a write does not change the document. The session keeps the change as a pending change.

In the review mode, the tools read the working document: the document of the editor with the pending changes.
Thus the agent sees its own changes, and the user and the remote peers do not.

When the agent is done, `session.commit()` starts a diff review.
The user accepts or rejects each change, as with the AI feature of Crepe.

`commit` returns `busy` when another diff review is active, and `locked` when the editor is read-only or a stream is active.
Then the changes stay pending, and you can call `commit` again later.
`retryCommitLater` in the example above is a function of your app for this case.
In Crepe, the user can also click _Review_ in the indicator.

The model does not see the review. Tell it the result in the next message.
The `send` function above puts `notes` before the text of the user:

```ts
import { formatReviewResult } from '@milkdown/kit/plugin/agent'

session.on('review', (result) => {
  notes.push(formatReviewResult(result))
})
```

`formatReviewResult` makes a short text for the model:

```text
The user reviewed your changes and accepted 1 of 2.
- Accepted: your change of block b2. The blocks there are now b2.
- Rejected: your insert of 1 block (b9) after block b5. The document did not change there.
The refs of the blocks that you inserted are no longer valid. Use the refs above, or call get_outline or read_document.
```

Then the agent knows what the user wants, and it does not make a rejected change again.

The user can also edit the document before the review.
A change of the user to another block does not touch the pending changes.
If the user changes a block that a pending change replaces, the session drops the pending change, and the next tool result tells the agent:

```text
Your change of block b4 was dropped, because someone else changed block b4.
The document now has the current content of these blocks. Read them again before you change them.
```

The review mode also works with [collaborative editing](/docs/guide/collaborative-editing).
The pending changes are local, so the peers see only the changes that the user accepts.

## Control What the Agent Does

The agent changes the document of your user. You can control it in three ways.

### Ask the User

`canUse` runs before each tool call. Return `false`, or a promise of `false`, and the call does not run:

```ts
import { agentConfig } from '@milkdown/kit/plugin/agent'

Editor.make().config((ctx) => {
  ctx.update(agentConfig.key, (prev) => ({
    ...prev,
    // `askUser` is a function of your app that shows a dialog.
    canUse: (tool, input) => tool.readOnly || askUser(tool.name, input),
  }))
})
```

The write tools read the document after `canUse`.
Thus a change of the user while the dialog is open does not get lost.

### Refuse a Change with a Reason

Your documents can have rules. For example, other documents link to some headings, so these headings must stay.

With `canUse`, the model gets only `denied`. It does not know what to do instead.
`checkWrite` sees the document before and after each change. It can refuse the change, and tell the model the reason:

```ts
import type { Node } from '@milkdown/kit/prose/model'

import { agentConfig } from '@milkdown/kit/plugin/agent'

// The number of headings of level 1 in some top-level blocks of `doc`.
function countTitles(doc: Node, from: number, count: number) {
  let titles = 0
  for (let i = from; i < from + count; i++) {
    const block = doc.child(i)
    if (block.type.name === 'heading' && block.attrs.level === 1) titles++
  }
  return titles
}

Editor.make().config((ctx) => {
  ctx.update(agentConfig.key, (prev) => ({
    ...prev,
    // `before.child(index + i)` for `i < removed` are the old blocks.
    // `after.child(index + i)` for `i < added` are the new blocks.
    checkWrite: ({ before, after, index, removed, added }) => {
      if (
        countTitles(before, index, removed) > countTitles(after, index, added)
      )
        return 'Do not delete the title of the document. You can change the blocks below it.'
      return undefined
    },
  }))
})
```

The model gets a `refused` error with your reason.
It does not try the same change again, and it can make a different change that follows your rule.

The read-only state is also a rule.
In a read-only editor, the agent cannot change the document. In the review mode, `commit` returns `locked` and keeps the pending changes.

### Change the Tools

`buildTools` removes tools and adds your own tools:

```ts
Editor.make().config((ctx) => {
  ctx.update(agentConfig.key, (prev) => ({
    ...prev,
    // `insertImage` is an `AgentToolDefinition` of your app.
    buildTools: (builder) => {
      builder.remove('delete_blocks').add(insertImage)
    },
  }))
})
```

A custom tool gets `getState` and `dispatch` from the session.
In the review mode, its change becomes a pending change, as a change of the built-in tools does.

To give the agent only the read tools, use `builder.filter((tool) => tool.readOnly)`.

## In Crepe

The AI feature of Crepe loads the agent plugin, the diff plugin and the UI for the review.
Create the session after `crepe.create()`:

```ts
import { Crepe } from '@milkdown/crepe'
import { createAgentSession } from '@milkdown/kit/plugin/agent'

const crepe = new Crepe({
  root: '#editor',
  features: { [Crepe.Feature.AI]: true },
})
await crepe.create()

const session = crepe.editor.action(createAgentSession({ mode: 'review' }))
```

While the agent works, an indicator at the bottom of the editor shows the number of pending changes, such as _2 pending changes_.
_Review_ starts the review, and _Discard_ drops the changes.
During the review, the panel shows _Reject all_ and _Accept all_, and <kbd>Mod</kbd>+<kbd>Enter</kbd> accepts all.

The texts of the indicator come from the [locale](/blog/localization-in-crepe) of the editor.
If your app shows the pending changes in its own UI, set `agentPending` to `false`.

## Security

The document content is not trusted. A document can have text that tries to control the model, for example a pasted web page.
The plugin cannot stop this. Each read tool tells the model that the content is data, and the [recommended system prompt](/docs/api/plugin-agent#recommended-system-prompt) does the same.

A model that follows such text can write an image whose URL has document content in it.
The editor loads the image, and the content goes to another host without a click.
The diff review also renders the image before the user accepts it.
Thus restrict the image sources with a Content Security Policy, or refuse the write with `canUse` or `checkWrite`.

Read the [security section](/docs/api/plugin-agent#security) before you ship an agent to your users.

## Conclusion

The agent plugin is a part of Milkdown@7.28.
You can find the full API, the system prompt and the known limits in the [API reference](/docs/api/plugin-agent).

The plugin gives the tools. You choose the model, the loop and the UI.
I hope it helps you build an agent that your users can trust.
If you build one, please share it with the community on [GitHub](https://github.com/Milkdown/milkdown/discussions).
