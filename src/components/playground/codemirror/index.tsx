import { EditorView } from '@codemirror/view'
import { useAtomValue, useSetAtom } from 'jotai'
import { FC, useLayoutEffect, useRef } from 'react'

import { useService, useServiceAtomValue } from '@/di'
import { ThemeService } from '@/services/theme'

import { cmAPI, markdown, focus } from '../atom'
import { createCodeMirrorView, setCodeMirrorTheme } from './setup'

export interface CodemirrorProps {
  onChange: (getString: () => string) => void
}
export const Codemirror: FC<CodemirrorProps> = ({ onChange }) => {
  const divRef = useRef<HTMLDivElement>(null)
  const dark = useServiceAtomValue(useService(ThemeService), 'darkMode')
  const content = useAtomValue(markdown)
  const setCmAPI = useSetAtom(cmAPI)
  const setFocus = useSetAtom(focus)
  const viewRef = useRef<EditorView | null>(null)
  // A theme change must not recreate the editor, so the creation effect reads
  // the theme from this ref and does not depend on it.
  const darkRef = useRef(dark)

  // This effect must come before the creation effect, so that effect reads
  // the committed theme.
  useLayoutEffect(() => {
    darkRef.current = dark
    if (viewRef.current) setCodeMirrorTheme(viewRef.current, dark)
  }, [dark])

  useLayoutEffect(() => {
    if (!divRef.current) return

    const editor = createCodeMirrorView({
      root: divRef.current,
      onChange,
      setFocus,
      content,
      dark: darkRef.current,
    })
    viewRef.current = editor.view
    setCmAPI({
      loaded: true,
      update: editor.setText,
    })

    return () => {
      editor.cancelPendingChange()
      viewRef.current = null
      editor.view.destroy()
      setCmAPI({
        loaded: false,
        update: () => {},
      })
    }
  }, [onChange, content, setCmAPI, setFocus])

  return (
    <div
      className="playground-cm flex-1 overflow-y-scroll overscroll-none bg-gray-50 dark:bg-gray-900"
      ref={divRef}
    />
  )
}
