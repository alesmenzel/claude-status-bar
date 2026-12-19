import type { Run, Segment } from '../segment'
import { label, METER_WIDTH, meter, PERCENT_PLACEHOLDER, percentRun, value } from '../segment'

// Cells the dollar figure takes: '$1.24' is padded to '   $1.24' and so on, so
// the bar keeps its width up to $9999.99. An estimate from $1000 drops the
// cents to make room for its glyph: '~$1235'.
const USD_WIDTH = 8

// Before a cost that includes a model with no known price, which the engine
// prices at another model's rates.
export const ESTIMATE_GLYPH = '~'

// The session cost against the `budgetUsd` option: `$1.24 / $10 ━─────── 12%`;
// with no budget (0, the default), the cost alone: `$1.24`. The engine gives
// mods no account budget in dollars (`session.usage` has the session's `cost`
// and the rate-limit windows' percentages only), so the budget is the
// person's own. `$-.--` before the session has a figure, and `~$1.24` when
// the engine estimates part of it (`hasUnknownPrice`).
export const cost: Segment = {
  id: 'cost',
  render: ({ data, isNarrow, budgetUsd }) => {
    const usd = data.cost?.usd
    const isEstimate = data.cost?.hasUnknownPrice === true
    const figure = usd === undefined ? '$-.--' : `$${usd.toFixed(isEstimate && usd >= 999.995 ? 0 : 2)}`
    const pad = ' '.repeat(Math.max(0, USD_WIDTH - figure.length - (isEstimate ? 1 : 0)))
    const runs: Run[] = isEstimate ? [label(pad + ESTIMATE_GLYPH), value(figure)] : [value(pad + figure)]
    if (budgetUsd > 0) {
      const fraction = usd === undefined ? undefined : usd / budgetUsd
      runs.push(label(` / $${budgetUsd} `))
      if (!isNarrow) runs.push(...meter(fraction ?? 0, METER_WIDTH), label(' '))
      runs.push(fraction === undefined ? value(PERCENT_PLACEHOLDER) : percentRun(fraction))
    }

    return runs
  },
}
