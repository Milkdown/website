import { tags as t } from '@lezer/highlight'
import { nordInit } from '@uiw/codemirror-theme-nord'

/// The nord theme of CodeMirror, with a lighter comment color.
///
/// The original comment color `#4c566a` on the background `#2e3440` has a
/// contrast ratio of about 1.7:1. `#a3abbd` has about 5.4:1, which passes
/// WCAG AA for normal text.
export const nord = nordInit({
  styles: [{ tag: t.comment, color: '#a3abbd', fontStyle: 'italic' }],
})
