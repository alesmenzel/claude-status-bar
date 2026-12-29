# Changelog

## Unreleased

- The cache timer, the cost and the context update after each request of a
  turn. Before, they updated when the turn ended, so in a turn longer than
  the TTL the timer showed `00:00` while the cache was warm.
- Hovering the cache segment of a cold cache shows the tokens that the next
  request writes again: `recache 62k`.
- The `activity` segment shows the time to the next cron run (`↻7m`) when a
  cron tool reported it. A session with only crons shows `◐ waiting`, not
  `✓ idle`.
- The `activity` segment removes the wakeup when `CronDelete` ends the loop.
- The hover of the `activity` segment names a subagent task `agent`, not
  `subagent`.
- The plugin has an icon.
- A new segment, `session`, shows the start of the session id (`⧉ 6887ab04`).
  A click copies the full id and shows it in a toast. On a crowded or narrow
  bar it is only the icon. It is last in the default `segments`. A `segments`
  list that you set yourself does not get it: add `session` to it.
- With `session`, the bar shows the short id from 160 columns and the icon
  from 151 columns. Below 151 columns the bar is narrow, and the icon needs
  82 columns.
- A new segment, `activity`, shows what Claude does now: `● working`,
  `◐ waiting` on background work (shells, subagents, `ScheduleWakeup`
  timers, crons), `▲ needs you`, or `✓ idle`, with the age of the state in
  whole minutes (`12m ago`) or the time to the next wakeup (`↻4m`). Hover
  shows the dialog, the pending tasks or the wakeup time. It is first in the
  default `segments`. A `segments` list that you set with `/status-bar
  segments` or in `/config` does not get it: add `activity` to it.
- With `activity`, the wide bar needs 148 columns (the context meter shrunk
  to 16 cells) and the narrow bar 79 columns.
- The 5h and 7d meters are 10 cells long (8 before), so the tick of the
  elapsed time moves in steps of 10% of the window. The wide bar now needs
  142 columns (138 before).
- The cost segment marks an estimate with `~` (`~$1.24`) when the cost
  includes a model with no known price (`hasUnknownPrice`). From $1000 an
  estimate drops the cents (`~$1235`), so the segment keeps its width.
- The cache timer counts down to the expiry that Claude Code reports
  (`promptCache.expiresAt`). Before, it counted from the end of the last
  turn, so in a long turn it showed `00:00` while the cache was warm.
- The `cacheTtl` option is removed. The timer uses the TTL that Claude
  Code reports.
- The 5h and 7d meters show a tick at the part of the window that has
  passed: `5h ━━━──┼──── 25%` is half way to the reset. The tick is `╋` in
  the filled part and `┼` in the rest. A window with no reset time and a
  narrow bar show no tick.
- The ctx meter fills to the tokens the last response used. Before, it
  filled to the /context estimate, which can be much larger, and showed a
  full bar at `127k/256k`. The groups keep their shares of the estimate.
- The context groups use the breakdown row `id` (Claude Code 2.1.340), and
  fall back to the row name when an engine sends no `id`.
- The tests match Claude Code 2.1.340, where the band asks each plugin for
  its own row, the test's too.
- The one-second clock tick restarts when it stops. A refused period or a
  hot reload can stop the tick. Status and turn events now start it again
  when it has not run for 5 seconds.
- A resumed session keeps the clock tick and re-measures the context, as a
  `/clear` does. Only a session that ends for good stops the tick.
- Hovering the cache segment shows the local time of the last response:
  `cached at 14:32`, `cached 14:32` or `since 14:32`, in the first form
  that fits the segment's width.
