import type { Crepe } from '@milkdown/crepe'
import type { AgentSession, AgentToolResult } from '@milkdown/kit/plugin/agent'

import { editorViewCtx } from '@milkdown/kit/core'
import {
  createAgentSession,
  formatReviewResult,
  getBlockRefs,
} from '@milkdown/kit/plugin/agent'
import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

import { disposeSymbol } from '@/di/polyfill'

export const agentDemoDoc = `
# Launch notes

Milkdown 7.28 adds agent sessions. An agent can now reads and changes the document with tools.

## What changed

The agent works on blocks, not on positions. Each change wait for the review of the user.

## Next steps

Write the blog post.
`.trim()

export const agentDemoRequest =
  'Fix the typos, and add a checklist for the launch.'

const checklist = `- [ ] Publish the release on npm
- [ ] Post the blog
- [ ] Update the docs`

export type AgentDemoEntryData =
  | { kind: 'user'; text: string }
  | { kind: 'agent'; text: string }
  | { kind: 'tool'; name: string; input: unknown; result: AgentToolResult }
  | { kind: 'review'; text: string }

export type AgentDemoEntry = AgentDemoEntryData & { id: number }

export type AgentDemoStatus = 'idle' | 'running' | 'pending' | 'done'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Each line of a search result starts with the marker of a block, such as
// `[b7] match "…"`. The match and its context are JSON strings, thus text of
// the document cannot start a line.
const hitRef = (content: string) => content.match(/^\[(b\d+)\] match /m)?.[1]

/// The state of the agent demo on the home page. It runs a scripted agent
/// against the Crepe editor that the demo connects.
export class AgentDemoService {
  readonly store: JotaiStoreProvider['store']
  /// Increases on each reset. The demo makes a new editor for each value.
  readonly versionAtom = atom(0)
  /// If the connected editor is created.
  readonly readyAtom = atom(false)
  readonly statusAtom = atom<AgentDemoStatus>('idle')
  readonly entriesAtom = atom<AgentDemoEntry[]>([])

  private crepe: Crepe | null = null
  private session: AgentSession | null = null
  /// Increases to stop the running script.
  private runId = 0
  private nextEntryId = 0
  private teardown: (() => void) | null = null

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  /// Client only. Connects the editor of the demo. `created` is the result of
  /// `crepe.create()`. Call the result before the editor is destroyed: it
  /// stops a running script and drops its pending changes.
  connect(crepe: Crepe, created: Promise<unknown>): () => void {
    this.teardown?.()
    this.crepe = crepe
    this.store.set(this.readyAtom, false)
    let alive = true
    created.then(() => {
      if (alive) this.store.set(this.readyAtom, true)
    })

    const teardown = () => {
      alive = false
      this.stop()
      if (this.crepe === crepe) this.crepe = null
      if (this.teardown === teardown) this.teardown = null
    }
    this.teardown = teardown
    return teardown
  }

  /// Clears the chat and asks the demo for a new editor.
  reset() {
    this.store.set(this.entriesAtom, [])
    this.store.set(this.statusAtom, 'idle')
    this.store.set(this.versionAtom, (v) => v + 1)
  }

  /// Runs the scripted agent once.
  async run() {
    const crepe = this.crepe
    if (!crepe || this.store.get(this.statusAtom) !== 'idle') return
    const id = ++this.runId
    const stopped = () => this.runId !== id

    const session = crepe.editor.action(createAgentSession({ mode: 'review' }))
    this.session = session
    session.on('review', (result) => {
      if (stopped()) return
      this.add({ kind: 'review', text: formatReviewResult(result) })
      this.setStatus('done')
    })

    // Runs one tool call and shows it. Throws when the script stops, or when
    // the call fails, so that the script does not continue with a bad result.
    const call = async (name: string, input: Record<string, unknown>) => {
      await wait(700)
      if (stopped()) throw new Error('stopped')
      const result = await session.call(name, input)
      if (stopped()) throw new Error('stopped')
      this.add({ kind: 'tool', name, input, result })
      if (!result.ok) throw new Error(result.error.code)
      return result.content
    }

    // Finds the block of a typo, then fixes it.
    const fix = async (old_text: string, new_text: string) => {
      const block = hitRef(await call('search_document', { query: old_text }))
      if (block) await call('edit_block', { block, old_text, new_text })
    }

    this.setStatus('running')
    this.store.set(this.entriesAtom, [])
    this.add({ kind: 'user', text: agentDemoRequest })
    try {
      await wait(500)
      if (stopped()) return
      this.add({ kind: 'agent', text: 'I will read the document first.' })
      await call('get_outline', {})
      await call('read_document', {})
      await fix('can now reads and changes', 'can now read and change')
      await fix('change wait', 'change waits')
      // The ref of the last block, from the block refs of the editor.
      const after = crepe.editor.action(
        (ctx) => getBlockRefs(ctx.get(editorViewCtx).state).at(-1)?.ref
      )
      if (after) await call('insert_blocks', { after, markdown: checklist })
      await wait(500)
    } catch {
      if (stopped()) return
      session.discard()
      this.add({
        kind: 'agent',
        text: 'A tool call failed, so I stopped and dropped my changes.',
      })
      this.setStatus('done')
      return
    }
    if (stopped()) return

    const commit = session.commit()
    if (commit.status === 'review') {
      this.add({
        kind: 'agent',
        text: 'Done. Review my changes in the editor: accept or reject each one.',
      })
      this.setStatus('pending')
      return
    }
    session.discard()
    this.add({
      kind: 'agent',
      text:
        commit.status === 'empty'
          ? 'I did not find a change to make.'
          : 'The editor cannot show a review now. Start again to retry.',
    })
    this.setStatus('done')
  }

  private stop() {
    this.runId++
    this.session?.dispose()
    this.session = null
  }

  private setStatus(status: AgentDemoStatus) {
    this.store.set(this.statusAtom, status)
  }

  private add(data: AgentDemoEntryData) {
    const entry = { ...data, id: this.nextEntryId++ }
    this.store.set(this.entriesAtom, (prev) => [...prev, entry])
  }

  [disposeSymbol]() {
    this.teardown?.()
  }
}
