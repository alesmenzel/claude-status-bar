import type { Segment } from '../segment'
import { activity } from './activity'
import { cache } from './cache'
import { ctx, legend } from './context'
import { cost } from './cost'
import { limit5h, limit7d, limitSpend } from './limits'
import { session } from './session'

// Every built-in segment, by id.
export const BUILTIN_SEGMENTS: readonly Segment[] = [
  activity,
  limit5h,
  limit7d,
  limitSpend,
  ctx,
  legend,
  cost,
  cache,
  session,
]

export { activity, cache, cost, ctx, legend, limit5h, limit7d, limitSpend, session }
export { ACTIVITY_CELLS, activityState, describeTasks, duration, IDLE } from './activity'
export type { ActivityState } from './activity'
export { COPIED_MS } from './session'
