import type { FC, RefObject } from 'react'

import clsx from 'clsx'

import type { Model } from './model'
import type { ReplayMode } from './replay'

import { levelStart } from './layout'

interface TimelineProps {
  model: Model
  total: number
  mode: ReplayMode
  playheadRef: RefObject<HTMLDivElement | null>
  rangeRef: RefObject<HTMLInputElement | null>
  onPlay: () => void
  onPause: () => void
  onScrub: (time: number, end?: boolean) => void
  breadcrumb: { path: string[]; marks: string[] }
}

const formatMs = (ms: number | null) => (ms === null ? '—' : `${ms} ms`)

export const Timeline: FC<TimelineProps> = ({
  model,
  total,
  mode,
  playheadRef,
  rangeRef,
  onPlay,
  onPause,
  onScrub,
  breadcrumb,
}) => {
  const ticks = [
    {
      key: 'setup',
      at: 0,
      name: 'setup',
      title: `${model.rim.filter((id) => model.plugins[id].level < 0).length} plugins that wait on no timer`,
      ms: '0 ms',
    },
    ...model.levels.map((level) => {
      const names = level.timers.map((t) => t.name)
      const ms = level.timers
        .map((t) => t.ms)
        .filter((n): n is number => n !== null)
      return {
        key: `level-${level.level}`,
        at: levelStart(level.level),
        name: names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0],
        title: level.timers
          .map(
            (t) =>
              `${t.id}${t.ghost ? ' (no metadata)' : ''}: done at ${formatMs(t.ms)}`
          )
          .join('\n'),
        ms: ms.length ? formatMs(Math.max(...ms)) : '—',
      }
    }),
  ]

  const path = breadcrumb.path.filter((n) => n !== 'doc')

  return (
    <div className="flex flex-col gap-1.5 border-t border-gray-300 px-3 pt-2 pb-2 dark:border-gray-600">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={mode === 'playing' ? onPause : onPlay}
          className="hover:bg-nord6/70 dark:hover:bg-nord3/70 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-700 dark:text-gray-200"
          aria-label={
            mode === 'playing'
              ? 'Pause boot replay'
              : mode === 'idle'
                ? 'Replay boot'
                : 'Resume boot replay'
          }
        >
          <span className="material-symbols-outlined text-xl!">
            {mode === 'playing'
              ? 'pause'
              : mode === 'idle'
                ? 'replay'
                : 'play_arrow'}
          </span>
        </button>
        <div className="insp-timeline @container relative h-11 flex-1">
          <div className="absolute top-[9px] right-0 left-0 h-[2px] rounded bg-gray-300 dark:bg-gray-600" />
          {ticks.map((tick, i) => {
            const left = (tick.at / total) * 100
            return (
              <div
                key={tick.key}
                className="absolute top-[4px]"
                style={{ left: `${left}%` }}
                title={tick.title}
              >
                <div className="h-3 w-px bg-gray-500 dark:bg-gray-400" />
                <div
                  className={clsx(
                    'absolute top-3.5 text-[10px] leading-tight whitespace-nowrap',
                    i === 0 ? 'left-0' : '-translate-x-1/2'
                  )}
                >
                  <div className="hidden text-gray-700 @lg:block dark:text-gray-200">
                    {tick.name}
                  </div>
                  <div className="font-mono text-gray-500 dark:text-gray-400">
                    {tick.ms}
                  </div>
                </div>
              </div>
            )
          })}
          <div
            ref={playheadRef}
            className="insp-playhead pointer-events-none absolute top-0 left-0 h-6 w-full"
            style={{ transform: 'translateX(100%)' }}
          >
            <div className="bg-nord10 dark:bg-nord8 absolute top-0 -left-[1px] h-6 w-[2px] rounded" />
            <div className="bg-nord10 dark:bg-nord8 absolute top-[6px] -left-[5px] h-[10px] w-[10px] rounded-full shadow" />
          </div>
          {/* The native range input takes pointer and keyboard. */}
          <input
            ref={rangeRef}
            type="range"
            min={0}
            max={total}
            step="any"
            defaultValue={total}
            aria-label="Boot replay position"
            className="insp-range absolute inset-x-0 top-0 h-6 w-full cursor-ew-resize opacity-0"
            onInput={(event) => onScrub(Number(event.currentTarget.value))}
            onPointerUp={(event) =>
              onScrub(Number(event.currentTarget.value), true)
            }
            onKeyUp={(event) =>
              onScrub(Number(event.currentTarget.value), true)
            }
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 pl-10 text-[11px] text-gray-500 dark:text-gray-400">
        <span className="shrink-0">
          {model.bootMs} ms, replayed in slow motion
        </span>
        <span
          className="truncate text-right font-mono text-gray-700 dark:text-gray-200"
          title="Where the cursor is"
        >
          {path.length ? (
            <>
              <span className="text-gray-500 dark:text-gray-400">doc › </span>
              {path.join(' › ')}
              {breadcrumb.marks.length > 0 && (
                <span className="text-nord12">
                  {' + '}
                  {breadcrumb.marks.join(' + ')}
                </span>
              )}
            </>
          ) : (
            'click into the editor'
          )}
        </span>
      </div>
    </div>
  )
}
