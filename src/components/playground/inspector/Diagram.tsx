import type { FC, KeyboardEvent, RefObject } from 'react'

import clsx from 'clsx'
import { memo, useEffect, useMemo, useRef } from 'react'

import type { Target } from './focus'
import type { Layout } from './layout'
import type { Model } from './model'

import { computeLit, linkKey } from './focus'
import { chordPath } from './layout'

const CLEAR_PAD = 14

interface DiagramProps {
  model: Model
  layout: Layout
  focus: Target | null
  /// Plugins that pass the kind filter / search, or null for no filter.
  matches: Set<number> | null
  active: Set<string>
  /// Groups that ripple on a document change: where the edit happened.
  ripple: Set<string>
  docTick: number
  booting: boolean
  reducedMotion: boolean
  svgRef: RefObject<SVGSVGElement | null>
  /// Size of the centre readout's text, to keep clear of lines.
  clear: { width: number; height: number } | null
  onHover: (target: Target | null) => void
  onSelect: (target: Target | null) => void
}

const keyActivate = (fn: () => void) => (event: KeyboardEvent<SVGGElement>) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    fn()
  }
}

export const Diagram: FC<DiagramProps> = ({
  model,
  layout,
  focus,
  matches,
  active,
  ripple,
  docTick,
  booting,
  reducedMotion,
  svgRef,
  clear,
  onHover,
  onSelect,
}) => {
  const lit = useMemo(
    () => (focus ? computeLit(model, focus) : null),
    [model, focus]
  )

  const activePlugins = useMemo(() => {
    const set = new Set<number>()
    for (const key of active)
      model.groupByKey.get(key)?.plugins.forEach((id) => set.add(id))
    return set
  }, [model, active])

  // One ripple per document change, on the groups the edit was in.
  const rippleRefs = useRef(new Map<string, SVGPathElement>())
  const lastTick = useRef(docTick)
  useEffect(() => {
    if (docTick === lastTick.current) return
    lastTick.current = docTick
    if (reducedMotion || booting) return
    const svg = svgRef.current
    for (const key of ripple) {
      rippleRefs.current.get(key)?.animate(
        [
          { opacity: 0.9, strokeWidth: 3 },
          { opacity: 0, strokeWidth: layout.rowGap * 5 },
        ],
        { duration: 700, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }
      )
      const index = model.groups.findIndex((g) => g.key === key)
      svg
        ?.querySelectorAll<SVGCircleElement>(`.insp-dot[data-g="${index}"]`)
        .forEach((dot, i) => {
          dot.animate(
            [
              { transform: 'scale(1)' },
              { transform: 'scale(2)' },
              { transform: 'scale(1)' },
            ],
            { duration: 420, delay: i * 18, easing: 'ease-out' }
          )
        })
    }
  }, [docTick, ripple, booting, reducedMotion, layout, model, svgRef])

  const groupIndex = useMemo(
    () => new Map(model.groups.map((g, i) => [g.key, i])),
    [model]
  )

  const { c, labelFont } = layout
  const filtered = matches !== null

  return (
    <svg
      ref={svgRef}
      className={clsx(
        'insp-svg',
        lit && 'has-focus',
        filtered && 'has-filter',
        booting && 'is-booting'
      )}
      width={layout.size}
      height={layout.size}
      viewBox={`0 0 ${layout.size} ${layout.size}`}
      aria-label={`Plugin map: ${model.plugins.length} plugins around ${model.core.length} core timers`}
    >
      <rect
        width={layout.size}
        height={layout.size}
        fill="transparent"
        onClick={() => onSelect(null)}
        onMouseEnter={() => onHover(null)}
      />

      {/* Package bands */}
      <g>
        {layout.packages.map((pkg, i) => (
          <g key={pkg.name}>
            <path
              d={pkg.band}
              className="insp-pkg"
              stroke={i % 2 ? 'var(--i-pkg-2)' : 'var(--i-pkg-1)'}
            />
            <path id={`insp-pkg-${i}`} d={pkg.textPath} fill="none" />
            {pkg.showText && (
              <text
                className="insp-pkg-text"
                fontSize={labelFont - 1}
                aria-hidden
              >
                <textPath
                  href={`#insp-pkg-${i}`}
                  startOffset="50%"
                  textAnchor="middle"
                >
                  {pkg.short}
                </textPath>
              </text>
            )}
          </g>
        ))}
      </g>

      <defs>
        <filter
          id="insp-soft-edge"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur stdDeviation={6} />
        </filter>
      </defs>
      {/* Links, rim -> core */}
      <Links
        layout={layout}
        lit={lit?.links ?? null}
        activePlugins={activePlugins}
        matches={matches}
      />

      {/* Rim-to-rim links, only for what is in focus */}
      {lit && lit.chords.length > 0 && (
        <g>
          {lit.chords.map(([a, b, consumer]) => {
            const pa = layout.dotById.get(a)
            const pb = layout.dotById.get(b)
            if (!pa || !pb) return null
            return (
              <path
                key={`${a}-${b}`}
                d={chordPath(c, pa, pb)}
                className={clsx(
                  'insp-chord',
                  `k-${model.plugins[consumer].family}`
                )}
              />
            )
          })}
        </g>
      )}

      {/* Core-to-core edges */}
      <g>
        {layout.coreEdges.map((edge) => {
          const to = layout.coreById.get(edge.to)!
          return (
            <path
              key={`${edge.from}-${edge.to}`}
              d={edge.d}
              pathLength={1}
              className={clsx(
                'insp-core-edge',
                lit?.cores.has(edge.from) && lit?.cores.has(edge.to) && 'is-lit'
              )}
              style={{ ['--d' as string]: `${to.delay}ms` }}
            />
          )
        })}
      </g>

      {/* A panel-coloured patch with a soft edge, sized to the centre
          readout: lines pass under it, so the text always sits on a clean
          background while the links stay visible everywhere else. One
          element, one blur. */}
      {clear && (
        <rect
          x={c - clear.width / 2 - CLEAR_PAD}
          y={c - clear.height / 2 - CLEAR_PAD}
          width={clear.width + CLEAR_PAD * 2}
          height={clear.height + CLEAR_PAD * 2}
          rx={CLEAR_PAD * 1.5}
          style={{ fill: 'var(--i-bg)' }}
          filter="url(#insp-soft-edge)"
          pointerEvents="none"
        />
      )}

      {/* Groups: track, ripple, label, hit area */}
      <g>
        {layout.groups.map((g) => {
          const group = model.groupByKey.get(g.key)!
          const isLit = lit?.groups.has(g.key) ?? false
          const isActive = active.has(g.key)
          const isOut =
            matches !== null && !group.plugins.some((id) => matches.has(id))
          const target: Target = { type: 'group', key: g.key }
          return (
            <g
              key={g.key}
              className="insp-group"
              tabIndex={0}
              // SVG has no <button>; this group acts as one.
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
              role="button"
              aria-label={`${group.name}${group.ungrouped ? ' (no group)' : ''}: ${group.plugins.length} ${group.plugins.length === 1 ? 'plugin' : 'plugins'}`}
              onMouseEnter={() => onHover(target)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(target)}
              onBlur={() => onHover(null)}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(target)
              }}
              onKeyDown={keyActivate(() => onSelect(target))}
              style={{ ['--d' as string]: `${g.delay}ms` }}
            >
              <path d={g.hit} className="insp-hit" />
              <path
                d={g.track}
                className={clsx(
                  'insp-track',
                  isLit && 'is-lit',
                  isActive && 'is-active'
                )}
              />
              <path
                d={g.track}
                className="insp-ripple"
                ref={(el) => {
                  if (el) rippleRefs.current.set(g.key, el)
                  else rippleRefs.current.delete(g.key)
                }}
              />
              {!layout.compact && (
                <text
                  x={g.label.x}
                  y={g.label.y}
                  fontSize={labelFont}
                  textAnchor={g.label.anchor}
                  transform={`rotate(${g.label.rotate} ${g.label.x} ${g.label.y})`}
                  className={clsx(
                    'insp-label',
                    group.ungrouped && 'is-ungrouped',
                    !g.label.visible && !isLit && !isActive && 'is-hidden',
                    isLit && 'is-lit',
                    isActive && 'is-active',
                    isOut && 'is-out'
                  )}
                >
                  {g.label.text}
                </text>
              )}
            </g>
          )
        })}
      </g>

      {/* Dots */}
      <g aria-hidden>
        {layout.dots.map((dot) => {
          const p = model.plugins[dot.id]
          return (
            <circle
              key={dot.id}
              cx={dot.x}
              cy={dot.y}
              r={layout.dotR}
              data-g={groupIndex.get(p.groupKey)}
              className={clsx(
                'insp-dot',
                `k-${p.family}`,
                lit?.plugins.has(dot.id) && 'is-lit',
                lit?.focusPlugin === dot.id && 'is-focus',
                matches && !matches.has(dot.id) && 'is-out',
                activePlugins.has(dot.id) && 'is-active'
              )}
              style={{ ['--d' as string]: `${dot.delay}ms` }}
            />
          )
        })}
      </g>
      {/* Larger, invisible hit targets for the dots */}
      <g aria-hidden>
        {layout.dots.map((dot) => {
          const target: Target = { type: 'plugin', id: dot.id }
          return (
            <circle
              key={dot.id}
              cx={dot.x}
              cy={dot.y}
              r={layout.rowGap * 0.55}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => onHover(target)}
              onMouseLeave={() => onHover(null)}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(target)
              }}
            />
          )
        })}
      </g>

      {/* Core */}
      <g>
        {layout.core.map((node) => {
          const info = model.coreById.get(node.id)!
          const target: Target = { type: 'core', id: node.id }
          const isLit = lit?.cores.has(node.id) ?? false
          const isOut =
            matches !== null &&
            (info.plugin === null || !matches.has(info.plugin))
          return (
            <g
              key={node.id}
              className={clsx(
                'insp-core',
                info.ghost && 'is-ghost',
                isOut && 'is-out'
              )}
              tabIndex={0}
              // SVG has no <button>; this group acts as one.
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
              role="button"
              aria-label={`${info.name}, timer ${info.timer}${info.ghost ? ', no metadata' : ''}, ${info.dependants.length} dependants`}
              onMouseEnter={() => onHover(target)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(target)}
              onBlur={() => onHover(null)}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(target)
              }}
              onKeyDown={keyActivate(() => onSelect(target))}
              style={{ ['--d' as string]: `${node.delay}ms` }}
            >
              {info.ghost && <title>{`${info.timer}: no metadata`}</title>}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r}
                className="insp-core-wave"
              />
              <g className={clsx('insp-core-pop', isLit && 'is-lit')}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r + 6}
                  fill="transparent"
                  className="cursor-pointer"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  className="insp-core-ring"
                  strokeWidth={isLit ? 2.5 : undefined}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={Math.max(1.5, node.r * 0.32)}
                  className="insp-core-dot"
                />
              </g>
              {!layout.compact && (
                <text
                  x={node.label.x}
                  y={node.label.y}
                  fontSize={labelFont}
                  textAnchor={node.label.anchor}
                  className={clsx('insp-core-label', isLit && 'is-lit')}
                >
                  {info.name}
                </text>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

interface LinksProps {
  layout: Layout
  lit: Set<string> | null
  activePlugins: Set<number>
  matches: Set<number> | null
}

const Links = memo(function Links({
  layout,
  lit,
  activePlugins,
  matches,
}: LinksProps) {
  return (
    <g>
      {layout.links.map((link) => (
        <path
          key={linkKey(link.plugin, link.core)}
          d={link.d}
          pathLength={1}
          className={clsx(
            'insp-link',
            lit?.has(linkKey(link.plugin, link.core)) && 'is-lit',
            activePlugins.has(link.plugin) && 'is-active',
            matches && !matches.has(link.plugin) && 'is-out'
          )}
          style={{ ['--d' as string]: `${link.delay}ms` }}
        />
      ))}
    </g>
  )
})
