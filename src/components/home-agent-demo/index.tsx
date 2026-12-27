import type { AgentSession, AgentToolResult } from '@milkdown/kit/plugin/agent'

import { Crepe } from '@milkdown/crepe'
import {
  createAgentSession,
  formatReviewResult,
} from '@milkdown/kit/plugin/agent'
import clsx from 'clsx'
import {
  FC,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

const initialDoc = `
# Launch notes

Milkdown 7.28 adds agent sessions. An agent can now reads and changes the document with tools.

## What changed

The agent works on blocks, not on positions. Each change wait for the review of the user.

## Next steps

Write the blog post.
`.trim()

const request = 'Fix the typos, and add a checklist for the launch.'

const checklist = `- [ ] Publish the release on npm
- [ ] Post the blog
- [ ] Update the docs`

type EntryData =
  | { kind: 'user'; text: string }
  | { kind: 'agent'; text: string }
  | { kind: 'tool'; name: string; input: unknown; result: AgentToolResult }
  | { kind: 'review'; text: string }

type Entry = EntryData & { id: number }

let nextId = 0
const toEntry = (data: EntryData): Entry => ({ ...data, id: nextId++ })

type Status = 'idle' | 'running' | 'pending' | 'done'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const firstRef = (result: AgentToolResult) =>
  result.ok ? result.content.match(/\[(b\d+)\]/)?.[1] : undefined

const lastRef = (result: AgentToolResult) =>
  result.ok
    ? [...result.content.matchAll(/\[(b\d+)\]/g)].at(-1)?.[1]
    : undefined

const summary = (result: AgentToolResult) =>
  result.ok
    ? (result.content.split('\n').find((line) => line.trim()) ?? '')
    : `${result.error.code}: ${result.error.message.split('\n')[0]}`

const EntryView: FC<{ entry: Entry }> = ({ entry }) => {
  if (entry.kind === 'user')
    return (
      <div className="bg-nord-primary text-nord-foreground ml-8 self-end rounded-2xl rounded-br-sm px-3 py-2 text-sm">
        {entry.text}
      </div>
    )
  if (entry.kind === 'agent')
    return (
      <div className="dark:bg-nord3 mr-8 self-start rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-2 text-sm">
        {entry.text}
      </div>
    )
  if (entry.kind === 'review')
    return (
      <div className="border-nord-primary/40 rounded-xl border border-dashed px-3 py-2 text-xs">
        <div className="text-nord-primary mb-1 font-semibold">
          The agent gets your decision
        </div>
        <pre className="font-mono whitespace-pre-wrap opacity-80">
          {entry.text}
        </pre>
      </div>
    )
  return (
    <div className="border-nord-outline dark:border-nord-outline-dark rounded-xl border px-3 py-2 font-mono text-xs">
      <div className="flex items-center gap-2">
        <span
          className={clsx(
            'material-symbols-outlined text-sm!',
            entry.result.ok ? 'text-nord14' : 'text-nord11'
          )}
        >
          {entry.result.ok ? 'check_circle' : 'error'}
        </span>
        <span className="font-semibold">{entry.name}</span>
      </div>
      {entry.input && Object.keys(entry.input).length > 0 ? (
        <div className="mt-1 truncate opacity-70">
          {JSON.stringify(entry.input)}
        </div>
      ) : null}
      <div className="mt-1 truncate opacity-90">→ {summary(entry.result)}</div>
    </div>
  )
}

const HomeAgentDemo: FC = () => {
  const editorRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const crepeRef = useRef<Crepe | null>(null)
  const sessionRef = useRef<AgentSession | null>(null)
  const runRef = useRef(0)
  const [version, setVersion] = useState(0)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [entries, setEntries] = useState<Entry[]>([])

  useLayoutEffect(() => {
    if (!editorRef.current) return
    // The cleanup uses these refs. They are not DOM refs, so they do not change.
    const runs = runRef
    const sessions = sessionRef
    setReady(false)
    const crepe = new Crepe({
      root: editorRef.current,
      defaultValue: initialDoc,
      features: {
        [Crepe.Feature.CodeMirror]: false,
        [Crepe.Feature.Latex]: false,
        [Crepe.Feature.BlockEdit]: false,
        [Crepe.Feature.AI]: true,
      },
    })
    crepeRef.current = crepe
    let alive = true
    crepe.create().then(() => {
      if (alive) setReady(true)
    })

    return () => {
      alive = false
      // Stop a running script, and drop its pending changes.
      runs.current++
      sessions.current?.dispose()
      sessions.current = null
      crepeRef.current = null
      crepe.destroy()
    }
  }, [version])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [entries])

  const run = useCallback(async () => {
    const crepe = crepeRef.current
    if (!crepe || status !== 'idle') return
    const id = ++runRef.current
    const stopped = () => runRef.current !== id

    const session = crepe.editor.action(createAgentSession({ mode: 'review' }))
    sessionRef.current = session
    const add = (data: EntryData) =>
      setEntries((prev) => [...prev, toEntry(data)])
    session.on('review', (result) => {
      if (stopped()) return
      add({ kind: 'review', text: formatReviewResult(result) })
      setStatus('done')
    })

    const call = async (name: string, input: Record<string, unknown>) => {
      await wait(700)
      if (stopped()) return undefined
      const result = await session.call(name, input)
      if (stopped()) return undefined
      add({ kind: 'tool', name, input, result })
      return result
    }

    setStatus('running')
    setEntries([toEntry({ kind: 'user', text: request })])
    await wait(500)
    if (stopped()) return
    add({ kind: 'agent', text: 'I will read the document first.' })

    if (!(await call('get_outline', {}))) return
    const doc = await call('read_document', {})
    if (!doc) return

    // Find the block of a typo, then fix it. Returns false when the script stops.
    const fix = async (old_text: string, new_text: string) => {
      const found = await call('search_document', { query: old_text })
      if (!found) return false
      const block = firstRef(found)
      if (!block) return true
      return Boolean(await call('edit_block', { block, old_text, new_text }))
    }
    if (!(await fix('can now reads and changes', 'can now read and change')))
      return
    if (!(await fix('change wait', 'change waits'))) return

    const after = lastRef(doc)
    if (after && !(await call('insert_blocks', { after, markdown: checklist })))
      return

    await wait(500)
    if (stopped()) return
    const commit = session.commit()
    if (commit.status === 'review') {
      add({
        kind: 'agent',
        text: 'Done. Review my changes in the editor: accept or reject each one.',
      })
      setStatus('pending')
    } else {
      add({ kind: 'agent', text: 'I did not find a change to make.' })
      setStatus('done')
    }
  }, [status])

  const reset = useCallback(() => {
    setEntries([])
    setStatus('idle')
    setVersion((v) => v + 1)
  }, [])

  return (
    <div className="border-nord-outline dark:border-nord-outline-dark overflow-hidden rounded-2xl border shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Crepe pins the review panels with `position: fixed`. The transform
            makes this box their containing block, so they stay in the demo. */}
        <div className="relative min-w-0 transform-gpu">
          <div
            ref={editorRef}
            className="crepe h-80! overflow-auto md:h-[480px]!"
          />
        </div>
        <div className="border-nord-outline dark:border-nord-outline-dark bg-nord-foreground dark:bg-nord-foreground-dark text-nord-neutral dark:text-nord-neutral-dark flex h-80 flex-col border-t md:h-[480px] md:border-t-0 md:border-l">
          <div className="border-nord-outline dark:border-nord-outline-dark flex items-center justify-between gap-2 border-b px-4 py-3">
            <div className="flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-nord-primary">
                smart_toy
              </span>
              Agent
            </div>
            <span className="text-xs opacity-60">Scripted demo, no model</span>
          </div>
          <div
            ref={listRef}
            className="flex flex-1 flex-col gap-2 overflow-auto px-4 py-3"
          >
            {entries.length === 0 ? (
              <p className="m-auto max-w-56 text-center text-sm opacity-70">
                Ask the agent to change the note. It uses the same tools that
                you give to a real model.
              </p>
            ) : (
              entries.map((item) => <EntryView key={item.id} entry={item} />)
            )}
          </div>
          <div className="border-nord-outline dark:border-nord-outline-dark border-t px-4 py-3">
            {status === 'idle' ? (
              <button
                type="button"
                disabled={!ready}
                onClick={run}
                className="button-primary flex w-full items-center justify-between gap-2 rounded-full px-4 py-2 text-left text-sm disabled:opacity-50"
              >
                <span className="truncate">{request}</span>
                <span className="material-symbols-outlined text-base!">
                  send
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={status === 'running'}
                onClick={reset}
                className="button-default border-nord-outline dark:border-nord-outline-dark flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-base!">
                  {status === 'running' ? 'progress_activity' : 'restart_alt'}
                </span>
                {status === 'running'
                  ? 'The agent is working…'
                  : status === 'pending'
                    ? 'Review the changes, or start again'
                    : 'Start again'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HomeAgentDemo
