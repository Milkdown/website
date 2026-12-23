import type { Extension } from '@codemirror/state'

import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import {
  bracketMatching,
  defaultHighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language'
import { lintKeymap } from '@codemirror/lint'
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search'
import { EditorState } from '@codemirror/state'
import {
  EditorView,
  crosshairCursor,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  rectangularSelection,
} from '@codemirror/view'
import { eclipse } from '@uiw/codemirror-theme-eclipse'
import { nord } from '@uiw/codemirror-theme-nord'
import debounce from 'lodash.debounce'

import { FocusType } from '@/components/playground/atom'

const basicSetup: Extension = [
  highlightActiveLineGutter(),
  highlightSpecialChars(),
  history(),
  dropCursor(),
  EditorState.allowMultipleSelections.of(true),
  indentOnInput(),
  syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
  bracketMatching(),
  closeBrackets(),
  autocompletion(),
  rectangularSelection(),
  crosshairCursor(),
  highlightActiveLine(),
  highlightSelectionMatches(),
  keymap.of([
    ...closeBracketsKeymap,
    ...defaultKeymap,
    ...searchKeymap,
    ...historyKeymap,
    ...completionKeymap,
    ...lintKeymap,
  ]),
]

interface StateOptions {
  dark: boolean
  setFocus: (focus: FocusType) => void
  onChange: (getString: () => string) => void
  content: string
}

export const createCodeMirrorState = ({
  onChange,
  setFocus,
  content,
  dark,
}: StateOptions) => {
  return EditorState.create({
    doc: content,
    extensions: [
      dark ? nord : eclipse,
      basicSetup,
      markdown(),
      EditorView.updateListener.of((viewUpdate) => {
        if (viewUpdate.focusChanged)
          setFocus(viewUpdate.view.hasFocus ? 'cm' : null)

        // The state is captured here, so an edit still arrives when focus
        // leaves before the debounce fires (e.g. on switching to the
        // Inspector tab). A change made while the content was not focused
        // (search and replace from the panel) stays unsent until focus
        // returns. Focus alone sends nothing, so it cannot overwrite a newer
        // edit made in the other editor.
        // The flush runs first: it clears `unsent`, and a change that comes
        // in the same update as the focus loss must stay marked.
        if (viewUpdate.focusChanged && !viewUpdate.view.hasFocus)
          onCodeMirrorUpdate.flush()
        if (viewUpdate.docChanged) unsent = true
        if (unsent && viewUpdate.view.hasFocus)
          onCodeMirrorUpdate(onChange, viewUpdate.state)
      }),
    ],
  })
}

/// Whether CodeMirror has a local change that was not sent yet.
let unsent = false

const onCodeMirrorUpdate = debounce(
  (onChange: (getString: () => string) => void, state: EditorState) => {
    unsent = false
    onChange(() => state.doc.toString())
  },
  200
)

export const hasUnsentChange = () => unsent

/// Mark the current content as not sent. The next focus sends it.
export const markUnsent = () => {
  unsent = true
}

/// Drop a change that is still waiting to be sent. Called when the view is
/// destroyed or its content is replaced from outside, so an old snapshot
/// never reaches the other editor.
export const cancelPendingChange = () => {
  unsent = false
  onCodeMirrorUpdate.cancel()
}

interface ViewOptions extends StateOptions {
  root: HTMLElement
}
export const createCodeMirrorView = ({ root, ...options }: ViewOptions) => {
  return new EditorView({
    state: createCodeMirrorState(options),
    parent: root,
  })
}
