import type { Telemetry } from '@milkdown/kit/ctx'

import { atom } from 'jotai'

export const markdown = atom<string>('')

/// `mdx` turns on the MDX feature of Crepe. MDX is not markdown, so each mode
/// has its own template.
export type PlaygroundMode = 'markdown' | 'mdx'
export const mode = atom<PlaygroundMode>('markdown')

export const templates = atom<Record<PlaygroundMode, string>>({
  markdown: '',
  mdx: '',
})

export const crepeAPI = atom<{
  loaded: boolean
  onShare: () => void
  update: (markdown: string) => void
}>({
  loaded: false,
  onShare: () => {},
  update: () => {},
})

export const cmAPI = atom<{
  loaded: boolean
  update: (markdown: string) => void
}>({
  loaded: false,
  update: () => {},
})

export type FocusType = 'crepe' | 'cm' | null
export const focus = atom<FocusType>(null)

/// The live editor, as the inspector sees it. It is replaced every time the
/// editor is created, and set back to `null` when the editor is destroyed, so
/// nothing keeps a destroyed editor alive through this atom.
export interface InspectorSource {
  /// Increases for every editor instance. The boot replay plays once per id.
  id: number
  /// Read `editor.inspect()` now. Returns `[]` after the editor is destroyed.
  read: () => Telemetry[]
  /// The ProseMirror node and mark type names of the editor schema.
  nodeTypes: string[]
  markTypes: string[]
}

export const inspectorSource = atom<InspectorSource | null>(null)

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

export const editorSignal = atom<EditorSignal>({
  editorId: 0,
  path: [],
  marks: [],
  docTick: 0,
  edit: { path: [], marks: [] },
})
