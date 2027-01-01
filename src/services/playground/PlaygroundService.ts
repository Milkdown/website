import type { Inspection } from '@milkdown/kit/core'
import type { SetStateAction } from 'jotai'

import { atom } from 'jotai'

import type { JotaiStoreProvider } from '@/di'
import type { ToastService } from '@/services/toast'

import { encode } from '@/utils/share'

export type FocusType = 'crepe' | 'cm' | null

/// The live editor, as the inspector sees it. It is replaced every time the
/// editor is created, and set back to `null` when the editor is destroyed, so
/// nothing keeps a destroyed editor alive through this atom.
export interface InspectorSource {
  /// Increases for every editor instance. The boot replay plays once per id.
  id: number
  /// Read `editor.inspect()` now. Returns `null` after the editor is
  /// destroyed.
  read: () => Inspection | null
  /// Read the value of a slice now, by its name. Returns `undefined` after
  /// the editor is destroyed. Do not keep the value.
  readSlice: (name: string) => unknown
}

/// What the cursor is in, for the inspector's live highlight.
export interface EditorSignal {
  editorId: number
  /// Node type names from the doc to the cursor.
  path: string[]
  /// Mark type names at the cursor.
  marks: string[]
  /// Increases on every transaction that changes the document.
  docTick: number
  /// Where the last document change happened, which can differ from the
  /// cursor by the time the signal is published.
  edit: { path: string[]; marks: string[] }
}

/// What the Crepe editor gives to the service while it is mounted.
export interface CrepeConnection {
  /// Apply a text from CodeMirror.
  update: (markdown: string) => void
  getMarkdown: () => string
}

/// What the CodeMirror editor gives to the service while it is mounted.
export interface CodemirrorConnection {
  /// Apply a text from Crepe.
  update: (markdown: string) => void
}

/// The state of one Playground page. Crepe and CodeMirror connect to it, and
/// it keeps the two editors in sync.
export class PlaygroundService {
  readonly store: JotaiStoreProvider['store']
  /// The text that the editors open with.
  readonly markdownAtom = atom('')
  /// The editor that has the focus.
  readonly focusAtom = atom<FocusType>(null)
  readonly inspectorSourceAtom = atom<InspectorSource | null>(null)
  readonly editorSignalAtom = atom<EditorSignal>({
    editorId: 0,
    path: [],
    marks: [],
    docTick: 0,
    edit: { path: [], marks: [] },
  })

  private hydrated = false
  /// The last id from `nextEditorId`.
  private editorCount = 0
  /// The editor ids whose boot replay played. It uses the same scope as the
  /// ids, so a new Playground page plays the replay again.
  private readonly bootReplayed = new Set<number>()
  private crepe: CrepeConnection | null = null
  private codemirror: CodemirrorConnection | null = null

  constructor(
    storeProvider: JotaiStoreProvider,
    private readonly toast: ToastService
  ) {
    this.store = storeProvider.store
  }

  /// Sets the first text once. Later calls do nothing, as with
  /// `useHydrateAtoms`.
  hydrate(markdown: string) {
    if (this.hydrated) return
    this.hydrated = true
    this.store.set(this.markdownAtom, markdown)
  }

  /// A new id for each Crepe instance of this page. It goes into the
  /// `InspectorSource` and the `EditorSignal` of the editor.
  nextEditorId() {
    return ++this.editorCount
  }

  /// Returns `true` once for each editor id: the inspector then autoplays
  /// the boot replay of that editor.
  claimBootReplay(editorId: number) {
    if (this.bootReplayed.has(editorId)) return false
    this.bootReplayed.add(editorId)
    return true
  }

  connectCrepe(connection: CrepeConnection): () => void {
    this.crepe = connection
    return () => {
      // A later editor may already be connected.
      if (this.crepe === connection) this.crepe = null
    }
  }

  connectCodemirror(connection: CodemirrorConnection): () => void {
    this.codemirror = connection
    return () => {
      if (this.codemirror === connection) this.codemirror = null
    }
  }

  setFocus(focus: FocusType) {
    this.store.set(this.focusAtom, focus)
  }

  setInspectorSource(source: SetStateAction<InspectorSource | null>) {
    this.store.set(this.inspectorSourceAtom, source)
  }

  setEditorSignal(signal: EditorSignal) {
    this.store.set(this.editorSignalAtom, signal)
  }

  /// Crepe changed. CodeMirror gets the text, except while the user types in
  /// CodeMirror.
  onCrepeChange(markdown: string) {
    if (this.store.get(this.focusAtom) === 'cm') return
    this.codemirror?.update(markdown)
  }

  /// CodeMirror changed. Crepe gets the text.
  onCodemirrorChange(getCode: () => string) {
    this.crepe?.update(getCode())
  }

  /// Puts the text of Crepe into the URL, and copies the URL.
  share() {
    if (!this.crepe) return
    const url = new URL(location.href)
    url.searchParams.set('text', encode(this.crepe.getMarkdown()))
    navigator.clipboard.writeText(url.toString()).then(() => {
      this.toast.show('Share link copied.', 'success')
    })
    window.history.pushState({}, '', url.toString())
  }
}
