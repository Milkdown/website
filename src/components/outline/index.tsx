import type { FC, ReactNode } from 'react'

import clsx from 'clsx'
import { Link } from 'react-router'

import type { OutlineItem } from '@/services/doc'

import { useLinkClass } from '@/hooks'

const NestedDiv: FC<{ level: number; children: ReactNode }> = ({
  level,
  children,
}) => {
  if (level === 0) return <>{children}</>

  return (
    <div className={clsx('truncate', level > 1 && 'pl-4')}>
      <NestedDiv level={level - 1}>{children}</NestedDiv>
    </div>
  )
}

/// The outline of a page. `activeId` is the id of the heading to mark.
function Outline(props: { items: OutlineItem[]; activeId: string }) {
  const { items, activeId } = props
  const linkClass = useLinkClass()

  return (
    <ul className="flex-1 pr-1">
      <div className="text-nord10 mb-2 pl-2">
        <small>On this page</small>
      </div>
      <div className="overflow-x-hidden overflow-y-auto">
        {items
          .filter((item) => item.level <= 2)
          .map((item) => {
            const url = `#${item.id}`
            return (
              <Link key={item.id} to={url}>
                <div
                  className={clsx(
                    'cursor-pointer rounded-3xl p-2 text-sm font-light',
                    linkClass(activeId === item.id)
                  )}
                >
                  <NestedDiv level={item.level}>{item.text}</NestedDiv>
                </div>
              </Link>
            )
          })}
      </div>
    </ul>
  )
}

export default Outline
