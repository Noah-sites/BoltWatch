# BoltWatch 2.0

## Starting point · December 18, 2026 ET

GitHub Pages at /BoltWatch/ served the same index blob as main at 82df8d0. Pages deployment passed. The last ten commits refreshed league feeds. No existing public version counter was present. Track release candidates in this record and publish the version in the shared footer at release.

Reviewed AGENTS, README, roadmap, 651 tracked paths, 18 workflows, 16 page templates and the separate roster route. Local WebKit captures at 1440, 768 and 390 covered all 17 views. No document overflow or uncaught errors. Inspected the published home in WebKit. Static, loader, feed, model and iPad regression tests passed. Local HTML plus referenced style and script sizes, individually gzipped at level six, totaled 125,105 bytes on Home, 27,745 on Teams and 18,272 on Predictions. Excludes dynamic data and media.

The three-column home gives an empty transaction graphic more space than reporting. A redundant Overview row, two header bands and introductory links use much of a phone screen. Some secondary destinations scroll out of sight. Dark stacked panels and repeated label styles flatten the hierarchy. Shared header styles are duplicated across four layout files. Snapshot dates need to stay visible when requests fail. The home schedule fallback still begins December 7. The site has player portraits, but no cleared library of action photography.

## Coverage and plan

1. Replace the metallic brand bar, unify colors, typography, form states, headings and rules. Retain system fallbacks and independent attribution.
2. Lead with the matchup and attributed reporting. Preserve news categories, related links, standings, calendar, injuries, moves, league leaders, forecast and trends.
3. Keep all six navigation groups and direct URLs, improve phone access and support keyboard dismissal. Keep the static menu.
4. Review the sortable roster, watchlist, comparison radar, shot maps, forecasts, schedules and opponent reports, depth chart, injuries, contract and draft tables, game reports, GM scenarios and history.
5. Improve player cards, career and trend views, scouting tiers, comparison and portrait fallbacks.
6. Edit for concision. Connect the ranked list, depth and contract paths, Stock Watch, grades and milestone tools. Build a dated weekly digest from existing records.
7. Check 1920, 1440, 1024, 768, 390 and 360 widths, no-script fallbacks, data contracts, interactions, contrast, paired performance and publication.

## Boundaries

Keep all eight roster declarations, fallback table and scouting JSON, script order, canonical injuries and moves, lineup markers, saved filters, prediction locks and named sources. Never infer rights, health or outcomes. Preserve the editorial feed, collector files, assets, workflows and browser storage keys. Use one atomic tree per wave with an expected main SHA and recheck the committed blobs. No new third-party runtime dependencies.

## 2.0 rc.1 · Visual system

A custom vector wordmark, solid masthead, paper background, serif titles, numeric spacing and a shared semantic color palette replace metallic treatments. Kept the existing Libre Franklin request with system fallbacks and the independent footer. Updated chart series colors for the lighter surface. All 17 views rendered at 1024. A design scan caught the injury names and three dark chart variants inheriting light-surface colors. After correcting their scopes, the 40-state contrast scan returned zero findings, matching baseline. The static, loader, feed, model and iPad WebKit tests passed. Local regression runs use snapshots and block external requests. The public check is separate.

Verified rc.1 at [f646c8e](https://github.com/Noah-sites/BoltWatch/commit/f646c8e246a3cb11c038b131ef387bc23ef0a599).

## 2.0 rc.2 · Home

Put the score strip and actual reporting first. The selected Dec 18 story uses its two reviewed NHL cutouts, with text-only treatment for unmatched stories. Keep up to six stories and label rumors separately. The dated fallback uses the published Dec 18 NHL and affiliate snapshots, plus the canonical four injury rows. Checked desktop, tablet, 390 and 360 layouts and no-script routes. Two rapid reload diagnostics exposed an interrupted offscreen portrait manifest request. Deferred the roster observer until a roster route opens. Both blocked-remote and fixture-backed reload cases then passed, including deduplication and rumor isolation. Static, model and WebKit iPad tests passed. No feed changes.

Verified rc.2 at [c40c227](https://github.com/Noah-sites/BoltWatch/commit/c40c2278f15a89b315ca5906644048e2ae9fb2bd).

## 2.0 rc.3 · Navigation

Removed the permanent second row and grouped 18 destinations under six headings. Added keyboard opening, Escape and focus return, current-link status, direct shortcuts and a phone menu. Existing static links remain, with additional no-script destinations in the footer. Distinguished roster settings from the site menu. Corrected the initial active link during parsing. Inspected 20 layouts, tested Home to Roster, routes, menu and loaded portraits at 1024, 768, 390 and 360. Static checks, loader and model tests and WebKit iPad passed.

Verified rc.3 at [43b42d9](https://github.com/Noah-sites/BoltWatch/commit/43b42d9ed34172ca2b64b13a655c6220dfc80abb).

## 2.0 rc.4 · Stats, charts and game reports

Denser roster columns, sticky sort rows and first columns, keyboard-scrollable table regions, compact contract metrics, labeled shot keys and distinguishable season lines. Injury rows stack below 780px. The lineup banner now names the Dec 17 Calgary warmups already cited below it, correcting a leftover Pittsburgh heading. PP2 and PK remain dated Dec 15 projections. No change to math, sorting or source records. Checked 20 renders and 4 phone refinements. WebKit regression, models and static checks passed, with zero findings in 40 contrast states. The next wave addresses slow or unavailable remote portraits.

Verified rc.4 at [1a4b441](https://github.com/Noah-sites/BoltWatch/commit/1a4b44199446811518bd8e22faded91b45c77c7e).

## 2.0 rc.5 · Player profiles and scouting reports

Reworked the player header, tabs, career and trend links. Prefer the stored NHL portraits and keep credited fallbacks. The phone scouting report opens beneath the selected row and returns to the rankings. Tested selection, starring and search at 390 and 1024 and inspected 16 layouts. One shared close-button color failed in 16 states. A dark button surface brought the repeat 40-state scan to zero findings. All static, model and iPad WebKit tests passed.

Verified rc.5 at [982a2bc](https://github.com/Noah-sites/BoltWatch/commit/982a2bcf17f79323483f2460030fe01e6feb4387).

## 2.0 rc.6 · Reporting and recurring features

The Weekly Bolt uses seven Eastern calendar days of completed NHL results and sourced news, excluding rumors. Added links to reports and Postgame Grades, the 16 published prospects in this edition of BoltWatch 20, The Pipeline, The Cap Outlook and Milestone Tracker. Added a chart of signed depth by position. No new scoring rules, contracts, predictions or reporting. Inspected 27 renders. Restored the standouts description after a regression test caught its absence. The repeat suite passed, including 40 contrast states. New tests/editorial.mjs exercises Eastern midnight, unsafe and duplicate links, rumor separation, final scores, scouting and depth counts.

Verified rc.6 at [97b35d6](https://github.com/Noah-sites/BoltWatch/commit/97b35d6d36ee35edfffcdb709b0577799b656c5a).

## 2.0 release · BoltWatch 2.0

The footer on every page now shows BoltWatch 2.0. Aligned the masthead with its content, unified disclosure arrows, refreshed stylesheet and script cache keys, honored reduced motion, and loaded the local portrait manifests before remote updates. Marked the saved team and roster dates above the static data. Removed indefinite loading messages when scripts are disabled. The homepage identifies its four-player injury preview and links to all five records.

### Release checks

- WebKit at 1920, 1440, 1024, 768, 390 and 360 pixels across all 16 pages, the roster route and one player report. All 108 captures fit the document with no uncaught errors. Wide data tables retain their own internal scroll.
- Another 18 captures covered the weekly recap, prospect pair, organizational depth, postgame report, opponent scouting and records. All 34 no-script captures passed at 1440 and 390. With remote pictures blocked some affiliate photos were still resolving after 400 ms. All six settled roster renders had no visible broken images.
- Matched navigation links, focus return, chart and metric changes, report downloads, watchlists, forecast and scoring checks, 34 finished games with 34 shot maps, 48 contract ledger rows, 31 historical seasons and 455 alumni. Data loader, feed checks, game joins, prospect and reminder views, new editorial regression, JavaScript syntax and repository audit passed. Forty sampled contrast states returned zero findings.
- Verified all eight inline roster declarations against the initial revision. No collector, workflow, generated JSON or locked forecast was edited by the redesign. Automatic feed updates were retained. The first six commits passed GitHub Pages, Safari engine compatibility and roster snapshot checks.

### Paired local performance

Five cold WebKit trials per version at 1024 px using tests/measure.mjs. Median times in milliseconds from navigation to DOMContentLoaded and to the first test query finding a data element. External traffic blocked. Timing varies with the host. Transfer estimates sum individually gzipped HTML, directly referenced scripts and CSS at level six, excluding fonts, dynamic data and images.

| View | DOM before → 2.0 | Data before → 2.0 | Gzip bytes before → 2.0 |
| --- | --- | --- | --- |
| Home | 814 → 407 | 1118 → 659 | 125,105 → 129,564 |
| Standings and schedule | 91 → 42 | 813 → 542 | 27,745 → 30,194 |
| Predictions | 33 → 35 | 697 → 367 | 18,272 → 20,706 |

Project HTML, JavaScript and CSS total 997,844 bytes compared with 963,944 at baseline. No new external library. These local measurements cannot predict a fan's network or device speed.

### Limits and next review

The site serves dated snapshots. JavaScript enables the interactive reports and automatic refreshes. Keep the 16 existing prospect assessments until further players have published reviews. Unmatched news leads use text. No third-party action photography was added. The game grades and forecasts remain experimental. Test on physical iPads and small phones, plus Chromium, before drawing wider browser conclusions. Prioritize the time to find a game, a player and the injury list in a reader test.

## 2.0.1 · Automatic dark mode · December 19, 2026

All 16 templates follow the system appearance, including changes while a report is open. Light mode keeps the 2.0 design. Dark mode restores the original page background (#07101f), panels (#0e1c30), rules (#23344b), type (#f0f5ff), muted type (#9aacc5) and links (#66b6ff). Shared CSS also controls inline chart colors. No theme preference is stored.

Verified 72 dark and 36 light page captures, 10 dark no-script views and 12 additional dark reports in WebKit. The live theme switch preserved the open career tab, search term and contract table. The first dark scan caught the chart picker label. After correction, 45 states passed in both modes with zero reported contrast findings. The repository audit, data tests, analytics tests and WebKit interaction suite passed.
