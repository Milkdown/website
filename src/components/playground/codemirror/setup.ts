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
import {
  Annotation,
  type ChangeSpec,
  Compartment,
  EditorState,
  Transaction,
} from '@codemirror/state'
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
import fastDiff from 'fast-diff'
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

/// Holds the theme, so a theme change does not recreate the editor.
const themeCompartment = new Compartment()

const themeOf = (dark: boolean) => (dark ? nord : eclipse)

/// Change the theme of a view in place. The content, the selection, the undo
/// history and a change that was not sent yet all stay.
export const setCodeMirrorTheme = (view: EditorView, dark: boolean) => {
  view.dispatch({ effects: themeCompartment.reconfigure(themeOf(dark)) })
}

/// Marks a change that came from the other editor. It is not sent back, and
/// it does not go into the undo history.
const remoteSync = Annotation.define<boolean>()

interface ViewOptions {
  root: HTMLElement
  dark: boolean
  setFocus: (focus: FocusType) => void
  onChange: (getString: () => string) => void
  content: string
}

export interface CodeMirrorEditor {
  view: EditorView
  /// Change the content to `text` with the smallest change. The selection,
  /// the scroll position and the undo history stay.
  setText: (text: string) => void
  /// Drop a change that is still waiting to be sent, so an old snapshot
  /// never reaches the other editor.
  cancelPendingChange: () => void
}

export const createCodeMirrorView = ({
  root,
  dark,
  setFocus,
  onChange,
  content,
}: ViewOptions): CodeMirrorEditor => {
  /// Whether this editor has a local change that was not sent yet.
  let unsent = false
  const send = debounce((state: EditorState) => {
    unsent = false
    onChange(() => state.doc.toString())
  }, 200)

  const view = new EditorView({
    parent: root,
    state: EditorState.create({
      doc: content,
      extensions: [
        themeCompartment.of(themeOf(dark)),
        basicSetup,
        markdown(),
        EditorView.updateListener.of((viewUpdate) => {
          if (viewUpdate.focusChanged)
            setFocus(viewUpdate.view.hasFocus ? 'cm' : null)

          // The state is captured here, so an edit still arrives when focus
          // leaves before the debounce fires (e.g. on switching to the
          // Inspector tab). A local change made while the content is not
          // focused (search and replace from the panel) is sent at once. If
          // it waited for the focus, a report from Crepe could overwrite it.
          // If it waited for the debounce, it could overwrite a newer Crepe
          // edit. The annotation tells a change from Crepe apart, so it is
          // not sent back. Focus alone sends nothing, so it cannot overwrite
          // a newer edit made in the other editor.
          // The flush runs first: it clears `unsent`, and a change that comes
          // in the same update as the focus loss must stay marked.
          if (viewUpdate.focusChanged && !viewUpdate.view.hasFocus) send.flush()
          const local = viewUpdate.transactions.some(
            (tr) => tr.docChanged && !tr.annotation(remoteSync)
          )
          if (local) unsent = true
          if (unsent) {
            send(viewUpdate.state)
            if (!viewUpdate.view.hasFocus) send.flush()
          }
        }),
      ],
    }),
  })

  const cancelPendingChange = () => {
    unsent = false
    send.cancel()
  }

  const setText = (text: string) => {
    // CodeMirror splits lines at `\r` too. Compare and diff in its own line
    // form, or a `\r\n` in `text` adds an empty line.
    const target = view.state.toText(text).toString()
    const current = view.state.doc.toString()
    if (current === target) return
    // The content now becomes `text`, so a local change that waits to be
    // sent is out of date.
    cancelPendingChange()
    view.dispatch({
      changes: diffText(current, target),
      annotations: [remoteSync.of(true), Transaction.addToHistory.of(false)],
    })
  }

  return { view, setText, cancelPendingChange }
}

/// Find the changes that turn `a` into `b`. The serializer of the other
/// editor changes the form of text in many places (for example `---` to
/// `***`), so one range from the first to the last difference can be most of
/// the document. Small changes keep the selection and the undo history of
/// the text between them.
const diffText = (a: string, b: string): ChangeSpec[] => {
  const changes: ChangeSpec[] = []
  let pos = 0
  for (const [op, text] of fastDiff(a, b, undefined, true)) {
    if (op === fastDiff.EQUAL) {
      pos += text.length
    } else if (op === fastDiff.DELETE) {
      changes.push({ from: pos, to: pos + text.length })
      pos += text.length
    } else {
      changes.push({ from: pos, insert: text })
    }
  }
  return changes
}
