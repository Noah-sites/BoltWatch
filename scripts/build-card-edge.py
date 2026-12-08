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
    result = {"rank": int(pct * 100 + .5), "mph": round(speed, 2)}
    metrics = {}
    def add(key, value, rank, limit, scale=1):
        if type(value) in (int, float) and type(rank) in (int, float) and math.isfinite(value) and math.isfinite(rank) and 0 <= value <= limit and 0 <= rank <= 1:
            metrics[key] = {"rank": int(rank * 100 + .5), "v": round(value * scale, 3)}
    for key, field, limit in (("maxShotSpeed", "topShotSpeed", 130), ("distanceSkated", "totalDistanceSkated", 3000)):
        block = data.get(field) or {}
        add(key, block.get("imperial"), block.get("percentile"), limit)
    burst = data.get("skatingSpeed", {}).get("burstsOver20") or {}
    burst_count = burst.get("value", burst.get("count"))
    if type(burst_count) is int:
        add("speedBursts", burst_count, burst.get("percentile"), 10000)
    zone = data.get("zoneTimeDetails") or {}
    for key, field in (("offZoneTime","offensiveZone"),("defZoneTime","defensiveZone"),("neutralZoneTime","neutralZone")):
        add(key, zone.get(field+"Pctg"), zone.get(field+"Percentile"), 1, 100)
    if metrics:
        result["metrics"] = metrics
    return result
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
    for key in ("maxShotSpeed", "distanceSkated", "speedBursts", "offZoneTime", "neutralZoneTime", "defZoneTime"):
        count = sum(key in item.get("metrics", {}) for item in results.values())
        print(f"EDGE {key}: {count}/{len(ids)} skaters")
        if not count:
            print(f"::warning::EDGE {key} unavailable in validated provider responses")

if __name__ == "__main__":
    assert parse({"player":{"id":123}, "skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":0.0}}}, 123) == {"rank":0,"mph":22.5}
    assert parse({"player":{"id":123}, "skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":90}}}, 123) is None
    assert parse({"player":{"id":123},"skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":0.0}},"zoneTimeDetails":{"offensiveZonePctg":.4,"offensiveZonePercentile":.9}},123)["metrics"]["offZoneTime"] == {"rank":90,"v":40.0}
    assert parse({"player":{"id":123},"skatingSpeed":{"speedMax":{"imperial":22.5,"percentile":0.0},"burstsOver20":{"value":12,"percentile":.8}}},123)["metrics"]["speedBursts"] == {"rank":80,"v":12}
    main()
