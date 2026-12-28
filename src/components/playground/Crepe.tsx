import type { Node } from '@milkdown/kit/prose/model'

import { Crepe } from '@milkdown/crepe'
import { editorViewCtx, parserCtx, schemaCtx } from '@milkdown/kit/core'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { EditorState } from '@milkdown/kit/prose/state'
import { getMarkdown } from '@milkdown/kit/utils'
import { eclipse } from '@uiw/codemirror-theme-eclipse'
import { useAtomValue, useSetAtom } from 'jotai'
import throttle from 'lodash.throttle'
import { FC, useEffect, useLayoutEffect, useRef } from 'react'

import { useService, useServiceAtomValue } from '@/di'
import { ThemeService } from '@/services/theme'
import { ToastService } from '@/services/toast'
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
  // The change stays out of the history, so undo in Crepe does not undo a
  // change made in CodeMirror.
  return state.tr
    .replace(start, endA, doc.slice(start, endB))
    .setMeta('addToHistory', false)
}

interface MilkdownProps {
  onChange: (markdown: string) => void
}

const CrepeEditor: FC<MilkdownProps> = ({ onChange }) => {
  const darkMode = useServiceAtomValue(useService(ThemeService), 'darkMode')
  const divRef = useRef<HTMLDivElement>(null)
  const loading = useRef(false)
  const mounted = useRef(true)
  // Destroys the current editor. Kept in a ref because an effect run that
  // finds an editor still loading returns without a cleanup of its own.
  const dispose = useRef<(() => void) | null>(null)
  const toast = useService(ToastService)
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
        [Crepe.Feature.Mermaid]: true,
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
            toast.show('Link copied', 'success')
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

    // True while a change from CodeMirror is dispatched. The state updates
    // in that dispatch are not local changes.
    let applyingRemote = false
    // Whether Crepe has a local change that CodeMirror did not get yet.
    let unsent = false
    // The listener's `markdownUpdated` is not used here: it skips changes
    // out of the history, so a change from CodeMirror does not move its
    // baseline, and a later local change back to that baseline is not
    // reported.
    // Trailing edge only: a change can come in the same task as a focus
    // change (a drop from CodeMirror), while the parent still sees the focus
    // in CodeMirror and drops the report. The blur and the dispose send a
    // waiting change at once.
    const sendLocal = throttle(
      () => {
        if (!unsent || destroyed) return
        unsent = false
        onChange(crepe.getMarkdown())
      },
      200,
      { leading: false }
    )
    // The latest text from CodeMirror that came before the editor was ready.
    let pendingRemote: string | null = null

    const applyRemote = (remote: string) => {
      if (crepe.getMarkdown() === remote) return
      crepe.editor.action((ctx) => {
        const view = ctx.get(editorViewCtx)
        const parser = ctx.get(parserCtx)
        const doc = parser(remote)
        if (!doc) return
        const tr = replaceChangedRange(view.state, doc)
        if (!tr) return
        applyingRemote = true
        try {
          view.dispatch(tr)
        } finally {
          applyingRemote = false
        }
        // The content is now the newer text from CodeMirror. A local
        // change that waits to be sent is out of date.
        unsent = false
        sendLocal.cancel()
      })
    }

    crepe.editor
      .enableInspector()
      .config((ctx) => {
        const listeners = ctx.get(listenerCtx)
        listeners.stateUpdated((_, state, prevState) => {
          latestState = state
          if (state.doc !== prevState.doc) {
            docChanged = true
            edit = readCursor(state)
            if (!applyingRemote) {
              unsent = true
              sendLocal()
            }
          }
          publishSignal()
        })
        // Send a waiting change before the focus goes to CodeMirror. The
        // blur comes before the focus, so CodeMirror gets the change before
        // it can be edited, and its next snapshot does not drop it.
        listeners.blur(() => sendLocal.flush())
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
      if (pendingRemote !== null) {
        const remote = pendingRemote
        pendingRemote = null
        applyRemote(remote)
      }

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
        const base64 = encode(crepe.editor.action(getMarkdown()))

        const url = new URL(location.href)
        url.searchParams.set('text', base64)
        navigator.clipboard.writeText(url.toString()).then(() => {
          toast.show('Share link copied.', 'success')
        })
        window.history.pushState({}, '', url.toString())
      },
      update: (remote: string) => {
        if (destroyed) return
        // Keep it until the editor is ready, then apply it.
        if (!ready) {
          pendingRemote = remote
          return
        }
        applyRemote(remote)
      },
    }
    setCrepeAPI(api)

    const disposeEditor = () => {
      if (destroyed) return
      // A theme change recreates the editor: send a waiting change first.
      // On unmount CodeMirror goes away too, so there is nothing to send to.
      // This must come before `destroyed` is set, or nothing is sent.
      if (ready && mounted.current) sendLocal.flush()
      sendLocal.cancel()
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
