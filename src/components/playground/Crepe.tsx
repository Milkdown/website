import { Crepe } from '@milkdown/crepe'
import { editorViewCtx, parserCtx, schemaCtx } from '@milkdown/kit/core'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { Slice } from '@milkdown/kit/prose/model'
import { EditorState, Selection } from '@milkdown/kit/prose/state'
import { getMarkdown } from '@milkdown/kit/utils'
import { eclipse } from '@uiw/codemirror-theme-eclipse'
import { useAtomValue, useSetAtom } from 'jotai'
import throttle from 'lodash.throttle'
import { FC, MutableRefObject, useEffect, useLayoutEffect, useRef } from 'react'

import { useToast } from '@/components/toast'
import { useDarkMode } from '@/providers'
import { encode } from '@/utils/share'

import type { EditorSignal } from './atom'

import { crepeAPI, editorSignal, inspectorSource, markdown, mode } from './atom'
import { mdxComponents } from './mdx'

let editorCount = 0

const readCursor = (state: EditorState) => {
  const { $from } = state.selection
  const path: string[] = []
  for (let depth = 0; depth <= $from.depth; depth++)
    path.push($from.node(depth).type.name)
  const marks = (state.storedMarks ?? $from.marks()).map((m) => m.type.name)
  return { path, marks }
}

interface MilkdownProps {
  onChange: (markdown: string) => void
}

const CrepeEditor: FC<MilkdownProps> = ({ onChange }) => {
  const crepeRef = useRef<Crepe>(null)
  const darkMode = useDarkMode()
  const divRef = useRef<HTMLDivElement>(null)
  const loading = useRef(false)
  const mounted = useRef(true)
  // Destroys the current editor. Kept in a ref because an effect run that
  // finds an editor still loading returns without a cleanup of its own.
  const dispose = useRef<(() => void) | null>(null)
  const toast = useToast()
  const content = useAtomValue(markdown)
  const isMdx = useAtomValue(mode) === 'mdx'
  const setCrepeAPI = useSetAtom(crepeAPI)
  const setInspectorSource = useSetAtom(inspectorSource)
  const setEditorSignal = useSetAtom(editorSignal)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (!loading.current) dispose.current?.()
    }
  }, [])

  useLayoutEffect(() => {
    if (!divRef.current || loading.current) return

    dispose.current?.()
    loading.current = true
    const crepe = new Crepe({
      root: divRef.current,
      defaultValue: content,
      features: {
        [Crepe.Feature.Mdx]: isMdx,
      },
      featureConfigs: {
        [Crepe.Feature.Mdx]: {
          components: mdxComponents,
        },
        [Crepe.Feature.CodeMirror]: {
          theme: darkMode ? undefined : eclipse,
        },
        [Crepe.Feature.LinkTooltip]: {
          onCopyLink: () => {
            toast('Link copied', 'success')
          },
        },
      },
    })

    const editorId = ++editorCount
    let destroyed = false
    let docTick = 0
    let docChanged = false
    let latestState: EditorState | null = null
    let edit: EditorSignal['edit'] = { path: [], marks: [] }
    const publishSignal = throttle(
      () => {
        if (!latestState) return
        if (docChanged) docTick++
        docChanged = false
        setEditorSignal({
          editorId,
          docTick,
          ...readCursor(latestState),
          edit,
        })
      },
      120,
      { leading: true, trailing: true }
    )

    crepe.editor
      .enableInspector()
      .config((ctx) => {
        const listeners = ctx.get(listenerCtx)
        listeners.markdownUpdated(
          throttle((_, markdown) => {
            onChange(markdown)
          }, 200)
        )
        listeners.stateUpdated((_, state, prevState) => {
          latestState = state
          if (state.doc !== prevState.doc) {
            docChanged = true
            edit = readCursor(state)
          }
          publishSignal()
        })
      })
      .use(listener)

    crepe.create().then(() => {
      loading.current = false
      // Unmounted while the editor was still being created: the cleanup
      // below had nothing to destroy yet, so do it now and publish nothing.
      if (!mounted.current) {
        disposeEditor()
        return
      }
      ;(crepeRef as MutableRefObject<Crepe>).current = crepe

      const schema = crepe.editor.action((ctx) => ctx.get(schemaCtx))
      setInspectorSource({
        id: editorId,
        read: () => (destroyed ? [] : crepe.editor.inspect()),
        nodeTypes: Object.keys(schema.nodes),
        markTypes: Object.keys(schema.marks),
      })
      const view = crepe.editor.action((ctx) => ctx.get(editorViewCtx))
      setEditorSignal({ editorId, docTick, ...readCursor(view.state), edit })
    })

    const api = {
      loaded: true,
      onShare: () => {
        const content = crepe.editor.action(getMarkdown())
        const base64 = encode(content)

        const url = new URL(location.href)
        url.searchParams.set('text', base64)
        navigator.clipboard.writeText(url.toString()).then(() => {
          toast('Share link copied.', 'success')
        })
        window.history.pushState({}, '', url.toString())
      },
      update: (markdown: string) => {
        const crepe = crepeRef.current
        if (!crepe) return
        if (crepe.getMarkdown() === markdown) return
        crepe.editor.action((ctx) => {
          const view = ctx.get(editorViewCtx)
          const parser = ctx.get(parserCtx)
          const doc = parser(markdown)
          if (!doc) return
          const state = view.state
          const selection = state.selection
          const { from } = selection
          let tr = state.tr
          tr = tr.replace(
            0,
            state.doc.content.size,
            new Slice(doc.content, 0, 0)
          )
          const docSize = doc.content.size
          const safeFrom = Math.min(from, docSize - 2)
          tr = tr.setSelection(Selection.near(tr.doc.resolve(safeFrom)))
          view.dispatch(tr)
        })
      },
    }
    setCrepeAPI(api)

    const disposeEditor = () => {
      if (destroyed) return
      destroyed = true
      if (dispose.current === disposeEditor) dispose.current = null
      publishSignal.cancel()
      latestState = null
      setInspectorSource((source) => (source?.id === editorId ? null : source))
      crepe.destroy()
      // A later editor may already have published its own API.
      setCrepeAPI((current) =>
        current === api
          ? { loaded: false, onShare: () => {}, update: () => {} }
          : current
      )
    }
    dispose.current = disposeEditor

    return () => {
      if (loading.current) return
      disposeEditor()
    }
  }, [
    content,
    darkMode,
    isMdx,
    onChange,
    setCrepeAPI,
    setEditorSignal,
    setInspectorSource,
    toast,
  ])

  return <div className="crepe flex h-full flex-1 flex-col" ref={divRef} />
}

export default CrepeEditor
