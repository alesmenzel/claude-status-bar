import { describe, expect, test } from 'claude-code/testing'

import { buttonKey, COPIED_MS, fit, IDLE } from '../hooks/register'
import { BUILTINS, ctxOf, drawOf, EMPTY, FULL, join, LAYOUT, UTC } from './fixtures'
import { BAND, SOME_USAGE, START, world } from './world'

const ID = '6887ab04-9982-4982-92ac-bfff7b43df41'
const KEY = buttonKey('session')

describe('the session segment', () => {
  test('draws the short id, or the icon alone where space is short', async () => {
    const data = { ...FULL, sessionId: ID }
    expect(drawOf('session', ctxOf(data))).toBe('⧉ 6887ab04')
    expect(drawOf('session', ctxOf(data, 'crowded'))).toBe('⧉')
    expect(drawOf('session', ctxOf(data, 'narrow'))).toBe('⧉')
    expect(drawOf('session', ctxOf(EMPTY))).toBe('')
  })

  test('shows the copy in the same cells, for a moment', async () => {
    const data = { ...FULL, sessionId: ID, copiedAt: 0 }
    expect(drawOf('session', ctxOf(data))).toBe('✓ copied  ')
    expect(drawOf('session', ctxOf(data, 'narrow'))).toBe('✓')
    expect(drawOf('session', ctxOf(data, 'wide', { now: COPIED_MS }))).toBe('⧉ 6887ab04')
  })
})

describe('a press on the session segment', () => {
  for (const surface of ['terminal', 'desktop'] as const) {
    test(`copies the full id on ${surface}`, async ($, on) => {
      const w = world(on)
      w.usage = SOME_USAGE
      w.sessionId = ID
      await $.session.start(START)
      const ui = await $.ui.mount({ ...(BAND(220) as object), surface } as never)
      expect((await ui.find({ type: 'Button', key: KEY }))!.text).toBe('⧉ 6887ab04')
      await ui.press({ key: KEY })
      expect(w.copies).toEqual([{ text: ID, surface }])
      expect(w.toasts).toEqual([`Copied session id ${ID}`])
      expect((await ui.find({ type: 'Button', key: KEY }))!.text).toContain('copied')
      await ui.unmount()
    })
  }

  test('copies the id of the session that runs now', async ($, on) => {
    const w = world(on)
    w.sessionId = ID
    await $.session.start(START)
    const ui = await $.ui.mount(BAND(220))
    w.sessionId = 'after-clear'
    await ui.press({ key: KEY })
    expect(w.copies.map(c => c.text)).toEqual(['after-clear'])
    await ui.unmount()
  })

  test('shows the full id and the reason when the copy fails', async ($, on) => {
    const w = world(on)
    w.sessionId = ID
    w.copyFailure = 'no-clipboard'
    await $.session.start(START)
    const ui = await $.ui.mount(BAND(220))
    await ui.press({ key: KEY })
    expect(w.toasts).toEqual([`Could not copy (no-clipboard). Session id: ${ID}`])
    expect((await ui.find({ type: 'Button', key: KEY }))!.text).toBe('⧉ 6887ab04')
    await ui.unmount()
  })
})

test('the status line leaves the session segment out', { options: { position: 'status' } }, async ($, on) => {
  const w = world(on)
  w.sessionId = ID
  await $.session.start(START)
  expect(w.statuses.at(-1)).toContain('cache')
  expect(w.statuses.at(-1)).not.toContain('⧉')
})

test('the default bar shows the short id from 160 columns, the icon from 151, and is narrow below', async () => {
  const data = { ...FULL, sessionId: ID, activity: IDLE }
  const at = (columns: number) => fit(LAYOUT, BUILTINS, { data, now: 0, columns, budgetUsd: 0, localTime: UTC }).map(join)
  expect(at(160).at(-1)).toBe('⧉ 6887ab04')
  expect(at(159).at(-1)).toBe('⧉')
  expect(at(151)[1]).toContain('━')
  expect(at(150)[1]).not.toContain('━')
  expect(at(82).at(-1)).toBe('⧉')
  expect(at(81).at(-1)).toContain('cache')
})
