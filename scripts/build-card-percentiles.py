"""Build independent current-season percentile cards from public MoneyPuck CSV.
Raw on-ice rates are not isolated WAR. No raw source file is republished.
"""
import csv
import io
import json
import math
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

URL = "https://moneypuck.com/moneypuck/playerData/seasonSummary/2026/regular/skaters.csv"
COLS = ("playerId", "position", "team", "situation", "season", "games_played", "icetime",
        "OnIce_F_xGoals", "OnIce_A_xGoals", "I_F_goals", "I_F_xGoals",
        "I_F_primaryAssists", "penaltiesDrawn", "penalties")

MICRO_COLS = ("I_F_shotsOnGoal", "I_F_hits", "I_F_highDangerShots", "I_F_highDangerxGoals", "I_F_rebounds", "I_F_secondaryAssists", "I_F_takeaways", "I_F_giveaways")

def num(row, key):
    try:
        v = float(row[key])
        return v if math.isfinite(v) else None
    except (KeyError, ValueError, TypeError):
        return None

def aggregate(rows):
    if not rows:
        return None
    totals = [r for r in rows if r["team"].upper() in ("TOT", "ALL", "TOTAL", "2TM", "3TM", "4TM")]
    if len(totals) == 1:
        rows = totals
    elif totals or len({r["team"] for r in rows}) != len(rows):
        return None
    return {key: sum(vals) if all(v is not None for v in vals) else None
            for key in COLS[5:] + MICRO_COLS for vals in [[num(r, key) for r in rows]]}

def rate(r, key):
    if not r or not r["icetime"] or r["icetime"] <= 0 or r[key] is None:
        return None
    return 3600 * r[key] / r["icetime"]

def differential(r, a, b):
    x, y = rate(r, a), rate(r, b)
    return x-y if x is not None and y is not None else None

def percentile(values, v, lower=False):
    if len(values) < 5:
        return None
    worse = sum(x > v if lower else x < v for x in values)
    tied = sum(x == v for x in values)
    return int(100 * (worse + (tied-1)/2) / (len(values)-1) + .5)

def build(raw):
    reader = csv.DictReader(io.StringIO(raw))
    if not set(COLS).issubset(reader.fieldnames or []):
        raise ValueError("MoneyPuck schema changed")
    groups = defaultdict(list)
    for row in reader:
        if row["season"] != "2026" or not row["playerId"].isdigit():
            continue
        groups[row["playerId"]].append(row)
    metrics = {}
    for pid, rows in groups.items():
        situations = defaultdict(list)
        for row in rows:
            situations[row["situation"]].append(row)
        ev, all_, pp, pk = (aggregate(situations[s]) for s in ("5on5", "all", "5on4", "4on5"))
        positions = {r["position"] for r in situations["5on5"]}
        if not ev or not all_ or len(positions) != 1 or (ev["icetime"] or 0) < 12000:
            continue
        pos = positions.pop()
        if pos not in ("C", "L", "R", "LW", "RW", "F", "D"):
            continue
        gp = all_["games_played"] or 0
        metrics[pid] = ("D" if pos == "D" else "F", {
            "evOff": rate(ev, "OnIce_F_xGoals"),
            "evDef": rate(ev, "OnIce_A_xGoals"),
            "pp": rate(pp, "OnIce_F_xGoals") if pp and gp and (pp["icetime"] or 0) / gp >= 60 else None,
            "pk": rate(pk, "OnIce_A_xGoals") if pk and gp and (pk["icetime"] or 0) / gp >= 60 else None,
            "finishing": differential(all_, "I_F_goals", "I_F_xGoals"),
            "goals": rate(ev, "I_F_goals"),
            "assists": rate(ev, "I_F_primaryAssists"),
            "microXGoals": rate(ev, "I_F_xGoals"),
            "microShots": rate(ev, "I_F_shotsOnGoal"),
            "microHits": rate(ev, "I_F_hits"),
            "microHDShots": rate(ev, "I_F_highDangerShots"),
            "microHDxG": rate(ev, "I_F_highDangerxGoals"),
            "microRebounds": rate(ev, "I_F_rebounds"),
            "microSecondary": rate(ev, "I_F_secondaryAssists"),
            "microTakeaways": rate(ev, "I_F_takeaways"),
            "microGiveaways": rate(ev, "I_F_giveaways"),
            "penalties": differential(all_, "penaltiesDrawn", "penalties"),
        })
    if len(metrics) < 200:
        raise ValueError("Insufficient eligible NHL skaters")
    pools = defaultdict(list)
    for pos, vals in metrics.values():
        for k, v in vals.items():
            if v is not None:
                pools[(pos, k)].append(v)
    result = {}
    for pid, (pos, vals) in metrics.items():
        ranked = {}
        for k, v in vals.items():
            if v is None:
                continue
            pool = pools[(pos, k)]
            rank = percentile(pool, v, k in ("evDef", "pk", "microGiveaways"))
            if rank is not None:
                ranked[k] = {"rank": rank, "v": round(v, 3), "n": len(pool)}
        if ranked:
            result[pid] = ranked
    return result

GOALIE_URL = URL.replace("skaters.csv", "goalies.csv")
GOALIE_COLS = ("icetime", "ongoal", "goals", "xGoals", "highDangerxGoals", "highDangerGoals")

def build_goalies(raw):
    reader = csv.DictReader(io.StringIO(raw))
    if not set(("playerId", "season", "team", "situation") + GOALIE_COLS[:4]).issubset(reader.fieldnames or []):
        raise ValueError("Goalie schema changed")
    groups = defaultdict(list)
    for row in reader:
        if row["season"] == "2026" and row["playerId"].isdigit():
            groups[row["playerId"]].append(row)
    def combine(rows):
        if not rows:
            return None
        totals = [r for r in rows if r["team"].upper() in ("TOT","ALL","TOTAL","2TM","3TM","4TM")]
        if len(totals) == 1:
            rows = totals
        elif totals or len({r["team"] for r in rows}) != len(rows):
            return None
        return {k: sum(v) if all(x is not None and x >= 0 for x in v) else None
                for k in GOALIE_COLS for v in [[num(r,k) for r in rows]]}
    def save(r):
        if r and r["ongoal"] and r["goals"] is not None and r["goals"] <= r["ongoal"]:
            return 100 * (1-r["goals"]/r["ongoal"])
        return None
    values = {}
    for pid, rows in groups.items():
        all_ = combine([r for r in rows if r["situation"] == "all"])
        ev = combine([r for r in rows if r["situation"] == "5on5"])
        if not all_ or (all_["icetime"] or 0) < 18000 or save(all_) is None or all_["xGoals"] is None:
            continue
        t, g, x = all_["icetime"], all_["goals"], all_["xGoals"]
        hx, hg = all_["highDangerxGoals"], all_["highDangerGoals"]
        values[pid] = {"sv": save(all_), "gaa": 3600*g/t, "gsax": x-g,
                       "gsax60": 3600*(x-g)/t, "xga60": 3600*x/t,
                       "hdgsax60": 3600*(hx-hg)/t if hx is not None and hg is not None else None,
                       "evsv": save(ev) if ev and (ev["icetime"] or 0) >= 12000 else None}
    if len(values) < 25:
        raise ValueError("Insufficient qualifying NHL goalies")
    pools = defaultdict(list)
    for vals in values.values():
        for k,v in vals.items():
            if v is not None:
                pools[k].append(v)
    return {pid:{k:{"rank":percentile(pools[k],v,k in ("gaa","xga60")),"v":round(v,3),"n":len(pools[k])}
                 for k,v in vals.items() if v is not None and len(pools[k]) >= 5} for pid,vals in values.items()}

def main():
    req = urllib.request.Request(URL, headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
    with urllib.request.urlopen(req, timeout=45) as response:
        raw = response.read(12_000_000).decode("utf-8-sig")
    players = build(raw)
    doc = {"schema": 1, "season": 20262027, "source": "MoneyPuck", "sourceUrl": URL,
           "fetched": datetime.now(timezone.utc).isoformat(), "players": players}
    try:
        req = urllib.request.Request(GOALIE_URL, headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
        with urllib.request.urlopen(req, timeout=45) as response:
            goalies = build_goalies(response.read(2_000_000).decode("utf-8-sig"))
        doc["goalies"] = goalies
        doc["goalieSourceUrl"] = GOALIE_URL
        print("Published goalie percentiles for", len(goalies), "NHL goalies")
    except (OSError, ValueError, UnicodeError) as exc:
        print("::warning::Goalie data unavailable:", exc)
    path = Path("data/card-percentiles.json")
    path.parent.mkdir(exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc, separators=(",", ":"), allow_nan=False) + "\n")
    tmp.replace(path)
    print("Published percentile data for", len(players), "NHL skaters")

if __name__ == "__main__":
    assert percentile([1, 2, 3, 4, 5], 5) == 100
    assert percentile([1, 2, 3, 4, 5], 1, True) == 100
    assert percentile([1, 2, 3, 4, 5], 3) == 50
    main()
