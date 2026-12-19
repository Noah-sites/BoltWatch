# BoltWatch — quick editing map

Repository: Noah-sites/BoltWatch, branch main. Public site: https://noah-sites.github.io/BoltWatch/
Plain HTML/CSS/classic JavaScript; no build step. Use relative paths so GitHub Pages works under /BoltWatch/.

## Start here
Read only the relevant file(s) for the user's request, not all HTML pages. Fetch the latest revision first. Edit narrowly, preserve unrelated changes, and use the latest blob SHA when updating. Never overwrite the automatic JSON feeds with speculative values.

| Request | Files |
| --- | --- |
| Home / roster layout and shared update footer | index.html, styles/brand.css (home routing, shared styles); styles/players.css (roster) |
| Line combinations and NHL depth chart | lines.html (LINE SNAPSHOT markers), styles/lines.css |
| Lightning injury report | index.html, between INJURY REPORT comment markers; styles/players.css |
| Player tracker filters, sorting, roster rendering, portraits and shared state | scripts/players.js |
| Player card analytics, percentiles, rating, microstats and card styling | scripts/player-analytics.js; styles/player-card.css |
| Career stats, history charts and season summaries | scripts/player-career.js |
| Player profile dialog, tabs and opening cards | scripts/player-profile.js |
| Roster events, settings, CSV and live feed refresh | scripts/player-runtime.js |
| Teams layout / styling | styles/teams.css, teams.html (markup) |
| Teams schedule / standings UI | scripts/teams.js |
| Scouting layout / styling | styles/scouting.css, scouting.html (markup) |
| Scouting filters, profile and live-data integration | scripts/scouting.js |
| Prospect rankings, tiers, projections, sources | data/scouting-rankings.js |
| Prospect photos and attribution | data/scouting-photos.js |
| NHL player / standings / schedule collector | scripts/update_nhl.py, .github/workflows/update-nhl.yml |
| AHL and ECHL collectors | scripts/update_affiliates.py, .github/workflows/update-affiliates.yml |
| Shared browser feed loader, polling | scripts/data-loader.js, scripts/nhl-feed.js |
| Live NHL data | data/nhl.json (collector-owned) |
| Live affiliate data | data/affiliates.json (collector-owned) |
| Curated international/college/junior/basic/advanced stats, transactions and saved fallback | index.html data declarations and static markup (compatibility contract below) |

## Player script load order
Classic scripts intentionally share the browser global lexical environment. Load `players.js`, `player-analytics.js`, `player-career.js`, `player-profile.js`, then `player-runtime.js`, in order after the inline snapshots and performance library. Only runtime initializes the roster and polling. `bwFetchPlayerData` delegates to `BoltWatchData`, raw GitHub first with local fallback; feeds retain independent validation, cache and stale-data behavior.

## Page-specific presentation files
- Homepage dashboard logic: `scripts/home.js`; dashboard and sticky navigation styling: `styles/home.css`. Keep the small early routing script and the canonical snapshot declarations inline in `index.html` for compatibility. The no-JS fallback markup remains there too.
- Salary cap: `cap.html` (contract snapshot), `scripts/cap.js` (interaction), `styles/cap.css` (presentation).
- Injury report: `injuries.html` (fallback table), `scripts/injuries.js` (sorting/fetch), `styles/injuries.css` (presentation).
- News: `news.html` (markup), `scripts/news.js` (rendering/feed), `styles/news.css` (presentation).
- Page-specific styles load in the original cascade order; classic scripts load in their original document order. Keep paths relative to the repository site root.

## Data and compatibility
- Line combinations use dated, sourced editorial snapshots in lines.html. Verify current transactions and projected even-strength lines, PP/PK and goalies separately; label historical units and unconfirmed starters. Use IR, O and DtD only with reporting support, and update the injury report in index.html consistently. Do not label past-game deployments as confirmed future lines. Preserve Home, Roster Stats, Standings & Schedule, Line Combos and Scouting navigation on all ten HTML pages. The homepage is index.html; roster is index.html#roster (same file, preserving parser compatibility). Keep data freshness indicators at the bottom, including the line snapshot date inside the LINE SNAPSHOT markers.
- Injury report is a manually sourced, dated snapshot. Verify current team/NHL injury and roster reports, distinguish official IR from expected absence and pending availability, update count/date/source links together. Never infer an IR transaction or return date. Keep native details/summary so it works without JS. scripts/players.js derives badges from the injury report; synchronize pre-rendered roster, native leader and sidebar badges in index.html whenever injury statuses change.
- Keep INITIAL, SOURCES, ADVANCED_SNAPSHOT, ADVANCED_SOURCES, POSSESSION_SNAPSHOT, POSSESSION_SOURCE, ADVANCED_SUPPLEMENT and SUPPLEMENT_SOURCES in index.html as single-line classic JS const declarations. JSON declarations must remain valid JSON, exactly `const NAME=...;\n`. The daily BoltWatch task and scouting refresh parse these declarations. Do not move or duplicate them unless migrating every consumer and automation together.
- index.html contains a large serverless CSS/HTML fallback table for browsers without JavaScript. Preserve it and update its matching rows when changing saved basic stats. The corresponding live player UI lives in scripts/players.js; styling and fallback rules are in styles/players.css.
- scouting.html has a bundled JSON fallback (script id="fallback") for network failures; scripts/scouting.js prefers data/roster-snapshot.json, with index.html parsing retained as fallback, then overlays live feeds. Keep the fallback schema compatible; refresh it when making a substantial snapshot change.
- Do not auto-rank all affiliates. Scouting is an editorial shortlist; data/scouting-rankings.js is the source of truth. Keep the rank/photo names matched to INITIAL. Rank/tier changes are deliberate, not driven by raw points.
- data/scouting-photos.js maps exact player names to [image URL, credit URL, credit label, crop mode]. Use real verified player photos, with attribution and initial fallback; no guessed URLs.
- Missing is null, not zero. Preserve per-metric sample/source/date and five-on-five scope. Do not use unrelated league stats or silently mix samples.
- Watchlist storage key: boltwatch-stars. Advanced mode: boltwatch-advanced.
- NHL refresh runs every 10 minutes; affiliates every 20 minutes, subject to GitHub scheduling. The browser polls published snapshots every 5 minutes while visible.
- Preserve the sticky header, compact iPad/mobile layout, accessible controls, and JS-free player/teams fallback.

## Validation checklist
1. Check syntax of affected JS files (node --check path); if editing Python run python3 -m py_compile.
2. Check links and load order: players data declarations before scripts/players.js; scouting fallback, shared data loader, feed loader, rankings, photos, then scripts/scouting.js.
3. Validate JSON data and missing-value semantics. Confirm ranks are unique and photos match names.
4. For feed edits inspect published JSON and per-feed logs, not merely a green Actions run.
5. Verify the actual page where possible; explicitly report if live browser testing or deployment remains unverified.
6. Add/update files without rewriting whole unrelated pages; when creating an external dependency, commit it before the HTML that loads it. Never force-push.

This is a navigation guide, not instructions to run unrelated edits.

## Automatic maintenance (five-wave integration)
- GitHub Actions: NHL collector every 10 minutes, affiliate collector every 20 minutes, official NHL game logs every 30 minutes, transparent portrait generation daily at 19:45 UTC (and on portrait-map/script changes). Schedules are best effort. Both league collectors publish per-feed `checked`, `attempted`, and `check_status`; `updated` still means the data changed. A whole-run failure leaves the previous published data and may leave its heartbeat overdue; check the Actions logs.
- Home, Roster Stats, Teams, and Scouting poll published feeds while visible. Footer health bubbles distinguish successful checks from data-change timestamps. Editorial line combinations have a separate dated snapshot, not a live lineup API.
- Official game-log metrics (TOI/GP, SOG, SH%, PIM) are calculated only when the Tampa Bay team stint has complete matching GP and G/A totals. Keep expected-goal, SAT/USAT and other manually sourced samples separate, with their own sample dates and attribution. Do not manufacture advanced stats.
- The daily BoltWatch research task maintains verified transactions (#recent-moves), injuries, lines, unsupported-league stats and sourced advanced snapshots, and reviews prospect rankings. The homepage's newest transaction and injury cards derive from the roster's corresponding source sections. Maintain no-JS fallbacks together with the interactive versions.
- Homepage additional news: `data/editorial-news.json` is research-task owned, schema 1 with checked/updated ISO timestamps (or null) and stories [{date, title, summary, source, url}]. Only confirmed, attributable stories with verified HTTPS URLs; sort newest first, deduplicate, retain at most 12. The homepage shows up to six additional stories, excluding its leading transaction. Never claim a new successful research pass if none occurred.
- New NHL/AHL/ECHL players are merged by verified feed IDs or carefully normalized names; use official current-season NHL portraits or verified HockeyTech ID-based affiliate sources. The portrait builder preserves curated mappings, and initials remain the fallback. Keep custom audited crops intact; no old-team, action or fabricated images.
- Safari WebKit integration test must enter Home then Roster Stats before interacting with roster controls. Preserve test assertions for performance charts, goalie charts and uncaught page errors.

- Dedicated Injury Report (`injuries.html`) fetches the canonical #injury-report cards from index.html, preserving a no-JS table fallback. Maintain each card’s data-return-start (ISO earliest date or empty for unknown), data-return-label, data-return-basis, data-detail, data-reported, data-return-source and data-status-source alongside status/type/note. Update the saved table rows, counts and date in injuries.html in the same daily research pass. Unknown timelines sort last; clearly label tracker estimates vs team-reported ranges. Preserve Injury Report in every page navigation. Newer official/team-reported windows override outdated tracker estimates.

- Salary Cap (`cap.html`) is a dated, manually verified contract snapshot. Maintain all signed NHL contracts including affiliate assignments, cap hit/AAV, final season, expiry status, verified clauses and sources; distinguish unknown clauses from no clause. Update team projected cap and space from a current cap source independently of all-contract AAV sums. Keep the roster grouping date explicit, future illustrative commitments labeled, and no-JS table in sync with data attributes. Preserve Salary Cap in all navigation.

## Compact shared roster snapshot
- `data/roster-snapshot.json` is generated by `scripts/build-roster-snapshot.py` from the canonical eight inline declarations in `index.html`. Scouting prefers the generated snapshot and retains the original HTML recovery path. Do not manually edit the generated file. Its workflow runs on index edits and once daily. Keep the inline declarations until the editorial automation is explicitly migrated.

## Portrait optimization
- `scripts/optimize-portraits.py` consolidates only exact duplicate headshots and converts only manifest-addressed hashed PNGs to pixel-identical lossless WebP. It protects explicit paths, named NHL PNGs, curated crops and all source cutouts. The portrait workflow runs it after generation. Never delete a unique original cutout or change framing during optimization.

## Shared data loader
- `scripts/data-loader.js` must load before the feed and analytics consumers. It validates responses per consumer, coalesces in-flight requests, uses short live-feed caches and longer caches for slow-changing data. Explicit NHL refresh bypasses the cache; failed requests never overwrite last good data.

## Additional feature map
- Compare: `compare.html`, `scripts/compare.js`, `styles/compare.css`.
- Trends: `scripts/trends.js`, `styles/trends.css`, `data/game-logs.json`, `data/ovr-history.json`.
- Stock Watch pauses players on the injury report. During injury updates, add confirmed in-game injury interruptions to `injuryGames` in `scripts/trends.js` with the NHL player ID, game ID and source URL. Keep the entry after the player returns. Low ice time alone is insufficient evidence. Match the homepage fallback to the four names ranked in `scripts/home.js`.
- Shot Maps: `shot-maps.html`, `scripts/shot-maps.js`, `styles/shot-maps.css`, `scripts/build-shot-maps.py`, `data/shot-maps.json`.
- Predictions: `predictions.html`, `scripts/predictions.js`, `styles/predictions.css`, `scripts/build-predictions.py`, `data/predictions.json`. Preserve locked pregame forecasts. Experimental models remain separate until validated.
- `tests/audit-repo.py` verifies local references, unique static IDs, navigation, script order, manifests, and snapshot/forecast integrity. `tests/data-loader.mjs` validates cache behavior and failure recovery. Keep the browser regression and contrast audits as well.
