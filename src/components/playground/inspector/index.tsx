import type { FC, ReactNode } from 'react'

import clsx from 'clsx'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { useService, useServiceAtomValue } from '@/di'
import { PlaygroundService } from '@/services/playground'

import type { Target } from './focus'
import type { Family, Model } from './model'

import { DetailSheet, sheetSize } from './DetailSheet'
import { Diagram } from './Diagram'
import { matchPlugins, sameTarget } from './focus'
import { buildLayout, replayLength } from './layout'
import { ListView } from './ListView'
import {
  FAMILIES,
  FAMILY_LABEL,
  activeGroupKeys,
  buildModel,
  describeKinds,
} from './model'
import { useReplay } from './replay'
import { Timeline } from './Timeline'

const useMedia = (query: string, fallback: boolean) => {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? fallback : window.matchMedia(query).matches
  )
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

const useSize = () => {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    if (!el) return
    let frame = 0
    const read = () => {
      const { width, height } = el.getBoundingClientRect()
      setSize((s) =>
        Math.round(s.width) === Math.round(width) &&
        Math.round(s.height) === Math.round(height)
          ? s
          : { width, height }
      )
    }
    read()
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(read)
    })
    observer.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [el])
  return [setEl, size] as const
}

const Inspector: FC = () => {
  const playground = useService(PlaygroundService)
  const source = useServiceAtomValue(playground, 'inspectorSource')
  const signal = useServiceAtomValue(playground, 'editorSignal')
  const wide = useMedia('(min-width: 768px)', true)
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)', false)

  const model = useMemo<Model | null>(() => {
    if (!source) return null
    try {
      const inspection = source.read()
      return inspection && buildModel(inspection)
    } catch (error) {
      console.error(error)
      return null
    }
  }, [source])

  const [view, setView] = useState<'diagram' | 'list'>(() =>
    wide ? 'diagram' : 'list'
  )
  const [hover, setHover] = useState<Target | null>(null)
  const [pinned, setPinned] = useState<Target | null>(null)
  const [family, setFamily] = useState<Family | null>(null)
  const [query, setQuery] = useState('')
  const [readoutSize, setReadoutSize] = useState<{
    width: number
    height: number
  } | null>(null)

  // A new editor brings a new model: drop what pointed into the old one.
  useEffect(() => {
    setHover(null)
    setPinned(null)
  }, [model])

  useEffect(() => {
    if (!pinned) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const el = event.target as HTMLElement | null
      if (el?.isContentEditable || el?.closest?.('.cm-editor')) return
      setPinned(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned])

  const matches = useMemo(
    () => (model ? matchPlugins(model, family, query) : null),
    [model, family, query]
  )
  const rimMatches = useMemo(
    () =>
      matches && model
        ? model.rim.filter((id) => matches.has(id)).length +
          model.core.filter((n) => n.plugin !== null && matches.has(n.plugin))
            .length
        : null,
    [matches, model]
  )

  const live = signal.editorId === source?.id
  const activeKey = live
    ? `${signal.path.join('/')}|${signal.marks.join('/')}`
    : ''
  const active = useMemo(
    () =>
      model && live
        ? activeGroupKeys(model, signal.path, signal.marks)
        : new Set<string>(),
    // activeKey covers path and marks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, activeKey]
  )

  // Ripples follow the place of the edit, as of the last document change.
  const rippleGroups = useMemo(
    () =>
      model && live
        ? activeGroupKeys(model, signal.edit.path, signal.edit.marks)
        : new Set<string>(),
    // The edit place only changes together with docTick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, live, signal.docTick]
  )

  const select = useCallback((target: Target | null) => {
    setPinned((current) =>
      target && sameTarget(current, target) ? null : target
    )
  }, [])

  const [boxRef, box] = useSize()
  // With the sheet open, the diagram moves and shrinks into the space left
  // beside (or above) it. Below 480 px it is laid out at 480 and scaled
  // down, because a layout that small has no room for its text.
  const sheetOpen = pinned !== null
  const taken = sheetOpen ? sheetSize(box.width, box.height, !wide) : 0
  const freeW = wide ? box.width - taken : box.width
  const freeH = wide ? box.height : box.height - taken
  // On a narrow screen the panel is much wider than it is tall, so a square
  // that fits the height would be too small to draw. There the diagram takes
  // the full width and the area scrolls vertically.
  const scroll = !wide
  const fullSize = Math.floor(
    (scroll ? box.width : Math.min(box.width, box.height)) - 8
  )
  const size = Math.floor((scroll ? freeW : Math.min(freeW, freeH)) - 8)
  const layoutSize = Math.max(size, Math.min(480, fullSize))
  const stageScale = size / layoutSize
  const stageLeft = Math.round((freeW - size) / 2)
  const stageTop = scroll ? 4 : Math.round((freeH - size) / 2)
  const stageTransform = stageScale === 1 ? '' : `scale(${stageScale})`
  const stageRef = useRef<HTMLDivElement>(null)
  const lastStage = useRef<{ x: number; y: number; size: number } | null>(null)
  // FLIP: start from where the stage was on screen, then let CSS ease it
  // into place.
  useLayoutEffect(() => {
    const el = stageRef.current
    const prev = lastStage.current
    lastStage.current = { x: stageLeft, y: stageTop, size }
    if (!el || !prev || prev.size <= 0 || layoutSize <= 0) return
    if (prev.x === stageLeft && prev.y === stageTop && prev.size === size)
      return
    el.style.transition = 'none'
    el.style.transform = `translate(${prev.x - stageLeft}px, ${prev.y - stageTop}px) scale(${prev.size / layoutSize})`
    void el.offsetWidth
    el.style.transition = ''
    el.style.transform = stageTransform
  }, [stageLeft, stageTop, size, layoutSize, stageTransform])
  const layout = useMemo(
    () => (model && layoutSize > 160 ? buildLayout(model, layoutSize) : null),
    [model, layoutSize]
  )

  const svgRef = useRef<SVGSVGElement>(null)
  const playheadRef = useRef<HTMLDivElement>(null)
  const rangeRef = useRef<HTMLInputElement>(null)
  const total = model ? replayLength(model.levels.length) : 1
  const onTime = useCallback(
    (t: number) => {
      const el = playheadRef.current
      if (!el) return
      el.style.transform = `translateX(${(Math.min(t, total) / total) * 100}%)`
      el.dataset.time = String(t)
      if (rangeRef.current) rangeRef.current.value = String(t)
    },
    [total]
  )
  const replay = useReplay({
    svgRef,
    total,
    editorId: source?.id ?? null,
    ready: view === 'diagram' && layout !== null,
    reducedMotion,
    onTime,
  })

  const focus = hover ?? pinned

  if (!source || !model) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-500">
        Waiting for the editor…
      </div>
    )
  }

  return (
    <div className="insp relative flex h-full min-h-0 flex-col">
      <Toolbar
        view={view}
        setView={setView}
        query={query}
        setQuery={setQuery}
        count={rimMatches}
        family={family}
        setFamily={setFamily}
        model={model}
      />
      <div className="relative min-h-0 flex-1">
        {view === 'diagram' ? (
          <div
            ref={boxRef}
            className={clsx(
              'absolute inset-0',
              scroll && 'overflow-x-hidden overflow-y-auto'
            )}
          >
            {!layout && box.width > 0 && (
              <div className="flex h-full items-center justify-center px-4 text-center text-sm text-gray-500">
                Not enough room for the diagram here. Try the list view.
              </div>
            )}
            {layout && (
              <div
                ref={stageRef}
                className="insp-stage absolute"
                style={{
                  left: stageLeft,
                  top: stageTop,
                  width: layout.size,
                  height: layout.size,
                  transform: stageTransform,
                }}
              >
                <Diagram
                  model={model}
                  layout={layout}
                  focus={focus}
                  matches={matches}
                  active={active}
                  ripple={rippleGroups}
                  docTick={live ? signal.docTick : 0}
                  booting={replay.booting}
                  reducedMotion={reducedMotion}
                  svgRef={svgRef}
                  clear={readoutSize}
                  onHover={setHover}
                  onSelect={select}
                />
                <Readout
                  model={model}
                  focus={focus}
                  compact={layout.compact}
                  radius={layout.readoutR}
                  onSize={setReadoutSize}
                />
              </div>
            )}
          </div>
        ) : (
          <ListView
            model={model}
            matches={matches}
            active={active}
            selected={pinned}
            onSelect={select}
            sheetBelow={!wide && sheetOpen}
          />
        )}
        <DetailSheet
          model={model}
          target={pinned}
          read={source.read}
          readSlice={source.readSlice}
          onSelect={(t) => setPinned(t)}
          onClose={() => setPinned(null)}
          bottom={!wide}
        />
      </div>
      {view === 'diagram' && (
        <Timeline
          model={model}
          total={total}
          mode={replay.mode}
          playheadRef={playheadRef}
          rangeRef={rangeRef}
          onPlay={replay.play}
          onPause={replay.pause}
          onScrub={replay.scrub}
          breadcrumb={live ? signal : { path: [], marks: [] }}
        />
      )}
    </div>
  )
}

const Toolbar: FC<{
  view: 'diagram' | 'list'
  setView: (v: 'diagram' | 'list') => void
  query: string
  setQuery: (q: string) => void
  count: number | null
  family: Family | null
  setFamily: (f: Family | null) => void
  model: Model
}> = ({ view, setView, query, setQuery, count, family, setFamily, model }) => (
  <div className="flex flex-col gap-1.5 border-b border-gray-300 px-3 py-2 dark:border-gray-600">
    <div className="flex items-center gap-2">
      <div className="flex shrink-0 rounded-full bg-gray-200 p-0.5 dark:bg-gray-700">
        {(
          [
            ['diagram', 'donut_large', 'Diagram'],
            ['list', 'format_list_bulleted', 'List'],
          ] as const
        ).map(([value, icon, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={clsx(
              'flex h-7 items-center gap-1 rounded-full px-2.5 text-xs',
              view === value
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-gray-50'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-50'
            )}
          >
            <span className="material-symbols-outlined text-base!">{icon}</span>
            {label}
          </button>
        ))}
      </div>
      <label className="relative flex min-w-0 flex-1 items-center">
        <span className="material-symbols-outlined pointer-events-none absolute left-2 text-base! text-gray-500">
          search
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search plugins, groups, packages"
          aria-label="Search plugins"
          className="focus:border-nord10 dark:focus:border-nord8 h-8 w-full min-w-0 rounded-full border border-gray-300 bg-transparent pr-16 pl-8 text-xs outline-none dark:border-gray-600"
        />
        {count !== null && (
          <span className="pointer-events-none absolute right-3 font-mono text-[11px] text-gray-500 dark:text-gray-400">
            {count} {count === 1 ? 'match' : 'matches'}
          </span>
        )}
      </label>
    </div>
    <div className="-mx-3 flex items-center gap-x-1 gap-y-0.5 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
      {FAMILIES.filter((f) => model.familyCounts[f] > 0).map((f) => {
        const on = family === f
        return (
          <button
            key={f}
            type="button"
            aria-pressed={on}
            onClick={() => setFamily(on ? null : f)}
            className={clsx(
              'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap transition-colors',
              on
                ? 'bg-gray-800 text-white dark:bg-gray-100 dark:text-gray-900'
                : family
                  ? 'text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200'
                  : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
            )}
          >
            <span
              className={`insp-swatch k-${f} inline-block h-2 w-2 rounded-full`}
            />
            {FAMILY_LABEL[f][1]}
            <span className="font-mono opacity-60">
              {model.familyCounts[f]}
            </span>
          </button>
        )
      })}
    </div>
  </div>
)

/// Cut the middle out of a name, so both its start and its `<…>` tail stay.
const truncateMiddle = (text: string, max: number) => {
  if (text.length <= max) return text
  const keep = Math.max(2, max - 1)
  const head = Math.ceil(keep / 2)
  return `${text.slice(0, head)}…${text.slice(text.length - (keep - head))}`
}

const Swatch: FC<{ family: Family }> = ({ family }) => (
  <span
    className={`insp-swatch k-${family} inline-block h-2 w-2 shrink-0 rounded-full`}
  />
)

const Readout: FC<{
  model: Model
  focus: Target | null
  radius: number
  compact: boolean
  onSize: (size: { width: number; height: number }) => void
}> = ({ model, focus, radius, compact, onSize }) => {
  const innerRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return
    const report = () =>
      onSize({ width: el.offsetWidth, height: el.offsetHeight })
    report()
    const observer = new ResizeObserver(report)
    observer.observe(el)
    return () => observer.disconnect()
  }, [onSize])
  // The text box sits inside the clean disc: a wide, short rectangle.
  const width = radius * 1.6
  const font = Math.max(10, Math.min(13, radius / 7.5))
  const monoChars = Math.floor(width / (font * 0.62))
  const muted = 'text-gray-500 dark:text-gray-400'
  const strong = 'text-gray-900 dark:text-gray-50'
  let body: ReactNode

  if (compact) {
    const name = !focus
      ? null
      : focus.type === 'plugin'
        ? model.plugins[focus.id].displayName
        : focus.type === 'group'
          ? model.groupByKey.get(focus.key)?.name
          : model.coreById.get(focus.id)?.name
    body = name ? (
      <div className={clsx('font-mono text-[10px] leading-tight', strong)}>
        {truncateMiddle(name, Math.floor(width / 6.2))}
      </div>
    ) : (
      <>
        <div
          className={clsx(
            'text-xl leading-none font-light tabular-nums',
            strong
          )}
        >
          {model.plugins.length}
        </div>
        <div className={clsx('text-[10px]', muted)}>plugins</div>
      </>
    )
  } else if (!focus) {
    const groups = model.groups.filter((g) => !g.ungrouped).length
    body = (
      <>
        <div
          className={clsx(
            'text-[2.6em] leading-none font-light tracking-tight tabular-nums',
            strong
          )}
        >
          {model.plugins.length}
        </div>
        <div className="mt-0.5 text-[1.05em] text-gray-700 dark:text-gray-200">
          plugins
        </div>
        <div className={clsx('mt-1.5 text-[0.9em]', muted)}>
          {groups} groups · {model.packages.length + 1} packages
        </div>
        <div className={clsx('text-[0.9em]', muted)}>
          booted in{' '}
          <span className="font-mono text-gray-700 dark:text-gray-200">
            {model.bootMs} ms
          </span>
        </div>
      </>
    )
  } else if (focus.type === 'plugin') {
    const p = model.plugins[focus.id]
    const name = p.target
      ? `${p.target}${p.label ? ` | ${p.label}` : ''}`
      : p.displayName
    body = (
      <>
        <div
          className={clsx(
            'flex items-center justify-center gap-1 text-[0.8em] tracking-wider uppercase',
            muted
          )}
        >
          {!p.core && <Swatch family={p.family} />}
          {p.core ? 'core' : FAMILY_LABEL[p.family][0]}
        </div>
        {/* Two lines at most: the kind, then the name cut in the middle. */}
        <div className="mt-1 font-mono text-[1em] leading-tight">
          {p.target && <div className={muted}>{p.kind}</div>}
          <div className={clsx('font-semibold whitespace-nowrap', strong)}>
            {truncateMiddle(name, monoChars)}
          </div>
        </div>
        <div className={clsx('mt-1 truncate text-[0.85em]', muted)}>
          {p.pkgShort}
          {p.group && ` · ${p.group}`}
        </div>
      </>
    )
  } else if (focus.type === 'group') {
    const g = model.groupByKey.get(focus.key)!
    const kinds = describeKinds(g)
    body = (
      <>
        <div
          className={clsx('text-[1.25em] leading-tight font-semibold', strong)}
        >
          {g.name}
        </div>
        <div className={clsx('text-[0.85em]', muted)}>
          {g.plugins.length} {g.plugins.length === 1 ? 'plugin' : 'plugins'}
          {g.ungrouped && ' · no group'}
        </div>
        <div
          className={clsx(
            'mx-auto mt-1.5 grid w-fit gap-x-3 gap-y-0 text-left text-[0.8em] leading-snug text-gray-700 dark:text-gray-200',
            kinds.length > 3 ? 'grid-cols-2' : 'grid-cols-1'
          )}
        >
          {kinds.map((k) => (
            <span
              key={k.family}
              className="flex items-center gap-1 whitespace-nowrap"
            >
              <Swatch family={k.family} />
              {k.count} {k.short}
            </span>
          ))}
        </div>
      </>
    )
  } else {
    const n = model.coreById.get(focus.id)!
    body = (
      <>
        <div className={clsx('text-[0.8em] tracking-wider uppercase', muted)}>
          {n.ghost ? 'no metadata' : 'core'}
        </div>
        <div
          className={clsx(
            'mt-0.5 text-[1.25em] leading-tight font-semibold',
            strong
          )}
        >
          {n.name}
        </div>
        <div className={clsx('font-mono text-[0.85em]', muted)}>
          {n.timer}
          {n.duration !== null && ` · ${n.duration} ms`}
        </div>
        <div className="mt-1 text-[0.85em] text-gray-700 dark:text-gray-200">
          {n.dependants.length} dependants
        </div>
      </>
    )
  }
  return (
    <div
      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center"
      style={{ width, fontSize: font }}
    >
      <div ref={innerRef} className="inline-block max-w-full align-middle">
        {body}
      </div>
    </div>
  )
}

export default Inspector
