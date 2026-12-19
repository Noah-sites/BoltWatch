# BoltWatch development record

## Audit · 12 December 2026

Starting revision a384967. 613 tracked files, 33,631,686 bytes of Git blobs. The 12-page static audit and loader tests passed. Home's local HTML, CSS and classic scripts total 559,241 bytes (117,892 individually gzip level 6), teams 84,892 (24,935), predictions 35,798 (13,339). Excludes fonts, images and dynamic requests. Local Chromium launcher lacks its executable. Use CI WebKit for rendering. Do not read transfer estimates as load times.

Reviewed the file inventory, ownership map, page dependencies, collectors, workflow triggers, validators, cached data and models. Keep the canonical inline declarations and no-JS roster despite their size. Reuse grouped navigation, shared loaders, game-ID-based joins, official logs, reconciled shot maps, editorial scouting, salary rows, OVR, 31 of 33 historical seasons and the existing 4,000-run simulator. Preserve manual snapshots and automation boundaries.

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

## 2 · Game Center

One route per NHL regular-season game ID, home phase routing, schedule and forecast links, preview metrics, dated availability and projected units when matched, game scores, locked pregame comparison and on-demand final reports. Reconciled 30 of 30 available final shot maps against dates, venue and final goals, including shootout handling. Period shares measure pressure, not win probability. A second pass rejects changed scores and locks made at puck drop. Static audit covers 13 pages. WebKit's old minimum-link count failed on the single-child News group. Replaced with six-group and active-link assertions and added a Game Center mobile test.

Score updates are delayed by published feed cadence. No verified in-game clock, penalty stream, live box score, live shots or opponent lineup feed. Link to official play-by-play. No invented event ordering within a period. Historical reports regenerate from current verified data, with original locks only when available. Grades follow in wave 3.

## 3 · Experimental intelligence

Game cards, three highest available marks, rolling watchlist/profile summaries and a role-specific shrunk OVR sensitivity check. Full formulas on Predictions. Existing ratings and locks untouched. On the 30-final snapshot, 342 forward, 197 defense and 30 goalie marks averaged 69.5, 69.9 and 67.9. First vs second ten appearances for 17 eligible skaters gave r = 0.688. Descriptive stability only. Season inputs complete for 646 of 646 published overalls. Historical player-level advanced snapshots are insufficient for predictive validation. Keep experimental.

Added Atlantic finish and seeding distributions to the existing simulation, lock/time and schedule guards, log loss, an isolated chronological calibration rerun and even-odds benchmark. Same-day leakage, seed conservation and shifts tested offline. Only the Actions audit can confirm the fresh holdout run. No production retuning on viewed data. Offline shift_units.py requires authorized full regulation charts with verified positions. It excludes ambiguous changes, empty nets and overtime. No public line claims or chemistry rankings until game and event coverage are verified. WebKit reached a separate roster load timeout before secondary pages. Wait for DOM readiness, retaining the actual visible roster check.

### Follow-up evidence

Actions 49034196273 passed the updated WebKit and contrast suite. Prediction job 150825028645 published seeding and replayed 1,226 eligible 2025–26 games. Frozen accuracy/Brier/log loss 54.89% / .24476 / .68227, home prior 52.28% / .25039 / .69394, 20% shrink candidate 54.00% / .24481 / .68246. Rejected the shrink adjustment. Continue prospective scoring.

## 4 · Franchise and development

Selectable cumulative team comparison through equal games, Cup seasons, goal share, leaderboard changes, dated pace targets, NHL player stage and year-of-birth comparisons, prospect paths, contract coverage and expiring depth. Reused collector rows, preserved editorial stages and added birth year to the existing verified identity response. No new upstream calls. GP matching uses nearest recorded season boundary within 20 games. No cross-league translation, age imputation, universal era factor or inferred rights. Depth reflects listed contracts. Checked 31 seasons and 455 alumni, pace targets and Kucherov career reconciliation. Corrected initial expected count to actual coverage. 2006–07 and 2008–09 are absent. Label partial leaderboards and link official records. 2004–05 was not played. Mark championship seasons explicitly because 2019–20 includes extra postseason wins.

## 5 · Roster simulator

Reused salary rows and extracted the existing teammate comparison calculation. The ledger replays promotions, demotions, extensions, signings and hypothetical trades with player and pick movement. Only held, unconditional picks start as available. Changes can be undone or saved under a device-local name. Changed base rosters block accidental replay. Checked 48 rows and $100,336,666 of active AAV. Tested expiry boundaries, extension timing, invalid money, double trading, undo by replay and base isolation. Added WebKit save/reload coverage. Improvement pass clarified overage sign and required an outgoing trade asset.

This is active AAV arithmetic. Full demotion relief is a scenario assumption. Unsupported LTIR, waivers, retention, buried charges, clauses, bonuses, buyouts, roster and trade compliance are listed in the UI. Reported standard-contract count and rows in the dated table differ. Do not infer official space or legal roster status from their sum.

### Launch source review · shared ice

MoneyPuck lists a noncommercial line download at https://moneypuck.com/data.htm. Added a separate daily collector for season 5v5 combinations, matching the official roster IDs and position groups and rejecting invalid or regressive samples. Tested fixture parsing and duplicates. Publish public results only after inspecting real collector output. This cannot establish starters, special teams or future lineups.

## 6 · Public launch

Collector job 150827047325 matched 44 observed 5v5 groups (24 forward trios, 20 pairs, zero unmatched). Feed commit 9e9d93a. Public Line Combos now separates those seasonal samples from dated projections. No special-teams claims from that download. WebKit run 49034821582 passed scenario save, reload, restore and undo.

Added metadata, sitemap, original branded social image, local PNG downloads for players, finals and prospect comparisons, skip links, focus and reduced-motion rules, onboarding, issue feedback, independent attribution and About. Sixteen pages audited. Optional local counts store only per-page views, visible time and active days on a device. No sitewide visitor aggregation or outgoing telemetry. No paid services or secrets. Measure workflow compares paired WebKit cold navigations with external assets blocked, then reports independent public GET checks. Browser export and public checks are recorded below.

Source review: https://moneypuck.com/data.htm allows credited noncommercial downloads. Keep visible attribution. https://www.nhl.com/info/terms-of-service restricts unauthorized automated compilation. Verify rights for existing league feeds, affiliate data, NHL EDGE, OnIce, PuckPedia, editorial photos, logos and redistribution before wider or commercial use. Public access is not a blanket license. Do not add scraping or infer official affiliation.

## Next priorities

1. Confirm redistribution rights before promotion. Monitor staggered catch-up timestamps during active games. Obtain authorized clock, penalties, box score and shift inputs before extending live coverage.
2. Reconcile missing historical seasons, contract-count differences and per-season comparability. Add independent historical advanced data before promoting any experimental rating.
3. Test the daily game-to-watchlist journey with fans on physical iPad and iPhone hardware. Track corrections and repeat use only with an approved aggregate endpoint and privacy review.

## Launch verification and improvement pass

2a66786 was served byte-for-byte by GitHub Pages for home, game, history, simulator, about and sitemap (run 49035246936). GitHub WebKit 49035246872 passed the iPad regression and PNG download. The contrast scan separately found two low-contrast BoltScore summaries, both from one light text rule. Changed it and added an expanded detail scan. Added a separate unmocked public WebKit check. The paired local benchmark measures time through a data-dependent selector check in five fresh browser contexts per build, holding feeds fixed and excluding remote media. It does not measure real visitor latency.

Improved forecast expiry, news caching, postgame goal timing and score progression, injury scoring context and expected-vs-actual margins. Missing or ambiguous event times retain period grouping. Timelines require published timestamps. Current game results and any disputed scores still belong to the existing collector.

## Final evidence · 12 December 2026 ET

Main changes are 2d8bfb0, 4d955d5, a1b1a29, 4310767, a543582, 47ffd94, 2a66786 and 1b38fef. Collector commits 9e9d93a, 98c5a82 and bbf1c6b published real unit samples, verified career years and timed attempts. Latest audit uses bbf1c6b before this documentation update. Tracked blobs grew from 613 files / 33,631,686 bytes to 649 files / 33,882,381 bytes (+0.75%), including refreshed data and tests.

| Page | Original DOM ready / data check, ms | Release DOM ready / data check, ms | Local HTML, CSS and JS gzip bytes before / after |
| --- | --- | --- | --- |
| Home | 191 / 305 | 190 / 310 | 117,892 / 124,997 |
| Teams | 84 / 214 | 53 / 212 | 24,935 / 27,745 |
| Predictions | 38 / 128 | 44 / 135 | 13,339 / 18,272 |

[Paired benchmark and public checks](https://github.com/Noah-sites/BoltWatch/actions/runs/49060425449) compared a384967 with 1b38fef. Small timing changes varied across runs. Avoid speedup claims. All ten public file responses matched checkout bytes. Unmocked 390px WebKit checks rendered the archived game report, prospect comparison, GM controls, shared minutes and forecast selector on GitHub Pages without page-level overflow or uncaught errors. [Regression suite](https://github.com/Noah-sites/BoltWatch/actions/runs/49060425568) passed with 40 contrast states and zero flagged findings. This covers emulated WebKit, not physical devices or full accessibility certification.

[Shot collection](https://github.com/Noah-sites/BoltWatch/actions/runs/49060425450) published 2,422 timed attempts including 183 goals across 30 of 31 finals. One attempted record lacked valid location or shooter data. Pittsburgh on Dec 12 had no shot coverage. Of 589 player games, 588 received grades. The November 19 Kucherov line shows one goal and zero shots, so it is excluded from grading. Current consistency check gives r = .666 across 18 skaters. Five original locks retained all pregame fields. Only two of six locks have settled, both misses. This is too little prospective evidence for a forecast quality claim.

[Catch-up run](https://github.com/Noah-sites/BoltWatch/actions/runs/49047614159) refreshed the overdue NHL schedule while skipping recent affiliate data. A later NHL publication gap reached 105 minutes. A scheduled static site cannot promise a live clock. Until an authorized live event feed is in place, preserve dated scores and official links. Prioritize returning fan interviews, shareable postgame reports with source dates, and comparison of opt-in repeat usage after privacy and rights review.

## BoltWatch 2.0

See [the redesign record](BOLTWATCH_2_OVERHAUL.md) for the page inventory, release candidates and validation. The data ownership and compatibility rules in AGENTS.md continue to apply.

Released the redesign in seven steps. The [release record](BOLTWATCH_2_OVERHAUL.md) includes the visual review and paired performance tests. Next, test the navigation with returning readers, collect rights-cleared photography for more leads and check the phone tables on physical devices. Retain the published data dates and prioritize refresh reliability.
