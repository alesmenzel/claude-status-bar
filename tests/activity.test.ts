import { describe, expect, test } from 'claude-code/testing'

import type { Activity } from '../types'
import { activity, ACTIVITY_CELLS, activityState, describeTasks, duration, IDLE } from '../hooks/register'
import { ctxOf, EMPTY, join } from './fixtures'
import { BAND, START, TURN, world } from './world'

const MIN = 60_000
const NOW = 31 * MIN

const draw = (a: Activity, form: 'wide' | 'narrow' = 'wide') =>
  join(activity.render(ctxOf({ ...EMPTY, activity: a }, form, { now: NOW }))).trimEnd()

const hover = (a: Activity) => {
  const ctx = ctxOf({ ...EMPTY, activity: a }, 'wide', { now: NOW })
  return join(activity.hover!(ctx, ACTIVITY_CELLS.wide))
}

describe('duration', () => {
  test('rounds down to whole minutes', () => {
    expect(duration(0)).toBe('<1m')
    expect(duration(MIN - 1)).toBe('<1m')
    expect(duration(10 * MIN + 59_000)).toBe('10m')
    expect(duration(-5_000)).toBe('<1m')
  })

  test('uses hours from 60 minutes', () => {
    expect(duration(60 * MIN)).toBe('1h')
    expect(duration(90 * MIN)).toBe('1h 30m')
  })
})

describe('describeTasks', () => {
  test('names two tasks and counts the rest', () => {
    const tasks = [
      { type: 'shell', description: 'npm test' },
      { type: 'subagent', description: 'review' },
      { type: 'shell', description: 'build' },
    ]
    expect(describeTasks(tasks)).toBe('shell: npm test, agent: review +1')
  })
})

describe('the activity state', () => {
  test('a question to the person wins over a running turn', () => {
    expect(activityState({ ...IDLE, status: 'waiting', isTurnRunning: true }, NOW)).toBe('needs-you')
  })

  test('a running turn is working', () => {
    expect(activityState({ ...IDLE, status: 'busy', isTurnRunning: true }, NOW)).toBe('working')
  })

  test('pending tasks, a future wakeup or a background agent are waiting', () => {
    expect(activityState({ ...IDLE, tasks: [{ type: 'shell', description: 'a' }] }, NOW)).toBe('waiting')
    expect(activityState({ ...IDLE, wakeAt: NOW + MIN }, NOW)).toBe('waiting')
    expect(activityState({ ...IDLE, status: 'busy' }, NOW)).toBe('waiting')
  })

  test('a scheduled cron is waiting, also once its reported run has passed', () => {
    expect(activityState({ ...IDLE, crons: 1 }, NOW)).toBe('waiting')
    expect(activityState({ ...IDLE, crons: 1, cronRuns: [{ id: 'c1', nextAt: NOW - 1 }] }, NOW)).toBe('waiting')
  })

  test('a wakeup in the past is idle', () => {
    expect(activityState({ ...IDLE, wakeAt: NOW - 1 }, NOW)).toBe('idle')
  })
})

describe('the activity segment', () => {
  test('shows the state and its age', () => {
    expect(draw({ ...IDLE, isTurnRunning: true, since: MIN })).toBe('● working 30m ago')
    expect(draw({ ...IDLE, status: 'waiting', waitingFor: 'permission prompt', since: MIN })).toBe('▲ needs you 30m ago')
    expect(draw({ ...IDLE, since: NOW - 90 * MIN })).toBe('✓ idle 1h 30m ago')
  })

  test('shows what is pending and when the next wakeup fires', () => {
    const tasks = [{ type: 'shell', description: 'a' }, { type: 'shell', description: 'b' }]
    expect(draw({ ...IDLE, tasks, wakeAt: NOW + 4 * MIN })).toBe('◐ waiting 2 tasks ↻4m')
    expect(draw({ ...IDLE, status: 'busy' })).toBe('◐ waiting agent')
    expect(draw({ ...IDLE, tasks: tasks.slice(1), crons: 2 })).toBe('◐ waiting 1 task 2 crons')
  })

  test('shows the earliest of the wakeup and the cron runs ahead', () => {
    const cronRuns = [{ id: 'past', nextAt: NOW - MIN }, { id: 'c1', nextAt: NOW + 7 * MIN }, { id: 'c2', nextAt: NOW + 20 * MIN }]
    expect(draw({ ...IDLE, crons: 3, cronRuns })).toBe('◐ waiting ↻7m')
    expect(draw({ ...IDLE, crons: 3, cronRuns, wakeAt: NOW + 4 * MIN })).toBe('◐ waiting ↻4m')
    expect(draw({ ...IDLE, crons: 1, cronRuns: cronRuns.slice(0, 1) })).toBe('◐ waiting 1 cron')
    expect(hover({ ...IDLE, crons: 1, cronRuns: cronRuns.slice(0, 1) })).toBe('1 cron scheduled')
  })

  test('the narrow bar shows the icon and the word, and hover the detail', () => {
    const working = { ...IDLE, isTurnRunning: true, since: MIN }
    const waiting = { ...IDLE, tasks: [{ type: 'shell', description: 'npm test' }], wakeAt: NOW + 4 * MIN }
    expect(draw(working, 'narrow')).toBe('● working')
    expect(draw(waiting, 'narrow')).toBe('◐ waiting')
    const narrowHover = (a: Activity) => join(activity.hover!(ctxOf({ ...EMPTY, activity: a }, 'narrow', { now: NOW }), ACTIVITY_CELLS.narrow))
    expect(narrowHover(working)).toBe('30m ago')
    expect(narrowHover({ ...IDLE, wakeAt: NOW + 4 * MIN })).toBe('↻4m')
    expect(narrowHover(waiting)).toBe('1 task ↻4m')
  })

  test('pads to a fixed width so the groups after it hold still', () => {
    const width = (a: Activity) => join(activity.render(ctxOf({ ...EMPTY, activity: a }, 'wide', { now: NOW }))).length
    expect(width({ ...IDLE, since: MIN })).toBe(ACTIVITY_CELLS.wide)
    expect(width({ ...IDLE, isTurnRunning: true, since: MIN })).toBe(ACTIVITY_CELLS.wide)
  })

  test('the state color is on the icon and the word', () => {
    const runs = activity.render(ctxOf({ ...EMPTY, activity: { ...IDLE, status: 'waiting' } }, 'wide', { now: NOW }))
    expect(runs?.[0]).toEqual({ text: '▲ needs you', tone: 'value', color: 'warning' })
  })

  test('hover says what the state is about, in the same cells', () => {
    expect(hover({ ...IDLE, status: 'waiting', waitingFor: 'permission prompt', since: MIN })).toBe('permission prompt')
    expect(hover({ ...IDLE, tasks: [{ type: 'shell', description: 'npm test' }] })).toBe('shell: npm test')
    expect(hover({ ...IDLE, wakeAt: NOW + 4 * MIN })).toBe('wakes at 00:35')
    expect(hover({ ...IDLE, isTurnRunning: true, since: MIN })).toBe('Esc stops it since 00:01')
    expect(hover({ ...IDLE, tasks: [{ type: 'shell', description: 'x'.repeat(60) }] }).length).toBe(ACTIVITY_CELLS.wide)
  })

  test('draws nothing without activity data', () => {
    expect(activity.render(ctxOf(EMPTY))).toBeNull()
  })
})

describe('the activity in the band', () => {
  test('follows the session events', async ($, on) => {
    const w = world(on)
    on('session.state', ($, e) => ({ status: e.status }))
    on('turn.start', ($, e) => e as never)
    await $.session.start(START)
    const ui = await $.ui.mount(BAND(200))
    expect(await ui.find({ type: 'Text', text: /✓ idle <1m ago/ })).toBeDefined()

    await $.turn.start({ text: 'hi', turnId: 't1' } as never)
    await w.clock.advance(2 * MIN)
    expect(await ui.find({ type: 'Text', text: /● working 2m ago/ })).toBeDefined()

    await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
    expect(await ui.find({ type: 'Text', text: /▲ needs you <1m ago/ })).toBeDefined()

    await $.session.state({ status: 'busy' })
    await $.turn.complete(TURN)
    await $.session.state({ status: 'idle' })
    expect(await ui.find({ type: 'Text', text: /✓ idle <1m ago/ })).toBeDefined()
    await ui.unmount()
  })

  test('drops the wakeup when CronDelete ends the loop', async ($, on) => {
    world(on)
    on('tool.call', { tool: 'ScheduleWakeup' }, () => ({ result: { scheduledFor: 4 * MIN } }) as never)
    on('tool.call', { tool: 'CronDelete' }, ($, e) => ({ result: { id: e.id, ...(e.id === 'loop' ? { endedLoopWakeup: true } : {}) } }) as never)
    await $.session.start(START)
    const ui = await $.ui.mount(BAND(200))
    await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 240, reason: 'r', prompt: 'p' } as never)
    await $.tool.call({ tool: 'CronDelete', id: 'other' } as never)
    expect(await ui.find({ type: 'Text', text: /◐ waiting ↻4m/ })).toBeDefined()
    await $.tool.call({ tool: 'CronDelete', id: 'loop' } as never)
    expect(await ui.find({ type: 'Text', text: /✓ idle/ })).toBeDefined()
    await ui.unmount()
  })

  test('shows the next run that the cron tools report, until the cron goes', async ($, on) => {
    world(on)
    on('tool.call', { tool: 'CronCreate' }, () => ({ result: { id: 'c1', humanSchedule: '', recurring: false, nextFireAt: 7 * MIN } }) as never)
    on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [{ id: 'c1', nextFireAt: 9 * MIN }] } }) as never)
    on('tool.call', { tool: 'CronDelete' }, ($, e) => ({ result: { id: e.id } }) as never)
    await $.session.start(START)
    const ui = await $.ui.mount(BAND(200))
    await $.tool.call({ tool: 'CronCreate', cron: '7 0 * * *', prompt: 'p' } as never)
    expect(await ui.find({ type: 'Text', text: /◐ waiting ↻7m/ })).toBeDefined()
    await $.tool.call({ tool: 'CronList' } as never)
    expect(await ui.find({ type: 'Text', text: /◐ waiting ↻9m/ })).toBeDefined()
    await $.tool.call({ tool: 'CronDelete', id: 'c1' } as never)
    expect(await ui.find({ type: 'Text', text: /✓ idle/ })).toBeDefined()
    await ui.unmount()
  })
})
