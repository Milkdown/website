import type { Inspection } from '@milkdown/kit/core'

/// Pure inspection -> model step. No React, no DOM, and no slice values: the
/// model only keeps names, so it never keeps an old editor alive.

export const FAMILIES = [
  'schema',
  'command',
  'keymap',
  'rule',
  'prose',
  'remark',
  'config',
  'other',
] as const

export type Family = (typeof FAMILIES)[number]

export const FAMILY_LABEL: Record<Family, [string, string]> = {
  schema: ['schema', 'schemas'],
  command: ['command', 'commands'],
  keymap: ['keymap', 'keymaps'],
  rule: ['input / paste rule', 'input / paste rules'],
  prose: ['prose plugin', 'prose plugins'],
  remark: ['remark plugin', 'remark plugins'],
  config: ['config', 'configs'],
  other: ['other', 'other'],
}

/// Short labels for tight places such as the centre readout.
export const FAMILY_SHORT: Record<Family, [string, string]> = {
  schema: ['schema', 'schemas'],
  command: ['command', 'commands'],
  keymap: ['keymap', 'keymaps'],
  rule: ['rule', 'rules'],
  prose: ['prose', 'prose'],
  remark: ['remark', 'remark'],
  config: ['config', 'configs'],
  other: ['other', 'other'],
}

export interface TimerInfo {
  name: string
  /// Ms from the start of the create to the timer being done. `null` when it
  /// is not done.
  duration: number | null
  status: string
}

export interface PluginNode {
  /// Index in `Model.plugins`.
  id: number
  /// The id of the plugin in the inspection.
  inspectId: number
  displayName: string
  /// `NodeSchema` in `NodeSchema<heading>`, or the whole name without a kind.
  kind: string
  /// `heading` in `NodeSchema<heading>`, empty without a target.
  target: string
  /// `CREPE_MENU` in `Prose<slash>|CREPE_MENU`.
  label: string
  family: Family
  pkg: string
  pkgShort: string
  group: string | null
  groupKey: string
  description?: string
  additional?: Record<string, unknown>
  core: boolean
  injected: string[]
  consumed: string[]
  recorded: TimerInfo[]
  waits: TimerInfo[]
  /// Core node ids this plugin depends on (waits on, or consumes from).
  coreDeps: string[]
  /// Rim plugins whose slices this plugin consumes.
  uses: number[]
  /// Rim plugins that consume slices of this plugin.
  usedBy: number[]
  /// Boot level at which it lights up. -1 means it waits on nothing.
  level: number
}

export interface CoreNode {
  /// The timer name, which is unique.
  id: string
  plugin: number | null
  name: string
  timer: string
  /// Real ms from the start of the create to this timer being done.
  duration: number | null
  status: string | null
  level: number
  /// Core node ids whose timers it waits on.
  waits: string[]
  /// Rim plugins that depend on it.
  dependants: number[]
  ghost: boolean
  /// Slices that the plugin of a ghost node injects.
  ghostSlices: string[]
}

export interface Group {
  key: string
  name: string
  /// True for the arc of plugins without a group, named after the package.
  ungrouped: boolean
  pkg: string
  pkgShort: string
  plugins: number[]
  kindCounts: Partial<Record<Family, number>>
}

export interface PackageInfo {
  name: string
  short: string
  groups: string[]
  count: number
}

export interface Level {
  level: number
  timers: { id: string; name: string; ms: number | null; ghost: boolean }[]
}

export type SliceOwner =
  | { type: 'plugin'; id: number }
  | { type: 'ghost'; id: string }

export interface Model {
  plugins: PluginNode[]
  rim: number[]
  core: CoreNode[]
  coreById: Map<string, CoreNode>
  groups: Group[]
  groupByKey: Map<string, Group>
  packages: PackageInfo[]
  sliceOwners: Map<string, SliceOwner[]>
  levels: Level[]
  bootMs: number
  familyCounts: Record<Family, number>
  /// ProseMirror type name -> group names, for the live cursor highlight.
  typeGroups: Map<string, string[]>
}

export function familyOf(kind: string | undefined): Family {
  if (kind === undefined) return 'other'
  if (kind === 'NodeSchema' || kind === 'MarkSchema') return 'schema'
  if (kind === 'Command') return 'command'
  if (kind === 'Keymap' || kind === 'Shortcut') return 'keymap'
  if (kind === 'InputRule' || kind === 'PasteRule') return 'rule'
  if (kind === 'Remark') return 'remark'
  if (kind === 'Prose' || kind === 'NodeView' || kind === 'MarkView')
    return 'prose'
  if (kind === 'Attr' || kind.endsWith('Ctx') || kind.endsWith('Config'))
    return 'config'
  return 'other'
}

/// Keep one decimal of a time.
const roundMs = (ms: number | null) =>
  ms === null ? null : Math.round(ms * 10) / 10

export const shortPackage = (pkg: string) => pkg.replace(/^@[^/]+\//, '')

const packageRank = (pkg: string) => {
  const short = shortPackage(pkg)
  if (short === 'core') return -1
  if (short.startsWith('preset-')) return 0
  if (short === 'components') return 1
  if (short.startsWith('plugin-')) return 2
  return 3
}

const uniq = <T>(list: T[]) => [...new Set(list)]

export function buildModel(inspection: Inspection): Model {
  const timers = new Map<string, TimerInfo>(
    inspection.timers.map(({ name, doneAt, status }) => [
      name,
      { name, duration: roundMs(doneAt), status },
    ])
  )
  const timersOf = (names: string[]) =>
    names.flatMap((name) => timers.get(name) ?? [])

  // Plugins. One without metadata has no name to show, so it is only in the
  // model as a ghost node, when it records a timer.
  const plugins: PluginNode[] = inspection.plugins
    .flatMap(({ meta, ...rest }) => (meta ? [{ meta, ...rest }] : []))
    .map(({ meta, ...plugin }, id) => {
      const pkg = meta.package ?? 'no package'
      const group = meta.group ?? null
      const recorded = timersOf(plugin.recorded)
      return {
        id,
        inspectId: plugin.id,
        displayName: meta.displayName,
        kind: meta.kind ?? meta.displayName,
        target: meta.target ?? '',
        label: meta.label ?? '',
        family: familyOf(meta.kind),
        pkg,
        pkgShort: shortPackage(pkg),
        group,
        groupKey: `${pkg}\u0000${group ?? ''}`,
        description: meta.description,
        additional: meta.additional,
        core: recorded.length > 0,
        injected: plugin.injected,
        consumed: plugin.consumed,
        recorded,
        waits: timersOf(plugin.waits),
        coreDeps: [],
        uses: [],
        usedBy: [],
        level: -1,
      }
    })
  const byInspectId = new Map(plugins.map((p) => [p.inspectId, p]))

  // Core nodes: one per timer. The node is a ghost when the plugin that
  // recorded the timer has no metadata.
  const core: CoreNode[] = inspection.timers.map((timer) => {
    const owner = byInspectId.get(timer.recordedBy)
    const record = inspection.plugins.find((p) => p.id === timer.recordedBy)
    return {
      id: timer.name,
      plugin: owner?.id ?? null,
      name: owner?.displayName ?? timer.name.replace(/Ready$/, ''),
      timer: timer.name,
      duration: roundMs(timer.doneAt),
      status: timer.status,
      level: 0,
      waits: (record?.waits ?? []).filter(
        (name) => name !== timer.name && timers.has(name)
      ),
      dependants: [],
      ghost: !owner,
      ghostSlices: owner ? [] : (record?.injected ?? []),
    }
  })
  const coreById = new Map(core.map((node) => [node.id, node]))

  // Slice ownership.
  const sliceOwners = new Map<string, SliceOwner[]>()
  for (const { name, injectedBy } of inspection.slices) {
    const owner = byInspectId.get(injectedBy)
    if (owner) {
      sliceOwners.set(name, [{ type: 'plugin', id: owner.id }])
      continue
    }
    const ghost = core.find((n) => n.ghost && n.ghostSlices.includes(name))
    if (ghost) sliceOwners.set(name, [{ type: 'ghost', id: ghost.id }])
  }

  // Core levels: a timer comes after every timer its owner waits on.
  const levelOf = new Map<string, number>()
  const resolve = (id: string, stack: Set<string>): number => {
    const known = levelOf.get(id)
    if (known !== undefined) return known
    const node = coreById.get(id)
    if (!node || stack.has(id)) return 0
    stack.add(id)
    const level = node.waits.length
      ? Math.max(...node.waits.map((w) => resolve(w, stack))) + 1
      : 0
    stack.delete(id)
    levelOf.set(id, level)
    return level
  }
  core.forEach((n) => resolve(n.id, new Set()))
  core.forEach((n) => (n.level = levelOf.get(n.id) ?? 0))
  // Boot order: level, then name. Not measured time, which changes from
  // run to run and would reshuffle the ring.
  core.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))

  const coreOfPlugin = new Map<number, string[]>()
  core.forEach((n) => {
    if (n.plugin === null) return
    coreOfPlugin.set(n.plugin, [...(coreOfPlugin.get(n.plugin) ?? []), n.id])
  })

  // Dependencies of rim plugins.
  const rim = plugins.filter((p) => !p.core).map((p) => p.id)
  for (const id of rim) {
    const p = plugins[id]
    const deps = new Set<string>()
    for (const w of p.waits) if (coreById.has(w.name)) deps.add(w.name)
    for (const slice of p.consumed) {
      if (p.injected.includes(slice)) continue
      for (const owner of sliceOwners.get(slice) ?? []) {
        if (owner.type === 'ghost') deps.add(owner.id)
        else if (plugins[owner.id].core)
          coreOfPlugin.get(owner.id)?.forEach((c) => deps.add(c))
        else if (owner.id !== id) {
          p.uses.push(owner.id)
          plugins[owner.id].usedBy.push(id)
        }
      }
    }
    p.coreDeps = [...deps]
    p.coreDeps.forEach((c) => coreById.get(c)?.dependants.push(id))
    const waited = p.waits
      .map((w) => coreById.get(w.name)?.level)
      .filter((l): l is number => l !== undefined)
    p.level = waited.length ? Math.max(...waited) : -1
  }
  for (const p of plugins) {
    p.uses = uniq(p.uses)
    p.usedBy = uniq(p.usedBy)
  }
  core.forEach((n) => (n.dependants = uniq(n.dependants)))

  // Groups and packages, in rim order.
  const pkgOrder = uniq(rim.map((id) => plugins[id].pkg)).sort(
    (a, b) => packageRank(a) - packageRank(b) || a.localeCompare(b)
  )
  const groups: Group[] = []
  const groupByKey = new Map<string, Group>()
  const packages: PackageInfo[] = []
  const familyIndex = (f: Family) => FAMILIES.indexOf(f)
  for (const pkg of pkgOrder) {
    const members = rim.filter((id) => plugins[id].pkg === pkg)
    // Groups keep the order the package declares them in; the ungrouped
    // arc goes last.
    const keys = uniq(members.map((id) => plugins[id].groupKey)).sort(
      (a, b) => Number(a.endsWith('\u0000')) - Number(b.endsWith('\u0000'))
    )
    const info: PackageInfo = {
      name: pkg,
      short: shortPackage(pkg),
      groups: [],
      count: members.length,
    }
    for (const key of keys) {
      const ids = members
        .filter((id) => plugins[id].groupKey === key)
        .sort(
          (a, b) =>
            familyIndex(plugins[a].family) - familyIndex(plugins[b].family) ||
            plugins[a].displayName.localeCompare(plugins[b].displayName)
        )
      const first = plugins[ids[0]]
      const kindCounts: Partial<Record<Family, number>> = {}
      ids.forEach((id) => {
        const f = plugins[id].family
        kindCounts[f] = (kindCounts[f] ?? 0) + 1
      })
      const group: Group = {
        key,
        // An arc without a group is named after its package, without the
        // `plugin-` prefix that every such package shares.
        name: first.group ?? first.pkgShort.replace(/^plugin-/, ''),
        ungrouped: first.group === null,
        pkg,
        pkgShort: first.pkgShort,
        plugins: ids,
        kindCounts,
      }
      groups.push(group)
      groupByKey.set(key, group)
      info.groups.push(key)
    }
    packages.push(info)
  }
  const rimOrder = groups.flatMap((g) => g.plugins)

  // Timeline levels.
  const maxLevel = Math.max(0, ...core.map((n) => n.level))
  const levels: Level[] = []
  for (let level = 0; level <= maxLevel; level++) {
    levels.push({
      level,
      timers: core
        .filter((n) => n.level === level)
        .map((n) => ({
          id: n.id,
          name: n.name,
          ms: n.duration,
          ghost: n.ghost,
        })),
    })
  }

  const bootMs = Math.max(
    0,
    ...core.map((n) => n.duration ?? 0).filter(Number.isFinite)
  )

  const familyCounts = Object.fromEntries(
    FAMILIES.map((f) => [f, 0])
  ) as Record<Family, number>
  rim.forEach((id) => familyCounts[plugins[id].family]++)

  // ProseMirror type -> group. The target of a NodeSchema / MarkSchema plugin
  // is the name of its type in the schema.
  const typeGroups = new Map<string, string[]>()
  for (const p of plugins) {
    if (p.family !== 'schema' || !p.group) continue
    const list = typeGroups.get(p.target) ?? []
    if (!list.includes(p.group)) list.push(p.group)
    typeGroups.set(p.target, list)
  }

  return {
    plugins,
    rim: rimOrder,
    core,
    coreById,
    groups,
    groupByKey,
    packages,
    sliceOwners,
    levels,
    bootMs,
    familyCounts,
    typeGroups,
  }
}

/// The group keys that light up for a cursor position.
export function activeGroupKeys(
  model: Model,
  path: string[],
  marks: string[]
): Set<string> {
  const names = new Set<string>()
  for (const type of [...path, ...marks]) {
    if (type === 'doc' || type === 'text') continue
    model.typeGroups.get(type)?.forEach((g) => names.add(g))
  }
  const keys = new Set<string>()
  for (const group of model.groups)
    if (!group.ungrouped && names.has(group.name)) keys.add(group.key)
  return keys
}

export function describeKinds(group: Group) {
  return FAMILIES.filter((f) => group.kindCounts[f]).map((f) => {
    const n = group.kindCounts[f]!
    return {
      family: f,
      count: n,
      label: FAMILY_LABEL[f][n === 1 ? 0 : 1],
      short: FAMILY_SHORT[f][n === 1 ? 0 : 1],
    }
  })
}
