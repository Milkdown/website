import { useAtomValue, useSetAtom } from 'jotai'
import { FC, useLayoutEffect, useRef } from 'react'

import { useDarkMode } from '@/providers'

import { cmAPI, markdown, focus } from '../atom'
import {
  cancelPendingChange,
  createCodeMirrorState,
  createCodeMirrorView,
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
  // editor, and it must keep the user's text. A new `content` value replaces
  // the text.
  const text = useRef({ source: content, value: content })

  useLayoutEffect(() => {
    if (!divRef.current) return

    if (text.current.source !== content)
      text.current = { source: content, value: content }
    const editor = createCodeMirrorView({
      root: divRef.current,
      onChange,
      setFocus,
      content: text.current.value,
      dark,
    })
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
