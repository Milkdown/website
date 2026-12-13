import type { Model } from './model'

export type Target =
  | { type: 'plugin'; id: number }
  | { type: 'group'; key: string }
  | { type: 'core'; id: string }

export const sameTarget = (a: Target | null, b: Target | null) => {
  if (!a || !b) return a === b
  if (a.type !== b.type) return false
  if (a.type === 'plugin') return a.id === (b as typeof a).id
  if (a.type === 'group') return a.key === (b as typeof a).key
  return a.id === (b as typeof a).id
}

export interface Lit {
  plugins: Set<number>
  cores: Set<string>
  groups: Set<string>
  /// Links (plugin -> core) that light up, as `${plugin}|${core}`.
  links: Set<string>
  /// Rim-to-rim links to draw, as [from, to, consumer] plugin ids. The
  /// consumer is the end that reads the other end's slice.
  chords: [number, number, number][]
  focusPlugin: number | null
}

export const linkKey = (plugin: number, core: string) => `${plugin}|${core}`

export function computeLit(model: Model, target: Target): Lit {
  const plugins = new Set<number>()
  const cores = new Set<string>()
  const groups = new Set<string>()
  const links = new Set<string>()
  const chords: [number, number, number][] = []
  const chordSeen = new Set<string>()
  const addChord = (a: number, b: number, consumer: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`
    if (chordSeen.has(key)) return
    chordSeen.add(key)
    chords.push([a, b, consumer])
  }
  const addPlugin = (id: number, withNeighbours: boolean) => {
    const p = model.plugins[id]
    plugins.add(id)
    groups.add(p.groupKey)
    for (const c of p.coreDeps) {
      cores.add(c)
      links.add(linkKey(id, c))
    }
    if (!withNeighbours) return
    for (const other of p.uses) {
      plugins.add(other)
      addChord(id, other, id)
    }
    for (const other of p.usedBy) {
      plugins.add(other)
      addChord(id, other, other)
    }
  }

  let focusPlugin: number | null = null
  if (target.type === 'plugin') {
    const p = model.plugins[target.id]
    if (p.core) {
      // A core plugin is shown through its core node(s).
      model.core.filter((n) => n.plugin === p.id).forEach((n) => addCore(n.id))
    } else {
      focusPlugin = target.id
      addPlugin(target.id, true)
    }
  } else if (target.type === 'group') {
    const group = model.groupByKey.get(target.key)
    group?.plugins.forEach((id) => addPlugin(id, true))
    groups.clear()
    groups.add(target.key)
  } else {
    addCore(target.id)
  }

  function addCore(id: string) {
    const node = model.coreById.get(id)
    if (!node) return
    cores.add(id)
    node.waits.forEach((w) => cores.add(w))
    model.core
      .filter((n) => n.waits.includes(id))
      .forEach((n) => cores.add(n.id))
    for (const dep of node.dependants) {
      plugins.add(dep)
      links.add(linkKey(dep, id))
    }
  }

  return { plugins, cores, groups, links, chords, focusPlugin }
}

/// Plugins that pass the kind filter and the search.
export function matchPlugins(
  model: Model,
  family: string | null,
  query: string
): Set<number> | null {
  const q = query.trim().toLowerCase()
  if (!family && !q) return null
  const out = new Set<number>()
  for (const p of model.plugins) {
    if (family && (p.core || p.family !== family)) continue
    if (q) {
      const hay = `${p.displayName}\n${p.group ?? ''}\n${p.pkg}`.toLowerCase()
      if (!hay.includes(q)) continue
    }
    out.add(p.id)
  }
  return out
}
