import { useEffect, useRef } from 'react'
import { useParams } from 'react-router'

import { useService, useServiceAtomValue } from '@/di'
import { useAsPath } from '@/hooks'
import { HeaderService } from '@/services/header'

export function useSidebar() {
  const header = useService(HeaderService)
  const open = useServiceAtomValue(header, 'sidebarOpen')
  const buttonRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const location = useAsPath()
  const { scope } = useParams()

  useEffect(() => {
    header.setSidebarOpen(false)
  }, [header, location])

  // A click out of the sidebar closes it.
  useEffect(() => {
    const onClick = (event: Event) => {
      if (!header.store.get(header.sidebarOpenAtom)) return
      const target = event.target as HTMLElement
      if (
        sidebarRef.current?.contains(target) ||
        buttonRef.current?.contains(target)
      ) {
        return
      }
      event.preventDefault()
      header.setSidebarOpen(false)
    }
    window.addEventListener('click', onClick, { capture: true })
    return () => {
      window.removeEventListener('click', onClick, { capture: true })
    }
  }, [header])

  useEffect(() => {
    document.body.classList.toggle('overflow-y-hidden', open)
    if (!open) {
      header.setSidebarScope(typeof scope === 'string' ? scope : '')
    }
  }, [open, scope, header])

  return { buttonRef, sidebarRef }
}
