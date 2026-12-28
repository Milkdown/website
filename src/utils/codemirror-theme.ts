import { tags as t } from '@lezer/highlight'
import { nordInit } from '@uiw/codemirror-theme-nord'

/// The original nord theme shows comments and line numbers in `#4c566a` on the
/// background `#2e3440`, a contrast ratio of about 1.7:1. `#a3abbd` has about
/// 5.4:1, which passes WCAG AA for normal text. The line number of the active
/// line stays brighter (`#d8dee9`).
const muted = '#a3abbd'

/// The nord theme of CodeMirror, with readable comments and line numbers.
export const nord = nordInit({
  settings: { gutterForeground: muted },
  styles: [{ tag: t.comment, color: muted, fontStyle: 'italic' }],
})
