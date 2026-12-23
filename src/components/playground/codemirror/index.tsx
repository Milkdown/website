import { useAtomValue, useSetAtom } from 'jotai'
import { FC, useLayoutEffect, useRef } from 'react'

import { useDarkMode } from '@/providers'

import { cmAPI, markdown, focus } from '../atom'
import {
  cancelPendingChange,
  createCodeMirrorState,
  createCodeMirrorView,
  hasUnsentChange,
  markUnsent,
} from './setup'

export interface CodemirrorProps {
  onChange: (getString: () => string) => void
}
export const Codemirror: FC<CodemirrorProps> = ({ onChange }) => {
  const divRef = useRef<HTMLDivElement>(null)
  const dark = useDarkMode()
  const content = useAtomValue(markdown)
  const setCmAPI = useSetAtom(cmAPI)
  const setFocus = useSetAtom(focus)
  // The text to open the next editor with. A theme change recreates the
  // editor, and it must keep the user's text and its unsent state. A new
  // `content` value replaces the text.
  const text = useRef({ source: content, value: content, unsent: false })

  useLayoutEffect(() => {
    if (!divRef.current) return

    if (text.current.source !== content)
      text.current = { source: content, value: content, unsent: false }
    const editor = createCodeMirrorView({
      root: divRef.current,
      onChange,
      setFocus,
      content: text.current.value,
      dark,
    })
    if (text.current.unsent) markUnsent()
    setCmAPI({
      loaded: true,
      update: (markdown: string) => {
        // The same text coming back is only an echo of our own change.
        // Replacing the state for it would reset the undo history.
        if (editor.state.doc.toString() === markdown) return
        cancelPendingChange()
        const state = createCodeMirrorState({
          onChange,
          setFocus,
          dark,
          content: markdown,
        })
        editor.setState(state)
      },
    })

    return () => {
      // Keep the unsent state for the next editor. It sends the change when
      // it gets focus.
      text.current.unsent = hasUnsentChange()
      cancelPendingChange()
      text.current.value = editor.state.doc.toString()
      editor.destroy()
      setCmAPI({
        loaded: false,
        update: () => {},
      })
    }
  }, [onChange, content, dark, setCmAPI, setFocus])

  return (
    <div
      className="playground-cm flex-1 overflow-y-scroll overscroll-none bg-gray-50 dark:bg-gray-900"
      ref={divRef}
    />
  )
}
