import { EditorView } from '@codemirror/view'
import { FC, useLayoutEffect, useRef } from 'react'

import { useService, useServiceAtomValue } from '@/di'
import { PlaygroundService } from '@/services/playground'
import { ThemeService } from '@/services/theme'

import { createCodeMirrorView, setCodeMirrorTheme } from './setup'

export const Codemirror: FC = () => {
  const divRef = useRef<HTMLDivElement>(null)
  const dark = useServiceAtomValue(useService(ThemeService), 'darkMode')
  const playground = useService(PlaygroundService)
  const content = useServiceAtomValue(playground, 'markdown')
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
      onChange: (getCode) => playground.onCodemirrorChange(getCode),
      setFocus: (focus) => playground.setFocus(focus),
      content,
      dark: darkRef.current,
    })
    viewRef.current = editor.view
    const disconnect = playground.connectCodemirror({ update: editor.setText })

    return () => {
      editor.cancelPendingChange()
      viewRef.current = null
      editor.view.destroy()
      disconnect()
    }
  }, [content, playground])

  return (
    <div
      className="playground-cm flex-1 overflow-y-scroll overscroll-none bg-gray-50 dark:bg-gray-900"
      ref={divRef}
    />
  )
}
