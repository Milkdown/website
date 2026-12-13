import type { Telemetry } from '@milkdown/kit/ctx'

/// Pure telemetry -> model step. No React, no DOM, and no slice values: the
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
  duration: number
  status: string
}

export interface PluginNode {
  /// Index in the `inspect()` array.
  id: number
  displayName: string
  /// `NodeSchema` in `NodeSchema<heading>`, or the whole name when plain.
  kind: string
  /// `heading` in `NodeSchema<heading>`, empty when plain.
  target: string
  /// `CREPE_MENU` in `Prose<slash>|CREPE_MENU`.
  suffix: string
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
  /// Real ms from the start of the boot to this timer being done.
  duration: number | null
  status: string | null
  level: number
  /// Core node ids whose timers it waits on.
  waits: string[]
  /// Rim plugins that depend on it.
  dependants: number[]
  ghost: boolean
  /// Slices attributed to a ghost node by name.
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

const NAME_RE = /^([A-Za-z]+)<(.+)>(?:\|(.*))?$/

export function parseDisplayName(name: string) {
  const match = NAME_RE.exec(name)
  if (!match) return { kind: name, target: '', suffix: '' }
  return { kind: match[1], target: match[2], suffix: match[3] ?? '' }
}

export function familyOf(kind: string, plain: boolean): Family {
  if (plain) return 'other'
  if (kind === 'NodeSchema' || kind === 'MarkSchema') return 'schema'
  if (kind === 'Command') return 'command'
  if (kind === 'Keymap' || kind === 'Shortcut') return 'keymap'
  if (kind === 'InputRule' || kind === 'PasteRule') return 'rule'
  if (kind === 'Remark') return 'remark'
  if (kind === 'Prose' || kind === 'NodeView' || kind.endsWith('Plugin'))
    return 'prose'
  if (
    kind === 'Attr' ||
    kind === 'Ctx' ||
    kind === 'State' ||
    kind === 'API' ||
    kind.endsWith('Ctx') ||
    kind.endsWith('Config') ||
    kind.endsWith('Spec')
  )
    return 'config'
  return 'other'
}

export const shortPackage = (pkg: string) => pkg.replace(/^@[^/]+\//, '')

const packageRank = (pkg: string) => {
  const short = shortPackage(pkg)
  if (short === 'core') return -1
  if (short.startsWith('preset-')) return 0
  if (short === 'components') return 1
  if (short.startsWith('plugin-')) return 2
  return 3
}

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')

const uniq = <T>(list: T[]) => [...new Set(list)]

export function buildModel(
  telemetry: Telemetry[],
  nodeTypes: string[] = [],
  markTypes: string[] = []
): Model {
  // Plugins
  const plugins: PluginNode[] = telemetry.map((t, id) => {
    const meta = t.metadata
    const { kind, target, suffix } = parseDisplayName(meta.displayName)
    const pkgShort = shortPackage(meta.package)
    const group = meta.group ?? null
    const recorded = t.recordedTimers.map(({ name, duration, status }) => ({
      name,
      duration,
      status: String(status),
    }))
    return {
      id,
      displayName: meta.displayName,
      kind,
      target,
      suffix,
      family: familyOf(kind, !target),
      pkg: meta.package,
      pkgShort,
      group,
      groupKey: `${meta.package}\u0000${group ?? ''}`,
      description: meta.description,
      additional: meta.additional,
      core: recorded.length > 0,
      injected: uniq(t.injectedSlices.map((s) => s.name)),
      consumed: uniq(t.consumedSlices.map((s) => s.name)),
      recorded,
      waits: t.waitTimers.map(({ name, duration, status }) => ({
        name,
        duration,
        status: String(status),
      })),
      coreDeps: [],
      uses: [],
      usedBy: [],
      level: -1,
    }
  })

  // Core nodes: one per recorded timer, plus a ghost per unowned timer.
  const core: CoreNode[] = []
  const coreById = new Map<string, CoreNode>()
  for (const p of plugins) {
    for (const timer of p.recorded) {
      if (coreById.has(timer.name)) continue
      const node: CoreNode = {
        id: timer.name,
        plugin: p.id,
        name: p.displayName,
        timer: timer.name,
        duration: timer.duration,
        status: timer.status,
        level: 0,
        waits: [],
        dependants: [],
        ghost: false,
        ghostSlices: [],
      }
      core.push(node)
      coreById.set(node.id, node)
    }
  }
  for (const p of plugins) {
    for (const timer of p.waits) {
      if (coreById.has(timer.name)) continue
      const node: CoreNode = {
        id: timer.name,
        plugin: null,
        name: timer.name.replace(/Ready$/, ''),
        timer: timer.name,
        duration: null,
        status: timer.status,
        level: 0,
        waits: [],
        dependants: [],
        ghost: true,
        ghostSlices: [],
      }
      core.push(node)
      coreById.set(node.id, node)
    }
  }
  for (const node of core) {
    if (node.plugin === null) continue
    const owner = plugins[node.plugin]
    node.waits = uniq(
      owner.waits.map((w) => w.name).filter((name) => name !== node.id)
    )
  }

  // Slice ownership. A slice nobody injects goes to a ghost node whose timer
  // has the same stem (`keymap` -> `KeymapReady`), when there is one.
  const sliceOwners = new Map<string, SliceOwner[]>()
  for (const p of plugins) {
    for (const slice of p.injected) {
      const list = sliceOwners.get(slice) ?? []
      list.push({ type: 'plugin', id: p.id })
      sliceOwners.set(slice, list)
    }
  }
  const ghostByStem = new Map(
    core
      .filter((n) => n.ghost)
      .map((n) => [normalize(n.timer.replace(/Ready$/, '')), n])
  )
  for (const p of plugins) {
    for (const slice of p.consumed) {
      if (sliceOwners.has(slice)) continue
      const ghost = ghostByStem.get(normalize(slice))
      if (!ghost) continue
      sliceOwners.set(slice, [{ type: 'ghost', id: ghost.id }])
      ghost.ghostSlices.push(slice)
    }
  }

  // Core levels: a timer comes after every timer its owner waits on. Ghost
  // nodes do not say what they wait on, so they go one level before the
  // earliest node that waits on them.
  const levelOf = new Map<string, number>()
  const resolve = (id: string, stack: Set<string>): number => {
    const known = levelOf.get(id)
    if (known !== undefined) return known
    const node = coreById.get(id)
    if (!node || stack.has(id)) return 0
    stack.add(id)
    const deps = node.waits.filter((w) => !coreById.get(w)?.ghost)
    const level = deps.length
      ? Math.max(...deps.map((w) => resolve(w, stack))) + 1
      : 0
    stack.delete(id)
    levelOf.set(id, level)
    return level
  }
  core.filter((n) => !n.ghost).forEach((n) => resolve(n.id, new Set()))
  for (const ghost of core.filter((n) => n.ghost)) {
    const waiters = core.filter((n) => n.waits.includes(ghost.id))
    const level = waiters.length
      ? Math.max(1, Math.min(...waiters.map((n) => levelOf.get(n.id) ?? 1)) - 1)
      : 1
    levelOf.set(ghost.id, level)
  }
  // Second pass, now with ghosts in place, so a node always comes after
  // everything it waits on.
  let changed = true
  for (let guard = 0; changed && guard < core.length; guard++) {
    changed = false
    for (const node of core) {
      if (node.ghost || !node.waits.length) continue
      const level = Math.max(...node.waits.map((w) => levelOf.get(w) ?? 0)) + 1
      if (level > (levelOf.get(node.id) ?? 0)) {
        levelOf.set(node.id, level)
        changed = true
      }
    }
  }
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

  // Every timer is recorded when its plugin is set up, which happens for all
  // plugins at once at the start of `create()`. So a recorded duration is the
  // time from the start of the boot to the timer being done.
  const bootMs = Math.max(
    0,
    ...core.map((n) => n.duration ?? 0).filter(Number.isFinite)
  )

  const familyCounts = Object.fromEntries(
    FAMILIES.map((f) => [f, 0])
  ) as Record<Family, number>
  rim.forEach((id) => familyCounts[plugins[id].family]++)

  // ProseMirror type -> group. A NodeSchema / MarkSchema plugin consumes the
  // slice named after the type it defines (`NodeSchema<codeBlock>` consumes
  // `code_block`), which is the reliable link. Fall back to the name.
  const types = new Set([...nodeTypes, ...markTypes])
  const typeGroups = new Map<string, string[]>()
  const addType = (type: string, group: string) => {
    const list = typeGroups.get(type) ?? []
    if (!list.includes(group)) list.push(group)
    typeGroups.set(type, list)
  }
  for (const p of plugins) {
    if (p.family !== 'schema' || !p.group) continue
    const direct = p.consumed.filter((s) => types.has(s))
    if (direct.length) direct.forEach((t) => addType(t, p.group!))
    else {
      const byName = [...types].find(
        (t) => normalize(t) === normalize(p.target)
      )
      addType(byName ?? p.target, p.group)
    }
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
