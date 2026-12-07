"""Fetch NHL EDGE maximum skating speed and provider percentiles for Tampa Bay skaters."""
import json
import math
import urllib.request
import time
from datetime import datetime, timezone
from pathlib import Path

SEASON = 20262027
PATH = Path("data/card-edge.json")
BASE = "https://api-web.nhle.com/v1/edge/skater-detail/"
def parse(data, pid):
    if data.get("player", {}).get("id") != pid:
        return None
    stat = data.get("skatingSpeed", {}).get("speedMax", {})
    speed, pct = stat.get("imperial"), stat.get("percentile")
    if not all(type(v) in (int, float) and math.isfinite(v) for v in (speed, pct)):
        return None
    if not 0 < speed < 40 or not 0 <= pct <= 1:
        return None
    return {"rank": int(pct * 100 + .5), "mph": round(speed, 2)}
def main():
    roster = json.loads(Path("data/nhl.json").read_text())["players"]["data"]
    ids = sorted({p["id"] for p in roster if p.get("pos") != "G" and p.get("gp", 0) > 0})
    results = {}
    for pid in ids:
        try:
            url = f"{BASE}{pid}/{SEASON}/2"
            req = urllib.request.Request(url, headers={"User-Agent": "BoltWatch hockey analytics", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=8) as response:
                item = parse(json.load(response), pid)
            if item is not None:
                results[str(pid)] = item
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            print(pid, str(exc))
        time.sleep(.25)
    if len(results) < max(1, len(ids) // 2):
        raise RuntimeError(f"Insufficient EDGE coverage: {len(results)}/{len(ids)}; preserving previous snapshot")
    doc = {"schema": 1, "season": SEASON, "source": "NHL EDGE", "fetched": datetime.now(timezone.utc).isoformat(), "players": results}
    tmp = PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc, separators=(",", ":"), allow_nan=False) + "\n")
    tmp.replace(PATH)
    print(f"Published EDGE skating speed for {len(results)}/{len(ids)} skaters")

if __name__ == "__main__":
    assert parse({"player":{"id":123}, "skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":0.0}}}, 123) == {"rank":0,"mph":22.5}
    assert parse({"player":{"id":123}, "skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":90}}}, 123) is None
    main()
