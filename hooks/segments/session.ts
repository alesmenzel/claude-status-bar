import type { Segment } from '../segment'
import { label, value } from '../segment'

export const SHORT_ID_CELLS = 8
export const COPIED_MS = 2000

// The session id, as a button: `⧉ 6887ab04`, or the icon alone on a crowded
// or narrow bar. A press copies the full id, and the icon turns into a check
// mark for COPIED_MS in the same cells.
export const session: Segment = {
  id: 'session',
  isButton: true,
  render: ({ data, now, isCrowded }) => {
    if (data.sessionId === undefined) return null
    const isCopied = data.copiedAt !== undefined && now - data.copiedAt < COPIED_MS
    const icon = isCopied ? value('✓', 'success') : label('⧉')
    if (isCrowded) return [icon]
    const text = isCopied ? 'copied' : data.sessionId.slice(0, SHORT_ID_CELLS)

    return [icon, value(` ${text.padEnd(SHORT_ID_CELLS)}`, isCopied ? 'success' : undefined)]
  },
}
