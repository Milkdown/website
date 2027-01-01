import type { Inspection } from '@milkdown/kit/core'

import { describe, expect, it } from 'vitest'

import { activeGroupKeys, buildModel, familyOf } from './model'

const plugin = (
  id: number,
  rest: Partial<Inspection['plugins'][number]>
): Inspection['plugins'][number] => ({
  id,
  injected: [],
  consumed: [],
  recorded: [],
  waits: [],
  ...rest,
})

const timer = (
  name: string,
  recordedBy: number,
  doneAt: number | null
): Inspection['timers'][number] => ({
  name,
  recordedBy,
  status: doneAt === null ? 'pending' : 'resolved',
  doneAt,
  waits: [],
})

/// Plugin 7 has no metadata. The ids are not the indexes, as in an editor
/// that removed a plugin.
const inspection: Inspection = {
  clockResumedAt: 1,
  plugins: [
    plugin(3, {
      meta: { displayName: 'Config', package: '@milkdown/core' },
      recorded: ['ConfigReady'],
    }),
    plugin(7, {
      injected: ['secret'],
      recorded: ['SecretReady'],
      waits: ['ConfigReady'],
    }),
    plugin(8, {
      meta: { displayName: 'Schema', package: '@milkdown/core' },
      injected: ['nodes'],
      recorded: ['SchemaReady'],
      waits: ['SecretReady'],
    }),
    plugin(9, {
      meta: {
        displayName: 'NodeSchema<code_block>',
        package: '@milkdown/preset-commonmark',
        group: 'CodeBlock',
        kind: 'NodeSchema',
        target: 'code_block',
      },
      consumed: ['nodes', 'secret'],
      waits: ['SchemaReady'],
    }),
  ],
  slices: [
    { name: 'secret', injectedBy: 7 },
    { name: 'nodes', injectedBy: 8 },
  ],
  timers: [
    timer('ConfigReady', 3, 1.234),
    timer('SecretReady', 7, 2),
    timer('SchemaReady', 8, null),
  ],
  events: [],
}

describe('buildModel', () => {
  it('reads the kind and the target from the metadata', () => {
    const model = buildModel(inspection)
    const node = model.plugins[2]

    expect(node).toMatchObject({
      id: 2,
      inspectId: 9,
      kind: 'NodeSchema',
      target: 'code_block',
      family: 'schema',
    })
    expect(model.rim).toEqual([2])
    const keys = activeGroupKeys(model, ['doc', 'code_block'], [])
    expect([...keys]).toEqual([node.groupKey])
  })

  it('puts the timers in the order of their waits', () => {
    const model = buildModel(inspection)

    expect(model.core.map((n) => [n.id, n.level, n.duration])).toEqual([
      ['ConfigReady', 0, 1.2],
      ['SecretReady', 1, 2],
      ['SchemaReady', 2, null],
    ])
    expect(model.bootMs).toBe(2)
  })

  it('makes a ghost node for a timer of a plugin without metadata', () => {
    const model = buildModel(inspection)

    expect(model.coreById.get('SecretReady')).toMatchObject({
      ghost: true,
      plugin: null,
      name: 'Secret',
      ghostSlices: ['secret'],
      dependants: [2],
    })
    expect(model.sliceOwners.get('secret')).toEqual([
      { type: 'ghost', id: 'SecretReady' },
    ])
    expect(model.plugins[2].coreDeps.toSorted()).toEqual([
      'SchemaReady',
      'SecretReady',
    ])
  })
})

describe('familyOf', () => {
  it('sorts the kinds into families', () => {
    expect(familyOf('MarkView')).toBe('prose')
    expect(familyOf('KeymapCtx')).toBe('config')
    expect(familyOf('RemarkConfig')).toBe('config')
    expect(familyOf('Shortcut')).toBe('keymap')
    expect(familyOf(undefined)).toBe('other')
  })
})
