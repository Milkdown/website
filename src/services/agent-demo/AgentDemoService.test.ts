import type { Crepe } from '@milkdown/crepe'
import type { AgentToolResult } from '@milkdown/kit/plugin/agent'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { JotaiStoreProvider } from '@/di'

import { AgentDemoService } from './AgentDemoService'

const SESSION = Symbol('createAgentSession')

vi.mock('@milkdown/kit/plugin/agent', () => ({
  createAgentSession: () => SESSION,
  formatReviewResult: () => 'review result',
  getBlockRefs: () => [{ ref: 'b9' }],
}))

vi.mock('@milkdown/kit/core', () => ({ editorViewCtx: 'editorViewCtx' }))

type Call = { name: string; input: Record<string, unknown> }

const makeSession = (fail?: string) => {
  const calls: Call[] = []
  const listeners = new Map<string, (result: unknown) => void>()
  const session = {
    calls,
    listeners,
    on: vi.fn((name: string, listener: (result: unknown) => void) => {
      listeners.set(name, listener)
    }),
    call: vi.fn(async (name: string, input: Record<string, unknown>) => {
      calls.push({ name, input })
      if (name === fail)
        return {
          ok: false,
          error: { code: 'internal_error', message: 'Bad call' },
        } as AgentToolResult
      const content = name === 'search_document' ? '[b3] match "text"' : 'done'
      return { ok: true, content } as AgentToolResult
    }),
    commit: vi.fn(() => ({ status: 'review' })),
    discard: vi.fn(),
    dispose: vi.fn(),
  }
  return session
}

const makeCrepe = (session: ReturnType<typeof makeSession>) =>
  ({
    editor: {
      action: (arg: unknown) =>
        arg === SESSION
          ? session
          : (arg as (ctx: unknown) => unknown)({
              get: () => ({ state: {} }),
            }),
    },
  }) as unknown as Crepe

const setup = async (fail?: string) => {
  const agent = new AgentDemoService(new JotaiStoreProvider())
  const session = makeSession(fail)
  const teardown = agent.connect(makeCrepe(session), Promise.resolve())
  await Promise.resolve()
  return { agent, session, teardown }
}

const entries = (agent: AgentDemoService) => agent.store.get(agent.entriesAtom)
const status = (agent: AgentDemoService) => agent.store.get(agent.statusAtom)

describe('AgentDemoService', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is ready when the editor is created', async () => {
    const { agent } = await setup()
    expect(agent.store.get(agent.readyAtom)).toBe(true)
  })

  it('is not ready when the teardown comes before the create', async () => {
    const agent = new AgentDemoService(new JotaiStoreProvider())
    let created!: () => void
    const teardown = agent.connect(
      makeCrepe(makeSession()),
      new Promise<void>((resolve) => (created = resolve))
    )
    teardown()
    // The create finishes after the teardown. It must not set `ready`.
    created()
    await Promise.resolve()
    await Promise.resolve()
    expect(agent.store.get(agent.readyAtom)).toBe(false)
  })

  it('runs the script and waits for the review', async () => {
    const { agent, session } = await setup()
    const run = agent.run()
    expect(status(agent)).toBe('running')
    await vi.runAllTimersAsync()
    await run

    expect(session.calls.map((c) => c.name)).toEqual([
      'get_outline',
      'read_document',
      'search_document',
      'edit_block',
      'search_document',
      'edit_block',
      'insert_blocks',
    ])
    expect(session.calls[3].input).toMatchObject({ block: 'b3' })
    expect(session.calls[6].input).toMatchObject({ after: 'b9' })
    expect(status(agent)).toBe('pending')
    expect(entries(agent).at(-1)).toMatchObject({ kind: 'agent' })
  })

  it('shows the review result and ends', async () => {
    const { agent, session } = await setup()
    const run = agent.run()
    await vi.runAllTimersAsync()
    await run
    session.listeners.get('review')!({})
    expect(entries(agent).at(-1)).toMatchObject({
      kind: 'review',
      text: 'review result',
    })
    expect(status(agent)).toBe('done')
  })

  it('drops the changes when a tool call fails', async () => {
    const { agent, session } = await setup('read_document')
    const run = agent.run()
    await vi.runAllTimersAsync()
    await run
    expect(session.discard).toHaveBeenCalled()
    expect(session.commit).not.toHaveBeenCalled()
    expect(session.calls.map((c) => c.name)).toEqual([
      'get_outline',
      'read_document',
    ])
    expect(status(agent)).toBe('done')
  })

  it('stops the script and disposes the session on teardown', async () => {
    const { agent, session, teardown } = await setup()
    const run = agent.run()
    await vi.advanceTimersByTimeAsync(1300)
    const count = entries(agent).length
    teardown()
    await vi.runAllTimersAsync()
    await run
    expect(session.dispose).toHaveBeenCalled()
    expect(session.commit).not.toHaveBeenCalled()
    expect(entries(agent)).toHaveLength(count)
  })

  it('does not run twice', async () => {
    const { agent, session } = await setup()
    void agent.run()
    void agent.run()
    await vi.runAllTimersAsync()
    expect(session.on).toHaveBeenCalledTimes(1)
  })

  it('does not run without an editor', async () => {
    const agent = new AgentDemoService(new JotaiStoreProvider())
    await agent.run()
    expect(status(agent)).toBe('idle')
  })

  it('clears the chat and asks for a new editor on reset', async () => {
    const { agent } = await setup()
    const run = agent.run()
    await vi.runAllTimersAsync()
    await run
    agent.reset()
    expect(entries(agent)).toEqual([])
    expect(status(agent)).toBe('idle')
    expect(agent.store.get(agent.versionAtom)).toBe(1)
  })
})
