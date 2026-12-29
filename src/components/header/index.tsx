import clsx from 'clsx'
import { FC, useEffect } from 'react'
import { Link } from 'react-router'

import { useService, useServiceAtomValue } from '@/di'
import { useAsPath } from '@/hooks'
import { HeaderService } from '@/services/header'

import { DesktopNav } from './desktop'
import { MobileNav } from './mobile'

export const Header: FC = () => {
  const path = useAsPath()
  const header = useService(HeaderService)
  const display = useServiceAtomValue(header, 'display')

  useEffect(() => {
    header.setDisplay(path !== '/')
  }, [path, header])

  useScroll(path)

  return (
    <header
      className={clsx(
        'flex items-center justify-between',
        'fixed z-50 w-full',
        'px-4 py-4 lg:px-10 xl:px-20',
        'shadow-nord-background dark:shadow-nord-background-dark shadow-sm',
        'bg-nord-background/80 dark:bg-nord-background-dark/80',
        'backdrop-blur-sm',
        'transition-transform duration-300',
        !display && '-translate-y-full'
      )}
    >
      <Link to="/" className="flex items-center gap-2 lg:gap-4">
        <img
          alt={'milkdown logo'}
          width={40}
          height={40}
          className="inline-block h-10 w-10"
          src="/milkdown-logo.svg"
        />
        <span className="text-base xl:text-xl">Milkdown</span>
      </Link>
      <DesktopNav />
      <MobileNav />
    </header>
  )
}

function useScroll(path: string) {
  const header = useService(HeaderService)

  useEffect(() => {
    if (path !== '/') return
    const onScroll = () => {
      header.onHomeScroll(document.documentElement.scrollTop)
    }
    document.addEventListener('scroll', onScroll)
    return () => {
      document.removeEventListener('scroll', onScroll)
    }
  }, [path, header])
}
