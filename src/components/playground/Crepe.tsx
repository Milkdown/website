import type { Node } from '@milkdown/kit/prose/model'

import { Crepe } from '@milkdown/crepe'
import { editorViewCtx, parserCtx, schemaCtx } from '@milkdown/kit/core'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { EditorState } from '@milkdown/kit/prose/state'
import { getMarkdown } from '@milkdown/kit/utils'
import { eclipse } from '@uiw/codemirror-theme-eclipse'
import { useAtomValue, useSetAtom } from 'jotai'
import throttle from 'lodash.throttle'
import { FC, MutableRefObject, useEffect, useLayoutEffect, useRef } from 'react'

import { useToast } from '@/components/toast'
import { useDarkMode } from '@/providers'
import { encode } from '@/utils/share'

import type { EditorSignal } from './atom'

import { crepeAPI, editorSignal, inspectorSource, markdown } from './atom'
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

/// Make a transaction that changes `state.doc` into `doc`. It replaces only the
/// range that is different, so the selection maps through the change and the
/// node views out of the range stay. Returns `null` if nothing changed.
const replaceChangedRange = (state: EditorState, doc: Node) => {
  const start = state.doc.content.findDiffStart(doc.content)
  if (start == null) return null
  const end = state.doc.content.findDiffEnd(doc.content)
  if (!end) return null
  let { a: endA, b: endB } = end
  // When the changed text repeats near the change, the end found from the
  // back can be before the start. Move both ends forward by the overlap.
  const overlap = start - Math.min(endA, endB)
  if (overlap > 0) {
    endA += overlap
    endB += overlap
  }
  // The listener does not report a change out of the history, so this
  // change does not go back to CodeMirror. The serializer can write the text
  // in a different form (for example `*` as `-`), and CodeMirror must keep
  // the text the user typed.
  return state.tr
    .replace(start, endA, doc.slice(start, endB))
    .setMeta('addToHistory', false)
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
  const setCrepeAPI = useSetAtom(crepeAPI)
  const setInspectorSource = useSetAtom(inspectorSource)
  const setEditorSignal = useSetAtom(editorSignal)
  // The text to open the next editor with. A theme change recreates the
  // editor, and it must keep the user's text. A new `content` value replaces
  // the text.
  const text = useRef({ source: content, value: content })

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
    if (text.current.source !== content)
      text.current = { source: content, value: content }
    const crepe = new Crepe({
      root: divRef.current,
      defaultValue: text.current.value,
      features: {
        [Crepe.Feature.Mdx]: true,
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
    let ready = false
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
            // A change from CodeMirror is not reported, but a report that
            // waits from before it can still come after it. Such a report
            // is older than the document, so drop it.
            if (markdown !== crepe.getMarkdown()) return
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
      ready = true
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
          const tr = replaceChangedRange(view.state, doc)
          if (!tr) return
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
      if (ready) text.current.value = crepe.getMarkdown()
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
    onChange,
    setCrepeAPI,
    setEditorSignal,
    setInspectorSource,
    toast,
  ])

  return <div className="crepe flex h-full flex-1 flex-col" ref={divRef} />
}

export default CrepeEditor
