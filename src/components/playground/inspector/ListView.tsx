import type { FC } from 'react'

import clsx from 'clsx'

import type { Target } from './focus'
import type { Model } from './model'

import { sameTarget } from './focus'

interface ListViewProps {
  model: Model
  matches: Set<number> | null
  active: Set<string>
  selected: Target | null
  onSelect: (target: Target) => void
  /// A bottom sheet covers the lower part of the list: leave scroll room
  /// for it, so the last rows can still be reached.
  sheetBelow?: boolean
}

const rowClass = (on: boolean) =>
  clsx(
    'flex w-full items-center gap-2 rounded px-2 py-1 text-left',
    on
      ? 'bg-nord8/30 dark:bg-nord9/30'
      : 'hover:bg-gray-200/70 dark:hover:bg-gray-700/70'
  )

export const ListView: FC<ListViewProps> = ({
  model,
  matches,
  active,
  selected,
  onSelect,
  sheetBelow = false,
}) => {
  const visible = (id: number) => !matches || matches.has(id)
  const coreVisible = model.core.filter(
    (n) => !matches || (n.plugin !== null && matches.has(n.plugin))
  )
  return (
    <div className="h-full overflow-y-auto px-3 py-2 text-sm">
      {coreVisible.length > 0 && (
        <section className="mb-3">
          <h3 className="px-2 py-1 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400">
            Core · boot order
          </h3>
          <ul>
            {coreVisible.map((n) => {
              const target: Target = { type: 'core', id: n.id }
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    className={rowClass(sameTarget(selected, target))}
                    onClick={() => onSelect(target)}
                  >
                    <span
                      className={clsx(
                        'inline-block h-2.5 w-2.5 shrink-0 rounded-full border',
                        n.ghost
                          ? 'border-dashed border-gray-400'
                          : 'border-nord10 dark:border-nord8'
                      )}
                    />
                    <span className={clsx('font-mono', n.ghost && 'italic')}>
                      {n.name}
                    </span>
                    <span className="ml-auto font-mono text-xs text-gray-500 dark:text-gray-400">
                      {n.ghost ? 'no metadata' : `${n.duration} ms`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {model.packages.map((pkg) => {
        const groups = pkg.groups
          .map((key) => model.groupByKey.get(key)!)
          .map((g) => ({ g, ids: g.plugins.filter(visible) }))
          .filter(({ ids }) => ids.length > 0)
        if (!groups.length) return null
        return (
          <section key={pkg.name} className="mb-3">
            <h3 className="px-2 py-1 font-mono text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              {pkg.name}
            </h3>
            {groups.map(({ g, ids }) => {
              const target: Target = { type: 'group', key: g.key }
              return (
                <div key={g.key} className="mb-1">
                  <button
                    type="button"
                    className={clsx(
                      rowClass(sameTarget(selected, target)),
                      'font-semibold'
                    )}
                    onClick={() => onSelect(target)}
                  >
                    <span className={clsx(g.ungrouped && 'italic')}>
                      {g.name}
                    </span>
                    {active.has(g.key) && (
                      <span className="bg-nord12/80 rounded-full px-1.5 text-[10px] font-normal text-white">
                        cursor
                      </span>
                    )}
                    <span className="ml-auto text-xs font-normal text-gray-500 dark:text-gray-400">
                      {ids.length}
                    </span>
                  </button>
                  <ul className="ml-3 border-l border-gray-300 pl-1 dark:border-gray-600">
                    {ids.map((id) => {
                      const p = model.plugins[id]
                      const t: Target = { type: 'plugin', id }
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            className={clsx(
                              rowClass(sameTarget(selected, t)),
                              'py-0.5 font-mono text-xs'
                            )}
                            onClick={() => onSelect(t)}
                          >
                            <span
                              className={`insp-swatch k-${p.family} inline-block h-2 w-2 shrink-0 rounded-full`}
                            />
                            <span className="min-w-0 break-all">
                              {p.displayName}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </section>
        )
      })}
      {/* Same height as the sheet, see `sheetSize`. */}
      {sheetBelow && <div aria-hidden className="h-[55%]" />}
    </div>
  )
}
