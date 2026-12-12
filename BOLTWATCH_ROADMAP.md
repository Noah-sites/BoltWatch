# BoltWatch development record

## Audit · 12 December 2026

Starting revision a384967. 613 tracked files, 33,631,686 bytes of Git blobs. The 12-page static audit and loader tests passed. Home's local HTML, CSS and classic scripts total 559,241 bytes (117,892 individually gzip level 6), teams 84,892 (24,935), predictions 35,798 (13,339). Excludes fonts, images and dynamic requests. Local Chromium launcher lacks its executable. Use CI WebKit for rendering. Do not read transfer estimates as load times.

Reviewed the file inventory, ownership map, page dependencies, collectors, workflow triggers, validators, cached data and models. Keep the canonical inline declarations and no-JS roster despite their size. Reuse grouped navigation, shared loaders, game-ID-based joins, official logs, reconciled shot maps, editorial scouting, salary rows, OVR, 33 archived seasons and the existing 4,000-run simulator. Preserve manual snapshots and automation boundaries.

Recent NHL publications at 18:26, 19:47, 20:48 and 21:51 UTC are much farther apart than the nominal schedule. Actions run 49030768300 started at 21:51:05 and finished collection at 21:51:08 (all three unchanged). Delivery latency precedes collection in that example. Affiliate heartbeat at 21:05 was already overdue by 22:15. Other risks include incomplete roster acceptance, fallback rollback, missing health on secondary pages, stale pregame rendering, correlated OVR inputs and no event or shift archive.

## Work plan

1. Guard snapshots, monitor freshness, improve scheduler resilience and investigate shift sources.
2. Route schedule and home to one timestamped game report, with archive and explicit coverage.
3. Separate game grades from season strength, evaluate forecasts, expand the simulation and test shift attribution.
4. Join historical, career and editorial records on demand.
5. Reuse dated contracts in local hypothetical scenarios.
6. Review launch rights, accessibility, sharing, privacy, discovery and regressions.

Each section below records evidence and limitations. Production rollout and external source rights require independent verification.

## 1 · Reliability

Added staggered catch-up through the independent game-log schedule. Shared workflow concurrency and heartbeat thresholds avoid redundant refreshes. Still best effort when GitHub delays all schedules. Guards reject lost fixtures, incomplete finals, missing NHL appearances, large affiliate truncations and missing game-log IDs. Browser cache compares per-component dates and coalesces failed requests. Secondary pages load league status on demand. Rechecked syntax, static audit, loader rollback/failure and heartbeat/truncation cases. Improvement pass addressed the failure request stampede.

NHL shiftcharts contain intervals, not guaranteed future units. New automated extraction and injury/transaction inference are withheld pending rights and verified inputs. Keep dated projections distinct from confirmed lineups. No manual or collector data edited. Check future Actions logs for catch-up effectiveness.
