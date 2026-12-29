import type { Model } from './model'

/// Pure polar layout. Angles are in radians, 0 at 12 o'clock, clockwise.

export interface Point {
  x: number
  y: number
}

export interface DotLayout extends Point {
  id: number
  angle: number
  /// Replay delay in ms.
  delay: number
}

export interface CoreLayout extends Point {
  id: string
  angle: number
  r: number
  label: Point & { anchor: 'start' | 'middle' | 'end' }
  delay: number
}

export interface LinkLayout {
  plugin: number
  core: string
  /// Drawn from the core node to the dot, so a dash animation runs outward.
  d: string
  delay: number
}

export interface CoreEdgeLayout {
  from: string
  to: string
  d: string
}

export interface GroupLayout {
  key: string
  a0: number
  a1: number
  mid: number
  /// Arc under the dots.
  track: string
  /// Wedge that takes the pointer for the whole group.
  hit: string
  label: {
    x: number
    y: number
    rotate: number
    anchor: 'start' | 'end'
    text: string
    visible: boolean
  }
  delay: number
}

export interface PackageLayout {
  name: string
  short: string
  band: string
  /// Path the package name runs along, in reading direction.
  textPath: string
  textLength: number
  showText: boolean
}

export interface Layout {
  size: number
  /// No text on the rim or the core ring.
  compact: boolean
  /// Radius of the area the centre readout may use.
  readoutR: number
  c: number
  radius: number
  coreR: number
  coreNodeR: number
  dotR: number
  rowGap: number
  dotOuterR: number
  dotInnerR: number
  labelR: number
  labelFont: number
  packageR: number
  dots: DotLayout[]
  dotById: Map<number, DotLayout>
  core: CoreLayout[]
  coreById: Map<string, CoreLayout>
  coreEdges: CoreEdgeLayout[]
  links: LinkLayout[]
  groups: GroupLayout[]
  groupByKey: Map<string, GroupLayout>
  packages: PackageLayout[]
}

/// Replay timeline, in ms. Levels drive it, not real time.
export const SWEEP_MS = 520
export const LEVEL_MS = 330
export const LEVEL_DOT_SPREAD = 200

export const levelStart = (level: number) => SWEEP_MS + level * LEVEL_MS
/// Ends when the last animation of the last level does: its links start up
/// to 230 ms after the level and run for 760 ms, its core wave for 900 ms.
export const replayLength = (levels: number) =>
  levelStart(Math.max(0, levels - 1)) + 1000

const TAU = Math.PI * 2
const MAX_ROWS = 3

const f = (n: number) => Math.round(n * 10) / 10

export const polar = (c: number, r: number, a: number): Point => ({
  x: c + r * Math.sin(a),
  y: c - r * Math.cos(a),
})

const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})

export function arcPath(
  c: number,
  r: number,
  a0: number,
  a1: number,
  reverse = false
) {
  const [s, e] = reverse ? [a1, a0] : [a0, a1]
  const p0 = polar(c, r, s)
  const p1 = polar(c, r, e)
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0
  return `M${f(p0.x)} ${f(p0.y)}A${f(r)} ${f(r)} 0 ${large} ${reverse ? 0 : 1} ${f(p1.x)} ${f(p1.y)}`
}

const wedge = (c: number, r0: number, r1: number, a0: number, a1: number) => {
  const p0 = polar(c, r0, a0)
  const p1 = polar(c, r1, a0)
  const p2 = polar(c, r1, a1)
  const p3 = polar(c, r0, a1)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M${f(p0.x)} ${f(p0.y)}L${f(p1.x)} ${f(p1.y)}A${f(r1)} ${f(r1)} 0 ${large} 1 ${f(p2.x)} ${f(p2.y)}L${f(p3.x)} ${f(p3.y)}A${f(r0)} ${f(r0)} 0 ${large} 0 ${f(p0.x)} ${f(p0.y)}Z`
}

/// Link from a core node to a rim dot (or another core node), bending
/// through the centre so links to one hub arrive as a bundle.
export function linkPath(c: number, from: Point, to: Point) {
  const centre = { x: c, y: c }
  const c1 = lerp(centre, from, 0.35)
  const c2 = lerp(centre, to, 0.5)
  return `M${f(from.x)} ${f(from.y)}C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(to.x)} ${f(to.y)}`
}

/// Link between two rim dots, bowing towards the centre.
export function chordPath(c: number, a: Point, b: Point) {
  const centre = { x: c, y: c }
  const ctrl = lerp(centre, lerp(a, b, 0.5), 0.35)
  return `M${f(a.x)} ${f(a.y)}Q${f(ctrl.x)} ${f(ctrl.y)} ${f(b.x)} ${f(b.y)}`
}

const estimateWidth = (text: string, font: number) => text.length * font * 0.56

export function buildLayout(model: Model, size: number): Layout {
  const c = size / 2
  const radius = c - 4
  const labelFont = Math.max(9, Math.min(11.5, size / 58))
  const packageR = radius - 3
  const pkgFont = labelFont - 1
  // Room for the longest label, then the package name, outside the dots.
  const longest = Math.max(0, ...model.groups.map((g) => g.name.length))
  // Too small for text on the rim: dots and core only, the readout and the
  // list view carry the names.
  const compact = size < 340
  const labelSpace = compact
    ? 0
    : Math.min(estimateWidth('x'.repeat(longest), labelFont) + 2, size * 0.19)
  const dotOuterR = compact
    ? packageR - 7
    : packageR - pkgFont - 10 - labelSpace - 8
  const spacing = compact
    ? Math.max(3, size / 88)
    : Math.max(5, Math.min(10, size / 88))
  const dotR = spacing * 0.4
  const rowGap = spacing * 0.95
  const coreR = Math.min(
    Math.max(56, size * 0.19),
    (dotOuterR - MAX_ROWS * rowGap) * 0.62
  )
  const coreNodeR = Math.max(compact ? 3.5 : 5, Math.min(9, size / 75))
  const labelR = dotOuterR + 7

  // Bands on the outer ring. Packages that only hold plugins without a
  // group (plugin-history, plugin-cursor, ...) share one band, "plugins",
  // so ten one-dot packages do not take ten package gaps. The band takes the
  // place of the first such package. A package with groups can sort between
  // two of them, so the band is not always the last one.
  const bands: { name: string; label: string; groups: string[] }[] = []
  let looseBand: (typeof bands)[number] | null = null
  for (const pkg of model.packages) {
    const loose =
      pkg.short.startsWith('plugin-') &&
      pkg.groups.every((key) => model.groupByKey.get(key)?.ungrouped)
    if (!loose) {
      bands.push({ name: pkg.name, label: pkg.short, groups: [...pkg.groups] })
    } else if (looseBand) {
      looseBand.groups.push(...pkg.groups)
    } else {
      looseBand = { name: 'plugins', label: 'plugins', groups: [...pkg.groups] }
      bands.push(looseBand)
    }
  }

  // Columns per group. Every group stacks the same number of rows (up to
  // three), the fewest that fit the rim at the minimum spacing, so an arc's
  // width follows its dot count.
  const groups = model.groups
  const groupGap = 0.9
  const pkgGap = 2.6
  const gapUnits = groups.length * groupGap + bands.length * (pkgGap - groupGap)
  let rowCount = 1
  const rows = groups.map(() => 1)
  const cols = () => groups.map((g, i) => Math.ceil(g.plugins.length / rows[i]))
  for (; rowCount <= MAX_ROWS; rowCount++) {
    groups.forEach((g, i) => (rows[i] = Math.min(rowCount, g.plugins.length)))
    const units = cols().reduce((a, b) => a + b, 0) + gapUnits
    if (units * (spacing / dotOuterR) <= TAU) break
  }
  const colCount = cols()
  // Width of each arc in columns. A small arc still gets enough room for its
  // label, so no label has to be hidden; the rest follows the dot count.
  let widths = colCount
  let unit = TAU / (colCount.reduce((a, b) => a + b, 0) + gapUnits)
  if (!compact) {
    for (let i = 0; i < 3; i++) {
      const minUnits = (labelFont * 1.1) / labelR / unit - groupGap
      widths = colCount.map((n) => Math.max(n, minUnits))
      unit = TAU / (widths.reduce((a, b) => a + b, 0) + gapUnits)
    }
  }

  // Walk the rim, starting just right of 12 o'clock.
  const dots: DotLayout[] = []
  const groupLayouts: GroupLayout[] = []
  const packageLayouts: PackageLayout[] = []
  const levels = model.levels.length
  let angle = unit * (pkgGap / 2)
  const groupIndex = new Map(groups.map((g, i) => [g.key, i]))
  const maxRows = Math.max(1, ...rows)
  const dotInnerR = dotOuterR - (maxRows - 1) * rowGap
  const trackR = dotInnerR - rowGap * 0.9
  const maxChars = Math.floor(labelSpace / (labelFont * 0.56))

  for (const band of bands) {
    const pkgStart = angle - unit * groupGap * 0.5
    for (const key of band.groups) {
      const gi = groupIndex.get(key)!
      const group = groups[gi]
      const nCols = colCount[gi]
      const nRows = rows[gi]
      const a0 = angle
      const a1 = angle + widths[gi] * unit
      const inset = ((widths[gi] - nCols) / 2) * unit
      group.plugins.forEach((id, k) => {
        const col = Math.floor(k / nRows)
        const row = k % nRows
        const a = a0 + inset + (col + 0.5) * unit
        const p = polar(c, dotOuterR - row * rowGap, a)
        const level = model.plugins[id].level
        const delay =
          level < 0
            ? (a / TAU) * SWEEP_MS * 0.85
            : levelStart(level) + 120 + (a / TAU) * LEVEL_DOT_SPREAD
        dots.push({
          id,
          x: f(p.x),
          y: f(p.y),
          angle: a,
          delay: Math.round(delay),
        })
      })
      const mid = (a0 + a1) / 2
      const leftHalf = mid > Math.PI
      const lp = polar(c, labelR, mid)
      const text =
        estimateWidth(group.name, labelFont) > labelSpace
          ? `${group.name.slice(0, Math.max(1, maxChars - 1))}…`
          : group.name
      const hitPad = unit * groupGap * 0.5
      const groupLevel = Math.max(
        ...group.plugins.map((id) => model.plugins[id].level)
      )
      const trackPad = Math.min(unit * 0.2, (a1 - a0) / 4)
      groupLayouts.push({
        key,
        a0,
        a1,
        mid,
        track: arcPath(c, trackR, a0 + inset + trackPad, a1 - inset - trackPad),
        hit: wedge(
          c,
          trackR - 4,
          labelR + labelSpace,
          a0 - hitPad,
          a1 + hitPad
        ),
        label: {
          x: f(lp.x),
          y: f(lp.y),
          rotate: f(
            ((leftHalf ? mid + Math.PI / 2 : mid - Math.PI / 2) * 180) / Math.PI
          ),
          anchor: leftHalf ? 'end' : 'start',
          text,
          visible: true,
        },
        delay:
          groupLevel < 0
            ? Math.round((mid / TAU) * SWEEP_MS)
            : Math.round(levelStart(Math.min(groupLevel, levels)) + 120),
      })
      angle = a1 + unit * groupGap
    }
    const pkgEnd = angle - unit * groupGap * 0.5
    const pMid = (pkgStart + pkgEnd) / 2
    const bottom = pMid > Math.PI / 2 && pMid < (Math.PI * 3) / 2
    const textR = packageR - 6 - (bottom ? 0 : pkgFont * 0.75)
    const textLength = (pkgEnd - pkgStart) * textR
    packageLayouts.push({
      name: band.name,
      short: band.label,
      band: arcPath(c, packageR, pkgStart, pkgEnd),
      textPath: arcPath(c, textR, pkgStart, pkgEnd, bottom),
      textLength,
      showText: estimateWidth(band.label, pkgFont) + 6 < textLength,
    })
    angle += unit * (pkgGap - groupGap)
  }

  // Safety net for very small panels: hide labels that would still collide,
  // the larger group wins.
  const minSep = (labelFont * 1.05) / labelR
  const order = [...groupLayouts].sort(
    (a, b) =>
      groups[groupIndex.get(b.key)!].plugins.length -
      groups[groupIndex.get(a.key)!].plugins.length
  )
  const placed: number[] = []
  for (const g of order) {
    const clash = placed.some((m) => {
      const d = Math.abs(m - g.mid)
      return Math.min(d, TAU - d) < minSep
    })
    g.label.visible = !clash
    if (!clash) placed.push(g.mid)
  }

  // Core ring, boot order clockwise from 12 o'clock.
  const coreLayouts: CoreLayout[] = model.core.map((node, i) => {
    const a = (i / model.core.length) * TAU
    const p = polar(c, coreR, a)
    const lp = polar(c, coreR + coreNodeR + 5, a)
    const sin = Math.sin(a)
    const cos = Math.cos(a)
    const anchor: 'start' | 'middle' | 'end' =
      Math.abs(sin) < 0.35 ? 'middle' : sin > 0 ? 'start' : 'end'
    return {
      id: node.id,
      angle: a,
      x: f(p.x),
      y: f(p.y),
      r: node.ghost ? coreNodeR * 0.85 : coreNodeR,
      label: {
        x: f(lp.x),
        // Text sits above the point at the top and below it at the bottom.
        y: f(
          lp.y +
            (cos < -0.35 ? labelFont * 0.8 : cos > 0.35 ? -2 : labelFont * 0.35)
        ),
        anchor,
      },
      delay: levelStart(node.level),
    }
  })
  const coreById = new Map(coreLayouts.map((n) => [n.id, n]))
  const dotById = new Map(dots.map((d) => [d.id, d]))

  const coreEdges: CoreEdgeLayout[] = []
  for (const node of model.core) {
    const to = coreById.get(node.id)!
    for (const w of node.waits) {
      const from = coreById.get(w)
      if (!from) continue
      const centre = { x: c, y: c }
      const ctrl = lerp(centre, lerp(from, to, 0.5), 0.45)
      coreEdges.push({
        from: w,
        to: node.id,
        d: `M${f(from.x)} ${f(from.y)}Q${f(ctrl.x)} ${f(ctrl.y)} ${f(to.x)} ${f(to.y)}`,
      })
    }
  }

  const links: LinkLayout[] = []
  for (const dot of dots) {
    for (const coreId of model.plugins[dot.id].coreDeps) {
      const node = coreById.get(coreId)
      if (!node) continue
      links.push({
        plugin: dot.id,
        core: coreId,
        d: linkPath(c, node, dot),
        delay: Math.max(0, dot.delay - 90),
      })
    }
  }

  if (compact) groupLayouts.forEach((g) => (g.label.visible = false))
  if (compact) packageLayouts.forEach((p) => (p.showText = false))

  return {
    size,
    compact,
    readoutR: (coreR - coreNodeR) * 0.88,
    c,
    radius,
    coreR,
    coreNodeR,
    dotR,
    rowGap,
    dotOuterR,
    dotInnerR,
    labelR,
    labelFont,
    packageR,
    dots,
    dotById,
    core: coreLayouts,
    coreById,
    coreEdges,
    links,
    groups: groupLayouts,
    groupByKey: new Map(groupLayouts.map((g) => [g.key, g])),
    packages: packageLayouts,
  }
}
