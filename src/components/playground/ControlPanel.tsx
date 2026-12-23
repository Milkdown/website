import type { FC } from 'react'

import * as Tabs from '@radix-ui/react-tabs'
import clsx from 'clsx'
import { useAtomValue } from 'jotai'
import dynamic from 'next/dynamic'
import { useState } from 'react'

import { crepeAPI } from '@/components/playground/atom'
import { useLinkClass } from '@/hooks'

import type { CodemirrorProps } from './codemirror'

import pkgJson from '../../../package.json'
import { Codemirror } from './codemirror'

const Inspector = dynamic(() => import('./inspector'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-gray-500">
      Loading inspector…
    </div>
  ),
})

type PanelTab = 'markdown' | 'inspector'

const tabClass = clsx(
  'h-7 rounded-full px-3 text-sm transition-colors',
  'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-50',
  'data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm',
  'dark:data-[state=active]:bg-gray-900 dark:data-[state=active]:text-gray-50'
)

interface ControlPanelProps extends CodemirrorProps {
  hide: boolean
  setHide: (hide: boolean) => void
}

const ControlPanel: FC<ControlPanelProps> = ({ hide, onChange, setHide }) => {
  const linkClass = useLinkClass()
  const { onShare } = useAtomValue(crepeAPI)
  const [tab, setTab] = useState<PanelTab>('markdown')

  // When the editor is expanded, the panel is hidden, not removed.
  // CodeMirror then stays mounted and keeps getting the changes from Crepe,
  // so it does not show old text when the panel comes back.
  return (
    <>
      {hide && (
        <div className="fixed top-36 right-6 flex flex-col gap-2">
          <button
            onClick={() => {
              setHide(false)
              document.documentElement.scrollTop = 0
            }}
            className={clsx(
              linkClass(false),
              'flex h-12 w-12 items-center justify-center rounded-sm',
              'bg-nord6/70 dark:bg-nord3/70'
            )}
          >
            <span className="material-symbols-outlined text-2xl">
              chevron_left
            </span>
          </button>

          <button
            onClick={() => onShare()}
            className={clsx(
              linkClass(false),
              'flex h-12 w-12 items-center justify-center rounded-sm',
              'bg-nord6/70 dark:bg-nord3/70'
            )}
          >
            <span className="material-symbols-outlined text-base!">share</span>
          </button>
        </div>
      )}
      <Tabs.Root
        value={tab}
        onValueChange={(value) => setTab(value as PanelTab)}
        className={clsx('flex h-full flex-col', hide && 'hidden')}
      >
        <div className="border-nord4 flex h-10 items-center justify-between gap-2 border-b bg-gray-200 px-4 py-2 font-light dark:border-gray-600 dark:bg-gray-700">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHide(true)}
              className={clsx(
                linkClass(false),
                'flex h-8 w-8 items-center justify-center rounded-full',
                'hover:bg-nord6/70 dark:hover:bg-nord3/70'
              )}
            >
              <span className="material-symbols-outlined text-base!">
                chevron_right
              </span>
            </button>
            <div className="hidden sm:block md:hidden lg:block">
              <span>Milkdown Playground</span>
              <span className="ml-2 font-mono text-xs text-gray-600 dark:text-gray-300">
                v{pkgJson.dependencies['@milkdown/kit']}
              </span>
            </div>
          </div>
          <Tabs.List
            aria-label="Panel"
            className="flex rounded-full bg-gray-300/60 p-0.5 dark:bg-gray-800/60"
          >
            <Tabs.Trigger value="markdown" className={tabClass}>
              Markdown
            </Tabs.Trigger>
            <Tabs.Trigger value="inspector" className={tabClass}>
              Inspector
            </Tabs.Trigger>
          </Tabs.List>
          <div className="flex">
            <button
              onClick={() => onShare()}
              className={clsx(
                linkClass(false),
                'flex h-8 w-8 items-center justify-center rounded-full',
                'hover:bg-nord6/70 dark:hover:bg-nord3/70'
              )}
            >
              <span className="material-symbols-outlined text-base!">
                share
              </span>
            </button>
          </div>
        </div>
        {/* CodeMirror stays mounted, so its content and the sync survive. */}
        <Tabs.Content
          value="markdown"
          forceMount
          className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <Codemirror onChange={onChange} />
        </Tabs.Content>
        <Tabs.Content value="inspector" className="min-h-0 flex-1">
          <Inspector />
        </Tabs.Content>
      </Tabs.Root>
    </>
  )
}

export default ControlPanel
