import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'

export type ToastType = 'success' | 'fail' | 'warning' | 'info'

export interface ToastState {
  open: boolean
  desc: string
  type: ToastType
  onConfirm?: () => void
}

/// Shows one toast at a time. The `Toaster` component renders it.
export class ToastService {
  readonly store: JotaiStoreProvider['store']
  readonly toastAtom = atom<ToastState>({
    open: false,
    desc: '',
    type: 'success',
  })

  constructor(storeProvider: JotaiStoreProvider) {
    this.store = storeProvider.store
  }

  show(desc: string, type: ToastType, onConfirm?: () => void) {
    this.store.set(this.toastAtom, { open: true, desc, type, onConfirm })
  }

  setOpen(open: boolean) {
    this.store.set(this.toastAtom, (state) => ({ ...state, open }))
  }
}
