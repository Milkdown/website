import type { FC } from 'react'

import * as Toast from '@radix-ui/react-toast'
import clsx from 'clsx'

import type { ToastType } from '@/services/toast'

import { useService, useServiceAtomValue } from '@/di'
import { useLinkClass } from '@/hooks'
import { ToastService } from '@/services/toast'

const icons: Record<ToastType, string> = {
  success: 'check_circle_outline',
  fail: 'error_outline',
  warning: 'report_problem',
  info: 'new_releases',
}

const iconColors: Record<ToastType, string> = {
  success: 'text-nord14',
  fail: 'text-nord11',
  warning: 'text-nord13',
  info: 'text-nord15',
}

/// Renders the toast of `ToastService`. Call `ToastService.show` to open it.
export const Toaster: FC = () => {
  const toast = useService(ToastService)
  const { open, desc, type, onConfirm } = useServiceAtomValue(toast, 'toast')
  const linkClassName = useLinkClass()

  return (
    <Toast.Provider swipeDirection="right">
      <Toast.Root
        className="toast-root"
        open={open}
        onOpenChange={(next) => toast.setOpen(next)}
      >
        <Toast.Title className="toast-title">
          <span className={clsx('material-symbols-outlined', iconColors[type])}>
            {icons[type]}
          </span>
          <span className="text-sm font-light">{desc}</span>
        </Toast.Title>
        <div className="flex">
          {onConfirm && (
            <Toast.Action
              className={clsx('rounded-full p-2', linkClassName(false))}
              asChild
              altText="Confirm toast."
              onClick={onConfirm}
            >
              <button className="material-symbols-outlined">done</button>
            </Toast.Action>
          )}
          <Toast.Action
            className={clsx('rounded-full p-2', linkClassName(false))}
            asChild
            altText="Close toast."
          >
            <button className="material-symbols-outlined">close</button>
          </Toast.Action>
        </div>
      </Toast.Root>
      <Toast.Viewport className="toast-viewport" />
    </Toast.Provider>
  )
}
