import type { Telemetry } from '@milkdown/kit/ctx'
import type { FC, ReactNode } from 'react'

import clsx from 'clsx'
import { useMemo, useState } from 'react'

import type { Target } from './focus'
import type { Model, PluginNode, TimerInfo } from './model'
import type { Preview } from './preview'

import { FAMILY_LABEL, describeKinds } from './model'
import { preview } from './preview'

interface DetailSheetProps {
  model: Model
  target: Target | null
  read: () => Telemetry[]
  onSelect: (target: Target) => void
  onClose: () => void
  /// Narrow layouts show the sheet from the bottom. Keep the sizes in sync
  /// with `sheetSize` below, which the diagram uses to make room.
  bottom: boolean
}

/// Space the open sheet takes from the panel body, in px.
export const sheetSize = (width: number, height: number, bottom: boolean) =>
  bottom ? height * 0.55 : Math.min(300, width * 0.5)

export const DetailSheet: FC<DetailSheetProps> = ({
  model,
  target,
  read,
  onSelect,
  onClose,
  bottom,
}) => {
  const open = target !== null
  return (
    <aside
      aria-label="Details"
      aria-hidden={!open}
      className={clsx(
        'insp-sheet absolute z-20 flex flex-col overflow-hidden shadow-xl',
        'border-gray-300 dark:border-gray-600',
        bottom
          ? 'inset-x-0 bottom-0 h-[55%] rounded-t-xl border-t'
          : 'top-0 right-0 bottom-0 w-[min(300px,50%)] border-l',
        open
          ? 'translate-x-0 translate-y-0 opacity-100'
          : clsx(
              'pointer-events-none opacity-0',
              bottom ? 'translate-y-8' : 'translate-x-8'
            )
      )}
    >
      {target && (
        <Body
          key={JSON.stringify(target)}
          model={model}
          target={target}
          read={read}
          onSelect={onSelect}
          onClose={onClose}
        />
      )}
    </aside>
  )
}

const Body: FC<Omit<DetailSheetProps, 'bottom'> & { target: Target }> = ({
  model,
  target,
  read,
  onSelect,
  onClose,
}) => {
  let content: ReactNode = null
  if (target.type === 'group') {
    content = (
      <GroupBody model={model} groupKey={target.key} onSelect={onSelect} />
    )
  } else if (target.type === 'core') {
    const node = model.coreById.get(target.id)
    if (node && node.plugin !== null) {
      content = (
        <PluginBody
          model={model}
          plugin={model.plugins[node.plugin]}
          read={read}
          onSelect={onSelect}
        />
      )
    } else if (node) {
      content = <GhostBody model={model} id={node.id} onSelect={onSelect} />
    }
  } else {
    content = (
      <PluginBody
        model={model}
        plugin={model.plugins[target.id]}
        read={read}
        onSelect={onSelect}
      />
    )
  }
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details"
        className="hover:bg-nord6/70 dark:hover:bg-nord3/70 absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full text-gray-600 dark:text-gray-300"
      >
        <span className="material-symbols-outlined text-lg!">close</span>
      </button>
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-5 text-sm">
        {content}
      </div>
    </>
  )
}

const Swatch: FC<{ family: string; className?: string }> = ({
  family,
  className,
}) => (
  <span
    className={clsx(
      `insp-swatch k-${family} inline-block h-2.5 w-2.5 shrink-0 rounded-full`,
      className
    )}
  />
)

const Section: FC<{
  title: string
  extra?: ReactNode
  children: ReactNode
}> = ({ title, extra, children }) => (
  <section className="mt-4">
    <h4 className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400">
      <span>{title}</span>
      {extra}
    </h4>
    {children}
  </section>
)

const Empty = () => (
  <div className="text-xs text-gray-400 italic dark:text-gray-500">none</div>
)

const LinkButton: FC<{
  onClick?: () => void
  children: ReactNode
  className?: string
  title?: string
}> = ({ onClick, children, className, title }) =>
  onClick ? (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={clsx(
        'text-nord10 dark:text-nord8 text-left underline-offset-2 hover:underline',
        className
      )}
    >
      {children}
    </button>
  ) : (
    <span className={className} title={title}>
      {children}
    </span>
  )

const TimerRows: FC<{
  timers: TimerInfo[]
  model: Model
  onSelect: (t: Target) => void
}> = ({ timers, model, onSelect }) =>
  timers.length ? (
    <ul className="space-y-1">
      {timers.map((t) => (
        <li
          key={t.name}
          className="flex items-baseline gap-2 font-mono text-xs"
        >
          <LinkButton
            onClick={
              model.coreById.has(t.name)
                ? () => onSelect({ type: 'core', id: t.name })
                : undefined
            }
          >
            {t.name}
          </LinkButton>
          <span className="text-gray-500 dark:text-gray-400">
            {t.duration} ms
          </span>
          <span
            className={clsx(
              'ml-auto rounded px-1.5 text-[10px]',
              t.status === 'resolved'
                ? 'bg-nord14/25 text-gray-700 dark:text-gray-200'
                : 'bg-nord13/30 text-gray-700 dark:text-gray-200'
            )}
          >
            {t.status}
          </span>
        </li>
      ))}
    </ul>
  ) : (
    <Empty />
  )

const SliceRows: FC<{
  slices: { name: string; preview: Preview }[]
  model: Model
  self: number
  onSelect: (t: Target) => void
}> = ({ slices, model, self, onSelect }) => {
  if (!slices.length) return <Empty />
  return (
    <ul className="space-y-1.5">
      {slices.map((slice) => {
        const owners = model.sliceOwners.get(slice.name) ?? []
        const owner = owners.find(
          (o) => !(o.type === 'plugin' && o.id === self)
        )
        const select = owner
          ? () =>
              onSelect(
                owner.type === 'ghost'
                  ? { type: 'core', id: owner.id }
                  : { type: 'plugin', id: owner.id }
              )
          : undefined
        return (
          <li key={slice.name} className="text-xs">
            <div className="flex items-baseline gap-2">
              <LinkButton
                onClick={select}
                className="truncate font-mono font-semibold"
                title={
                  owner
                    ? `Injected by ${owner.type === 'ghost' ? owner.id : model.plugins[owner.id].displayName}`
                    : owners.length
                      ? 'Injected by this plugin'
                      : 'Injected by a plugin without metadata'
                }
              >
                {slice.name}
              </LinkButton>
              <span className="ml-auto shrink-0 rounded bg-gray-200 px-1.5 font-mono text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {slice.preview.tag}
              </span>
            </div>
            <div className="truncate font-mono text-[11px] text-gray-500 dark:text-gray-400">
              {slice.preview.text}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const PluginBody: FC<{
  model: Model
  plugin: PluginNode
  read: () => Telemetry[]
  onSelect: (t: Target) => void
}> = ({ model, plugin, read, onSelect }) => {
  const [version, setVersion] = useState(0)
  // Read slice values now, keep only their previews.
  const values = useMemo(() => {
    void version
    let entry: Telemetry | undefined
    try {
      entry = read()[plugin.id]
    } catch {
      entry = undefined
    }
    if (!entry || entry.metadata.displayName !== plugin.displayName) return null
    const map = (list: { name: string; value: unknown }[]) =>
      list.map(({ name, value }) => ({ name, preview: preview(value) }))
    return {
      injected: map(entry.injectedSlices),
      consumed: map(entry.consumedSlices).filter(
        (s) => !plugin.injected.includes(s.name)
      ),
      additional: entry.metadata.additional
        ? Object.entries(entry.metadata.additional).map(([name, value]) => ({
            name,
            preview: preview(value),
          }))
        : [],
    }
  }, [read, plugin, version])

  const group = model.groupByKey.get(plugin.groupKey)
  const cores = model.core.filter((n) => n.plugin === plugin.id)

  return (
    <div>
      <div className="flex items-center gap-2 pr-8 text-xs text-gray-500 dark:text-gray-400">
        {plugin.core ? (
          <span className="rounded-full border border-current px-2 py-px text-[10px] tracking-wider uppercase">
            core
          </span>
        ) : (
          <>
            <Swatch family={plugin.family} />
            <span>{FAMILY_LABEL[plugin.family][0]}</span>
          </>
        )}
        {plugin.kind !== plugin.displayName &&
          plugin.kind.toLowerCase() !== plugin.family && (
            <span className="font-mono">· {plugin.kind}</span>
          )}
      </div>
      <h3 className="mt-1 font-mono text-base leading-snug font-semibold break-all text-gray-900 dark:text-gray-50">
        {plugin.displayName}
      </h3>
      <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-gray-600 dark:text-gray-300">
        <span className="font-mono">{plugin.pkg}</span>
        {plugin.group && group && !plugin.core && (
          <>
            <span>·</span>
            <LinkButton
              onClick={() => onSelect({ type: 'group', key: group.key })}
            >
              {plugin.group}
            </LinkButton>
          </>
        )}
        {plugin.group && plugin.core && (
          <>
            <span>·</span>
            <span>{plugin.group}</span>
          </>
        )}
      </div>
      {plugin.description && (
        <p className="mt-2 text-xs text-gray-700 dark:text-gray-200">
          {plugin.description}
        </p>
      )}
      {cores.length > 0 && (
        <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
          {cores
            .map(
              (n) =>
                `${n.timer} resolved ${n.duration} ms after the core plugins were set up; ${n.dependants.length} plugins depend on it.`
            )
            .join(' ')}
        </p>
      )}
      {values && values.additional.length > 0 && (
        <Section title="Additional">
          <SliceRows
            slices={values.additional}
            model={model}
            self={plugin.id}
            onSelect={onSelect}
          />
        </Section>
      )}
      <Section title="Timers recorded">
        <TimerRows timers={plugin.recorded} model={model} onSelect={onSelect} />
      </Section>
      <Section title="Waits on">
        <TimerRows timers={plugin.waits} model={model} onSelect={onSelect} />
      </Section>
      {values ? (
        <>
          <Section
            title={`Injects ${values.injected.length}`}
            extra={
              <button
                type="button"
                onClick={() => setVersion((v) => v + 1)}
                className="text-nord10 dark:text-nord8 flex items-center gap-0.5 font-normal tracking-normal normal-case hover:underline"
                title="Read the slice values again"
              >
                <span className="material-symbols-outlined text-sm!">
                  refresh
                </span>
                refresh
              </button>
            }
          >
            <SliceRows
              slices={values.injected}
              model={model}
              self={plugin.id}
              onSelect={onSelect}
            />
          </Section>
          <Section title={`Consumes ${values.consumed.length}`}>
            <SliceRows
              slices={values.consumed}
              model={model}
              self={plugin.id}
              onSelect={onSelect}
            />
          </Section>
        </>
      ) : (
        <p className="mt-4 text-xs text-gray-500 italic">
          The editor was re-created; this snapshot is out of date.
        </p>
      )}
    </div>
  )
}

const PluginList: FC<{
  model: Model
  ids: number[]
  onSelect: (t: Target) => void
}> = ({ model, ids, onSelect }) => (
  <ul className="space-y-0.5">
    {ids.map((id) => {
      const p = model.plugins[id]
      return (
        <li key={id}>
          <button
            type="button"
            onClick={() => onSelect({ type: 'plugin', id })}
            className="flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left font-mono text-xs hover:bg-gray-200/70 dark:hover:bg-gray-700/70"
          >
            <Swatch family={p.family} />
            <span className="min-w-0 break-all">{p.displayName}</span>
          </button>
        </li>
      )
    })}
  </ul>
)

const GroupBody: FC<{
  model: Model
  groupKey: string
  onSelect: (t: Target) => void
}> = ({ model, groupKey, onSelect }) => {
  const group = model.groupByKey.get(groupKey)
  if (!group) return null
  const kinds = describeKinds(group)
  const cores = new Set(
    group.plugins.flatMap((id) => model.plugins[id].coreDeps)
  )
  return (
    <div>
      <div className="pr-8 text-xs text-gray-500 dark:text-gray-400">
        {group.ungrouped ? 'plugins without a group' : 'feature group'}
      </div>
      <h3 className="mt-1 text-lg leading-snug font-semibold text-gray-900 dark:text-gray-50">
        {group.name}
      </h3>
      <div className="mt-0.5 font-mono text-xs text-gray-600 dark:text-gray-300">
        {group.pkg}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {kinds.map((k) => (
          <span
            key={k.family}
            className="flex items-center gap-1 rounded-full bg-gray-200/80 px-2 py-0.5 text-[11px] dark:bg-gray-700/80"
          >
            <Swatch family={k.family} className="h-2 w-2" />
            {k.count} {k.label}
          </span>
        ))}
      </div>
      {cores.size > 0 && (
        <p className="mt-3 text-xs text-gray-600 dark:text-gray-300">
          Depends on{' '}
          {[...cores].map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <LinkButton onClick={() => onSelect({ type: 'core', id })}>
                {model.coreById.get(id)?.name ?? id}
              </LinkButton>
            </span>
          ))}
          .
        </p>
      )}
      <Section title={`${group.plugins.length} plugins`}>
        <PluginList model={model} ids={group.plugins} onSelect={onSelect} />
      </Section>
    </div>
  )
}

const GhostBody: FC<{
  model: Model
  id: string
  onSelect: (t: Target) => void
}> = ({ model, id, onSelect }) => {
  const node = model.coreById.get(id)
  if (!node) return null
  return (
    <div>
      <div className="pr-8 text-xs text-gray-500 dark:text-gray-400">
        core timer · no metadata
      </div>
      <h3 className="mt-1 font-mono text-base font-semibold text-gray-900 dark:text-gray-50">
        {node.timer}
      </h3>
      <p className="mt-2 text-xs text-gray-700 dark:text-gray-200">
        Plugins wait on this timer, but the plugin that records it declares no{' '}
        <code>meta</code>, so the inspector cannot see it. Its place in the boot
        order is inferred from who waits on it.
        {node.ghostSlices.length > 0 &&
          ` The slice ${node.ghostSlices.map((s) => `“${s}”`).join(', ')} is attributed to it by name.`}
      </p>
      <Section title={`${node.dependants.length} dependants`}>
        <PluginList model={model} ids={node.dependants} onSelect={onSelect} />
      </Section>
    </div>
  )
}
