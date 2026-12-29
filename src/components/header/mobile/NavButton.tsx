import clsx from 'clsx'
import { FC } from 'react'
import { Link, useParams } from 'react-router'

import { useService } from '@/di'
import { usePathname } from '@/hooks'
import { HeaderService } from '@/services/header'

type NavButtonProps = {
  text: string
}

export const NavButton: FC<NavButtonProps> = ({ text }) => {
  const header = useService(HeaderService)
  const { scope } = useParams()
  return (
    <button
      onClick={() => header.setSidebarScope(text.toLowerCase())}
      className={clsx(
        'flex items-center justify-between gap-6',
        scope === text.toLowerCase() && 'text-nord-primary font-bold'
      )}
    >
      <span className="text-sm">{text}</span>
      <span className="material-symbols-outlined text-xl">chevron_right</span>
    </button>
  )
}

type LinkButtonProps = {
  text: string
  link: string
}

export const LinkButton: FC<LinkButtonProps> = ({ text, link }) => {
  // Compare only the pathname, so that `/playground?expand=true` also marks the Playground link.
  const pathname = usePathname()
  return (
    <Link
      to={link}
      className={clsx(
        'flex items-center justify-between gap-6',
        pathname === link && 'text-nord-primary font-bold'
      )}
    >
      <span className="text-sm">{text}</span>
    </Link>
  )
}
