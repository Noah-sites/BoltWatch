"""Collect official NHL data, preserving the last good payload for each feed."""
import json
import pathlib
import sys
import math
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

ROOT = pathlib.Path(__file__).resolve().parents[1]
DEST = ROOT / "data" / "nhl.json"
SEASON = 20262027
BASE = "https://api-web.nhle.com/v1/"
ENDPOINTS = {
    "players": f"club-stats/TBL/{SEASON}/2",
    "standings": "standings/now",
    "schedule": f"club-schedule-season/TBL/{SEASON}",
}

def name(v):
    return v.get("default", "") if isinstance(v, dict) else (v if isinstance(v, str) else "")

def number(x, lo=0, hi=10000):
    return type(x) in (int, float) and math.isfinite(x) and lo <= x <= hi

def integer(x, lo=0, hi=10000):
    return type(x) is int and lo <= x <= hi

def require(ok, message):
    if not ok:
        raise ValueError(message)

def request(path):
    for attempt in range(3):
        try:
            req = Request(BASE + path, headers={"User-Agent": "BoltWatch fan dashboard data collector/1.0", "Accept": "application/json"})
            with urlopen(req, timeout=20) as response:
                return json.load(response)
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

def players(j):
    skaters = j.get("skaters")
    goalies = j.get("goalies")
    require(isinstance(skaters, list) and len(skaters) >= 12 and isinstance(goalies, list) and len(goalies) >= 1, "incomplete roster")
    out = []
    ids = set()
    for group, goalie in ((skaters, False), (goalies, True)):
        for p in group:
            ident = p.get("playerId")
            n = (name(p.get("firstName")) + " " + name(p.get("lastName"))).strip()
            gp = p.get("gamesPlayed")
            pos = "G" if goalie else {"L":"LW","R":"RW"}.get(p.get("positionCode"), p.get("positionCode"))
            require(integer(ident, 1, 99999999) and ident not in ids and n and integer(gp, 0, 84) and pos in ("C", "LW", "RW", "D", "G", "F"), "invalid player")
            ids.add(ident)
            x = dict(id=ident, name=n, pos=pos, gp=gp)
            if goalie:
                w, gaa, sv = p.get("wins"), p.get("goalsAgainstAverage"), p.get("savePercentage")
                require(integer(w, 0, gp) and (gaa is None or number(gaa,0,60)) and (sv is None or number(sv,0,1)), "invalid goalie totals")
                x.update(w=w, gaa=gaa, sv=sv)
            else:
                g, a = p.get("goals"), p.get("assists")
                require(integer(g) and integer(a), "invalid skater totals")
                x.update(g=g, a=a)
                pm = p.get("plusMinus")
                if integer(pm, -1000, 1000):
                    x["pm"] = pm
            out.append(x)
    return sorted(out, key=lambda p:p["id"])

def standings(j):
    require(isinstance(j.get("standings"), list) and len(j["standings"]) >= 30, "incomplete NHL standings")
    matches = [s for s in j["standings"] if name(s.get("teamAbbrev")) == "TBL"]
    require(len(matches) == 1, "TBL missing from standings")
    s = matches[0]
    if s.get("seasonId") is not None:
        require(str(s["seasonId"]) == str(SEASON), "wrong standings season")
    keys = {"rank":"divisionSequence","gp":"gamesPlayed","w":"wins","l":"losses","otl":"otLosses","pts":"points","gf":"goalFor","ga":"goalAgainst"}
    x = {k:s.get(v) for k,v in keys.items()}
    require(all(integer(v) for v in x.values()) and 1 <= x["rank"] <= 8 and x["gp"] <= 84, "invalid standings")
    require(x["gp"] == x["w"] + x["l"] + x["otl"] and x["pts"] == 2*x["w"]+x["otl"], "standings totals inconsistent")
    x["division"] = s.get("divisionName") or "Atlantic"
    return x

def schedule(j):
    require(isinstance(j.get("games"),list), "schedule missing")
    out = []
    ids = set()
    for g in j["games"]:
        if g.get("gameType") != 2:
            continue
        ident = g.get("id")
        require(integer(ident,1,9999999999) and ident not in ids and str(ident).startswith(str(SEASON)[:4]), "bad game ID")
        ids.add(ident)
        h, a = g.get("homeTeam",{}), g.get("awayTeam",{})
        home = h.get("abbrev") == "TBL"
        require(home or a.get("abbrev") == "TBL", "not a Tampa Bay game")
        opp = a if home else h
        opponent = " ".join(v for v in (name(opp.get("placeName")), name(opp.get("commonName"))) if v) or opp.get("abbrev")
        date, start = g.get("gameDate"), g.get("startTimeUTC")
        require(isinstance(date,str) and isinstance(start,str) and opponent, "missing fixture")
        datetime.fromisoformat(start.replace("Z","+00:00"))
        state = g.get("gameState","")
        hs, aws = h.get("score"), a.get("score")
        require((hs is None or integer(hs,0,100)) and (aws is None or integer(aws,0,100)), "bad score")
        require(state in ("FUT","PRE","LIVE","CRIT","OFF","FINAL","PPD","CNCL"), "unknown game state")
        if state in ("OFF","FINAL","LIVE","CRIT"):
            require(hs is not None and aws is not None, "missing score")
        if state in ("OFF","FINAL"):
            require(hs != aws, "tied final")
        result_type = g.get("gameOutcome", {}).get("lastPeriodType")
        out.append(dict(id=ident,date=date,start=start,home=home,opponent=opponent,state=state,score=hs if home else aws,against=aws if home else hs, result_type=result_type if result_type in ("REG","OT","SO") else None))
    require(len(out) == 84, "incomplete regular season schedule")
    return sorted(out, key=lambda g:(g["date"],g["start"],g["id"]))

NORMALIZERS = {"players": players, "standings": standings, "schedule": schedule}

def guard(key, old, new):
    if not old:
        return
    if key == "standings":
        require(new["gp"] >= old["gp"], "standings games played regressed")
    elif key == "players":
        require({p["id"] for p in old if p["gp"]} <= {p["id"] for p in new}, "previous TBL appearances missing")
        before = {p["id"]:p for p in old}
        for p in new:
            require(p["id"] not in before or p["gp"] >= before[p["id"]]["gp"], "player games played regressed")
    elif key == "schedule":
        previous = {g["id"]:g for g in old}
        current = {g["id"]:g for g in new}
        require(previous.keys() <= current.keys(), "schedule lost fixtures")
        for ident, g in previous.items():
            if g["state"] in ("LIVE","CRIT"):
                require(current[ident]["state"] not in ("FUT","PRE"), "live game regressed")
            if g["state"] in ("FINAL","OFF"):
                require(ident in current and current[ident]["state"] in ("FINAL","OFF"), "completed game disappeared or regressed")

def main():
    if DEST.exists():
        db = json.loads(DEST.read_text())
        require(db.get("schema") == 1 and db.get("season") == SEASON, "existing database schema/season mismatch")
    else:
        db = {"schema":1,"season":SEASON}
    changed = False
    errors = 0
    for key, endpoint in ENDPOINTS.items():
        try:
            data = NORMALIZERS[key](request(endpoint))
            prior = db.get(key,{}).get("data")
            guard(key, prior, data)
            now = datetime.now(timezone.utc).isoformat(timespec="seconds")
            if prior != data:
                db[key] = {"updated":now,"data":data}
                print(key, "updated")
            else:
                print(key, "unchanged")
            db[key].update(checked=now, attempted=now, check_status="ok")
            changed = True
        except Exception as exc:
            errors += 1
            if key in db:
                db[key].update(attempted=datetime.now(timezone.utc).isoformat(timespec="seconds"), check_status="error")
                changed = True
            print(f"::warning::{key} retained previous data: {exc}")
    if changed:
        DEST.parent.mkdir(parents=True, exist_ok=True)
        tmp = DEST.with_suffix(".tmp")
        tmp.write_text(json.dumps(db, ensure_ascii=False, indent=2, sort_keys=True)+"\n")
        tmp.replace(DEST)
    if errors:
        print(f"{errors} feed(s) failed; successful updates, if any, retained")
    return 1 if errors == len(ENDPOINTS) else 0

if __name__ == "__main__":
    sys.exit(main())
