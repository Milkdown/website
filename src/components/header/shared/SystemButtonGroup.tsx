import docsearch from '@docsearch/js/docsearch'
import clsx from 'clsx'
import { FC, ReactNode, useEffect, useRef } from 'react'

import { Github, Heart } from '@/components/svg-icon'
import { useService } from '@/di'
import { DocSearchConfig } from '@/services/doc-search'
import { ThemeService } from '@/services/theme'
import { sponsorUrl } from '@/utils/links'

const systemButtonItemClass = clsx(
  'flex h-8 w-8 items-center justify-center',
  'fill-nord-neutral cursor-pointer rounded-sm',
  'text-nord-neutral dark:text-nord-neutral-dark',
  'fill-nord-neutral dark:fill-nord-neutral-dark',
  'hover:bg-nord-outline/80 dark:hover:bg-nord-outline-dark/80',
  'hover:bg-nord-secondary-deep/[0.12] active:bg-nord-secondary-deep/20 dark:hover:bg-nord-secondary-deep/[0.12] dark:active:bg-nord-secondary-deep/20 transition'
)

const SystemButtonItem: FC<{
  children: ReactNode
  onClick?: () => void
  ariaLabel?: string
}> = ({ children, onClick, ariaLabel }) => {
  // Render a real button when the item is clickable, so keyboard users can use it.
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={systemButtonItemClass}
      >
        {children}
      </button>
    )
  }
  return <div className={systemButtonItemClass}>{children}</div>
}

export const SystemButtonGroup = () => {
  const theme = useService(ThemeService)
  const container = useRef<HTMLDivElement>(null)
  const docSearchConfig = useService(DocSearchConfig)

  useEffect(() => {
    if (!container.current) return

    const { appId, apiKey, indexName } = docSearchConfig
    // Local builds can have no DocSearch environment variables. DocSearch throws without them.
    if (!appId || !apiKey) return

    const instance = docsearch({
      appId,
      apiKey,
      indices: [indexName],
      container: container.current,
    })

    return () => instance.destroy()
  }, [docSearchConfig])

  return (
    <div className="flex gap-4 pl-2 md:gap-2 lg:gap-4 lg:pl-6">
      <SystemButtonItem>
        <div id="docsearch" ref={container} />
      </SystemButtonItem>
      <a
        href="https://github.com/Milkdown/milkdown"
        target="_blank"
        rel="noreferrer"
      >
        <SystemButtonItem>
          <Github />
        </SystemButtonItem>
      </a>
      {/* The header has no space for this link between the md and lg breakpoints. */}
      <a
        href={sponsorUrl}
        target="_blank"
        rel="noreferrer"
        className="md:hidden lg:block"
      >
        <SystemButtonItem>
          <Heart />
        </SystemButtonItem>
      </a>
      <SystemButtonItem
        onClick={() => theme.toggleDarkMode()}
        ariaLabel="Toggle dark mode"
      >
        <div className="material-symbols-outlined">dark_mode</div>
      </SystemButtonItem>
    </div>
  )
}
