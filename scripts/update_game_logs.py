"""Publish official regular-season NHL game logs for the BoltWatch roster."""
import json
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import urllib.request

ROOT = Path("data")
roster = json.loads((ROOT / "nhl.json").read_text())
season = int(roster["season"])
path = ROOT / "game-logs.json"
try:
    old = json.loads(path.read_text())
except (OSError, ValueError):
    old = {}
previous = old.get("players", {}) if old.get("season") == season else {}
fields = ("gameId", "gameDate", "teamAbbrev", "opponentAbbrev", "homeRoadFlag",
          "goals", "assists", "points", "shots", "toi", "plusMinus", "pim",
          "powerPlayPoints", "shifts", "decision", "shotsAgainst", "goalsAgainst",
          "savePctg", "saves")
stamp = datetime.now(timezone.utc).isoformat()
def get(player):
    pid = str(player["id"])
    try:
        url = f"https://api-web.nhle.com/v1/player/{pid}/game-log/{season}/2"
        req = urllib.request.Request(url, headers={"User-Agent": "BoltWatch game logs", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=20) as response:
            payload = json.load(response)
        if not isinstance(payload.get("gameLog"), list):
            raise ValueError("Missing game log")
        unique = {}
        for game in payload["gameLog"]:
            if not isinstance(game.get("gameId"), int) or not game.get("gameDate"):
                continue
            item = {k: game[k] for k in fields if k in game}
            if game["gameId"] in unique or str(game["gameId"])[:6] != str(season)[:4]+"02":
                raise ValueError("Duplicate or out-of-season game")
            unique[game["gameId"]] = item
        games = sorted(unique.values(), key=lambda g: (g["gameDate"], g["gameId"]))
        # Do not replace a nonempty valid log with a transient empty response.
        prior = previous.get(pid, {})
        if any(g["gameId"] not in unique for g in prior.get("games", [])):
            raise ValueError("Shorter than prior snapshot")
        return pid, {"name": player["name"], "updated": stamp, "games": games}, True
    except Exception as exc:
        print(f'{player["name"]}: {type(exc).__name__}: {exc}', flush=True)
        return pid, previous.get(pid), False

players = [p for p in roster["players"]["data"] if isinstance(p.get("id"), int)]
with ThreadPoolExecutor(max_workers=4) as executor:
    results = list(executor.map(get, players))
valid = {pid: data for pid, data, _ in results if data is not None}
success = sum(ok for _, _, ok in results)
if not success:
    raise SystemExit("No NHL game logs fetched; existing snapshot preserved.")
output = {"schema": 1, "season": season, "source": "Official NHL game logs", "players": valid}
# Only update timestamps when a player's actual game log changes.
for pid, entry in valid.items():
    if entry.get("games") == previous.get(pid, {}).get("games") and previous[pid].get("updated"):
        entry["updated"] = previous[pid]["updated"]
tmp = path.with_suffix(".tmp")
tmp.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n")
tmp.replace(path)
print(f"Fetched {success}/{len(players)} NHL game logs; {len(valid)} published, {sum(len(p['games']) for p in valid.values())} player-game records.")
