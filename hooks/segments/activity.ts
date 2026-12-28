import type { Color } from 'claude-code'

import type { Activity, ActivityTask } from '../../types'
import type { Run, Segment } from '../segment'
import { label, runsWidth, systemLocalTime, timeOfDay, value } from '../segment'

export const IDLE: Activity = {
  status: 'idle',
  waitingFor: null,
  since: null,
  isTurnRunning: false,
  tasks: [],
  crons: 0,
  cronRuns: [],
  wakeAt: null,
}

export type ActivityState = 'needs-you' | 'working' | 'waiting' | 'idle'

// The state the segment shows, in order of priority: a question to the
// person, a running main-loop turn, pending background work, then idle.
export const activityState = (a: Activity, now: number): ActivityState => {
  if (a.status === 'waiting') return 'needs-you'
  if (a.isTurnRunning) return 'working'
  if (a.tasks.length > 0 || a.crons > 0 || nextWake(a, now) !== null || a.status === 'busy') return 'waiting'

  return 'idle'
}

// The earliest wakeup or cron run still ahead. A cron whose reported run has
// passed counts in `crons` alone, until a cron tool reports its next one.
const nextWake = (a: Activity, now: number): number | null => {
  const ahead = [a.wakeAt, ...a.cronRuns.map(r => r.nextAt)].filter(at => at !== null).filter(at => at > now)

  return ahead.length > 0 ? Math.min(...ahead) : null
}

const LOOK: Record<ActivityState, { icon: string; word: string; color: Color }> = {
  'needs-you': { icon: '▲', word: 'needs you', color: 'warning' },
  working: { icon: '●', word: 'working', color: 'claude' },
  waiting: { icon: '◐', word: 'waiting', color: 'suggestion' },
  idle: { icon: '✓', word: 'idle', color: 'success' },
}

// Whole minutes, rounded down: '<1m', '10m', '1h', '1h 30m'.
export const duration = (ms: number): string => {
  const m = Math.floor(Math.max(0, ms) / 60_000)
  if (m < 1) return '<1m'
  if (m < 60) return `${m}m`
  const rest = m % 60

  return rest === 0 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 60)}h ${rest}m`
}

// The engine calls a subagent's task `subagent`; the bar says `agent`.
const taskType = (type: string): string => (type === 'subagent' ? 'agent' : type)

// The first two tasks and a count of the rest: 'shell: npm test, agent: review +1'.
export const describeTasks = (tasks: readonly ActivityTask[]): string => {
  const shown = tasks.slice(0, 2).map(t => `${taskType(t.type)}: ${t.description.slice(0, 40)}`)

  return shown.join(', ') + (tasks.length > 2 ? ` +${tasks.length - 2}` : '')
}

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`

// What follows the state word on the wide bar: the age of the state, or for
// waiting what is pending and when the next wakeup fires.
const detail = (state: ActivityState, a: Activity, now: number): string => {
  if (state === 'waiting') {
    const wake = nextWake(a, now)
    const parts: string[] = []
    if (a.tasks.length > 0) parts.push(count(a.tasks.length, 'task'))
    else if (a.status === 'busy') parts.push('agent')
    if (wake !== null) parts.push(`↻${duration(wake - now)}`)
    else if (a.crons > 0) parts.push(count(a.crons, 'cron'))

    return parts.join(' ')
  }

  return a.since === null ? '' : `${duration(now - a.since)} ago`
}

// The cells the segment pads to, so the groups after it hold still while
// the state changes. A longer text (hours past 9) widens it.
export const ACTIVITY_CELLS = { wide: 24, narrow: 11 } as const

const pad = (runs: Run[], width: number): Run[] => {
  const room = width - runsWidth(runs)

  return room > 0 ? [...runs, label(' '.repeat(room))] : runs
}

// What Claude does now: `● working 12m ago`, `◐ waiting 2 tasks ↻4m`,
// `▲ needs you 2m ago`, `✓ idle 1h 30m ago`. The narrow bar shows the icon
// and the word alone. On hover, what the state is about, in the first form
// that fits the cells: the dialog Claude waits on, the pending tasks, the
// next wakeup, or when the state began; on the narrow bar, the wide detail.
export const activity: Segment = {
  id: 'activity',
  render: ({ data, now, isNarrow }) => {
    const a = data.activity
    if (a === undefined) return null
    const state = activityState(a, now)
    const look = LOOK[state]
    const rest = isNarrow ? '' : detail(state, a, now)
    const runs = [value(`${look.icon} ${look.word}`, look.color), ...(rest.length > 0 ? [value(` ${rest}`)] : [])]

    return pad(runs, isNarrow ? ACTIVITY_CELLS.narrow : ACTIVITY_CELLS.wide)
  },
  hover: ({ data, now, localTime = systemLocalTime }, width) => {
    const a = data.activity
    if (a === undefined) return null
    const state = activityState(a, now)
    const wake = nextWake(a, now)
    const since = a.since === null ? undefined : `since ${timeOfDay(localTime(a.since))}`
    const withSince = (what: string): string[] => (since === undefined ? [what] : [`${what} ${since}`, what])
    const wakesAt = wake === null ? [] : [`wakes at ${timeOfDay(localTime(wake))}`]
    const forms =
      state === 'needs-you'
        ? withSince(a.waitingFor ?? 'input')
        : state === 'working'
          ? withSince('Esc stops it')
          : state === 'waiting'
            ? [...(a.tasks.length > 0 ? [describeTasks(a.tasks)] : []), ...wakesAt, ...(a.crons > 0 ? [`${count(a.crons, 'cron')} scheduled`] : []), ...(a.status === 'busy' ? ['background agent'] : [])]
            : withSince('nothing pending')
    const fitting = forms.find(f => f.length <= width)
    const text = fitting ?? (width >= ACTIVITY_CELLS.wide && forms[0] !== undefined ? forms[0] : detail(state, a, now))

    return [label(text.slice(0, width))]
  },
}
