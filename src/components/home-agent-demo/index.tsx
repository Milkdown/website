import type { AgentToolResult } from '@milkdown/kit/plugin/agent'

import { Crepe } from '@milkdown/crepe'
import clsx from 'clsx'
import { FC, useEffect, useLayoutEffect, useRef } from 'react'

import {
  DIContext,
  useService,
  useServiceAtomValue,
  useSetupDIProvider,
} from '@/di'
import {
  type AgentDemoEntry,
  agentDemoDoc,
  agentDemoRequest,
  AgentDemoScope,
  AgentDemoService,
} from '@/services/agent-demo'
import { rootContainer } from '@/services/container'

const summary = (result: AgentToolResult) =>
  result.ok
    ? (result.content.split('\n').find((line) => line.trim()) ?? '')
    : `${result.error.code}: ${result.error.message.split('\n')[0]}`

const EntryView: FC<{ entry: AgentDemoEntry }> = ({ entry }) => {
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

const AgentDemo: FC = () => {
  const editorRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const agent = useService(AgentDemoService)
  const version = useServiceAtomValue(agent, 'version')
  const ready = useServiceAtomValue(agent, 'ready')
  const status = useServiceAtomValue(agent, 'status')
  const entries = useServiceAtomValue(agent, 'entries')

  useLayoutEffect(() => {
    if (!editorRef.current) return
    const crepe = new Crepe({
      root: editorRef.current,
      defaultValue: agentDemoDoc,
      features: {
        [Crepe.Feature.CodeMirror]: false,
        [Crepe.Feature.Latex]: false,
        [Crepe.Feature.BlockEdit]: false,
        [Crepe.Feature.AI]: true,
      },
      featureConfigs: {
        // The script commits the changes itself when it is done. The Review
        // button of the indicator can start a review earlier, and then the
        // review locks the next tool calls.
        [Crepe.Feature.AI]: { agentPending: false },
      },
    })
    const disconnect = agent.connect(crepe, crepe.create())

    return () => {
      // Stop a running script, and drop its pending changes.
      disconnect()
      crepe.destroy()
    }
  }, [agent, version])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [entries])

  return (
    <div className="border-nord-outline dark:border-nord-outline-dark overflow-hidden rounded-2xl border shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Crepe pins the review panels with `position: fixed`. The transform
            makes this box their containing block, so they stay in the demo. */}
        <div className="relative min-w-0 transform-gpu">
          <div
            ref={editorRef}
            className="crepe crepe-demo h-80! overflow-auto md:h-[480px]!"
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
                onClick={() => void agent.run()}
                className="button-primary flex w-full items-center justify-between gap-2 rounded-full px-4 py-2 text-left text-sm disabled:opacity-50"
              >
                <span className="truncate">{agentDemoRequest}</span>
                <span className="material-symbols-outlined text-base!">
                  send
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={status === 'running'}
                onClick={() => agent.reset()}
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

const HomeAgentDemo: FC = () => {
  const provider = useSetupDIProvider(rootContainer, AgentDemoScope)
  return (
    <DIContext value={provider}>
      <AgentDemo />
    </DIContext>
  )
}

export default HomeAgentDemo
