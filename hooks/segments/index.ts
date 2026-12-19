import type { Segment } from '../segment'
import { activity } from './activity'
import { cache } from './cache'
import { ctx, legend } from './context'
import { cost } from './cost'
import { limit5h, limit7d, limitSpend } from './limits'

// Every built-in segment, by id.
export const BUILTIN_SEGMENTS: readonly Segment[] = [activity, limit5h, limit7d, limitSpend, ctx, legend, cost, cache]

export { activity, cache, cost, ctx, legend, limit5h, limit7d, limitSpend }
export { ACTIVITY_CELLS, activityState, describeTasks, duration, IDLE } from './activity'
export type { ActivityState } from './activity'
