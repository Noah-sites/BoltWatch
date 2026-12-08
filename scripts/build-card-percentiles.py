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

# Current-season performance OVR. Positional league benchmarks, not EA ratings.
OVR_WEIGHTS = {
    "F": {"evOff":13,"evDef":18,"goals":10,"assists":13,"microXGoals":8,
          "finishing":4,"penalties":5,"microSecondary":4,"allPoints":15,"roleTOI":10},
    "D": {"evOff":12,"evDef":33,"goals":4,"assists":8,"allPoints":12,
          "roleTOI":18,"penalties":8,"microGiveaways":5},
    "G": {"gsax60":60,"sv":25,"hdgsax60":10,"evsv":5},
}
OVR_SCALE = ((0,70),(10,75),(25,78),(50,81),(75,85),(90,88),(95,90),(99,93),(100,95))

def ovr_value(pct):
    for (a,b),(c,d) in zip(OVR_SCALE, OVR_SCALE[1:]):
        if pct <= c:
            return int(b+(pct-a)/(c-a)*(d-b)+.5)
    return OVR_SCALE[-1][1]

def overall_ranks(rows, positions, minutes):
    pools = defaultdict(list)
    scores = {}
    for pid,row in rows.items():
        pos = positions[pid]
        weights = OVR_WEIGHTS[pos]
        required = ("gsax60","sv") if pos == "G" else ("evOff","evDef","allPoints","roleTOI")
        if not all(k in row for k in required):
            continue
        coverage = sum(w for k,w in weights.items() if k in row)
        if coverage < 90:
            continue
        # Missing optional ranks are neutral, not zero or silently reweighted.
        score = sum(w*row.get(k,{}).get("rank",50) for k,w in weights.items())/100
        scores[pid] = (pos,score)
        pools[pos].append(score)
    result = {}
    for pid,(pos,score) in scores.items():
        pool = pools[pos]
        if len(pool) < (25 if pos == "G" else 50):
            continue
        pct = percentile(pool,score)
        result[pid] = {"rating":ovr_value(pct),"percentile":pct,"n":len(pool),
                       "position":pos,"minutes":round(minutes[pid],1),
                       "provisional":minutes[pid] < (600 if pos == "G" else 300)}
    return result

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
    minutes = {}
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
        minutes[pid] = ev["icetime"]/60
        point_parts = [all_[k] for k in ("I_F_goals","I_F_primaryAssists","I_F_secondaryAssists")]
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
            "allPoints": sum(point_parts)/gp if gp and all(v is not None for v in point_parts) else None,
            "roleTOI": all_["icetime"]/60/gp if gp and all_["icetime"] else None,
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
    overalls = overall_ranks(result,{pid:pos for pid,(pos,_) in metrics.items()},minutes)
    return result, overalls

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
    minutes = {}
    for pid, rows in groups.items():
        all_ = combine([r for r in rows if r["situation"] == "all"])
        ev = combine([r for r in rows if r["situation"] == "5on5"])
        if not all_ or (all_["icetime"] or 0) < 18000 or save(all_) is None or all_["xGoals"] is None:
            continue
        t, g, x = all_["icetime"], all_["goals"], all_["xGoals"]
        minutes[pid] = t/60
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
    ranked = {pid:{k:{"rank":percentile(pools[k],v,k in ("gaa","xga60")),"v":round(v,3),"n":len(pools[k])}
                 for k,v in vals.items() if v is not None and len(pools[k]) >= 5} for pid,vals in values.items()}
    return ranked, overall_ranks(ranked,{pid:"G" for pid in ranked},minutes)

def record_ovr_history(doc, previous_path):
    """Archive observed model ratings for Tampa Bay NHL players, one snapshot per ET day."""
    from zoneinfo import ZoneInfo
    path = Path("data/ovr-history.json")
    roster = json.loads(Path("data/nhl.json").read_text())
    ids = {str(p["id"]) for p in roster["players"]["data"] if type(p.get("id")) is int}
    if not ids:
        raise ValueError("No verified Tampa Bay NHL IDs for history")
    model = doc["overallModel"]
    history = {"schema":1,"season":doc["season"],"model":model,"days":[]}
    if path.exists():
        history = json.loads(path.read_text())
        if history.get("schema") != 1 or history.get("season") != doc["season"] or history.get("model") != model or not isinstance(history.get("days"),list):
            raise ValueError("Rating history schema/model changed; preserving history")
    days = {d["date"]:d for d in history["days"]}
    snapshots = []
    if not days and previous_path.exists():
        snapshots.append(json.loads(previous_path.read_text()))
    snapshots.append(doc)
    for snapshot in snapshots:
        if snapshot.get("overallModel") != model or snapshot.get("season") != doc["season"]:
            continue
        stamp = datetime.fromisoformat(snapshot["fetched"])
        day = stamp.astimezone(ZoneInfo("America/New_York")).date().isoformat()
        ratings = {pid:r["rating"] for pid,r in snapshot.get("overalls",{}).items()
                   if pid in ids and type(r.get("rating")) is int and 70 <= r["rating"] <= 95}
        if not ratings:
            continue
        item = {"date":day,"fetched":snapshot["fetched"],"ratings":ratings}
        if day not in days or datetime.fromisoformat(days[day]["fetched"]) <= stamp:
            days[day] = item
    history["days"] = [days[k] for k in sorted(days)][-366:]
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(history,separators=(",",":"),allow_nan=False)+"\n")
    tmp.replace(path)
    print("Saved",len(history["days"]),"observed daily OVR snapshots")

def main():
    req = urllib.request.Request(URL, headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
    with urllib.request.urlopen(req, timeout=45) as response:
        raw = response.read(12_000_000).decode("utf-8-sig")
    players, overalls = build(raw)
    doc = {"schema": 1, "season": 20262027, "source": "MoneyPuck", "sourceUrl": URL,
           "fetched": datetime.now(timezone.utc).isoformat(), "players": players,
           "overallModel": "season-performance-v1", "overalls": overalls}
    try:
        req = urllib.request.Request(GOALIE_URL, headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
        with urllib.request.urlopen(req, timeout=45) as response:
            goalies, goalie_overalls = build_goalies(response.read(2_000_000).decode("utf-8-sig"))
        doc["overalls"].update(goalie_overalls)
        doc["goalies"] = goalies
        doc["goalieSourceUrl"] = GOALIE_URL
        print("Published goalie percentiles for", len(goalies), "NHL goalies")
    except (OSError, ValueError, UnicodeError) as exc:
        print("::warning::Goalie data unavailable:", exc)
    path = Path("data/card-percentiles.json")
    path.parent.mkdir(exist_ok=True)
    record_ovr_history(doc, path)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc, separators=(",", ":"), allow_nan=False) + "\n")
    tmp.replace(path)
    print("Published percentile data for", len(players), "NHL skaters")

if __name__ == "__main__":
    assert percentile([1, 2, 3, 4, 5], 5) == 100
    assert percentile([1, 2, 3, 4, 5], 1, True) == 100
    assert percentile([1, 2, 3, 4, 5], 3) == 50
    assert all(sum(w.values())==100 for w in OVR_WEIGHTS.values())
    assert ovr_value(0)==70 and ovr_value(50)==81 and ovr_value(100)==95
    main()
