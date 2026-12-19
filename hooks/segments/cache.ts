import type { SessionPromptCache } from 'claude-code'

import type { Run, Segment } from '../segment'
import { CLOCK_PLACEHOLDER, clockText, label, levelColor, runsWidth, systemLocalTime, timeOfDay, value } from '../segment'

const TTL_MS: Record<SessionPromptCache['ttl'], number> = { '1h': 60 * 60 * 1000, '5m': 5 * 60 * 1000 }

// The hover view: the local time of the request that wrote the cache, in the
// first form that fits the segment's cells: `cached at 14:32`, `cached 14:32`,
// then `since 14:32`.
export const cachedHover = (at: string, width: number): Run[] => {
  const forms: Run[][] = [
    [label('cached at '), value(at)],
    [label('cached '), value(at)],
    [label('since '), value(at)],
  ]

  return forms.find(runs => runsWidth(runs) <= width) ?? forms[forms.length - 1]!
}

// The prompt cache countdown to the engine's `expiresAt`: `cache 04:32`,
// always mm:ss so its width never changes; `cache --:--` while nothing is
// cached and `cache 00:00` once the cache has gone cold. Colored by the
// elapsed part of the TTL, as the meters are by use: blue past 50%, orange
// past 75%, magenta past 90%. On hover, the time of the request that wrote
// the cache.
export const cache: Segment = {
  id: 'cache',
  render: ({ data, now }) => {
    const expiresAt = data.promptCache?.expiresAt
    if (expiresAt === undefined) return [label('cache '), value(CLOCK_PLACEHOLDER)]
    const ttlMs = TTL_MS[data.promptCache!.ttl]
    const left = Math.max(0, Math.min(ttlMs - 1000, expiresAt - now))

    return [label('cache '), value(clockText(left), levelColor((ttlMs - left) / ttlMs))]
  },
  hover: ({ data, localTime = systemLocalTime }, width) => {
    const expiresAt = data.promptCache?.expiresAt
    if (expiresAt === undefined) return null

    return cachedHover(timeOfDay(localTime(expiresAt - TTL_MS[data.promptCache!.ttl])), width)
  },
}
