"""Build Tampa Bay unblocked shot visualization data from MoneyPuck's public archive.
Noncommercial visualization only; credit MoneyPuck on each displayed chart.
Do not infer missing coordinates, goalie identities, or shot outcomes.
"""
import csv
import io
import json
import math
import urllib.request
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

URL = "https://moneypuck.com/moneypuck/playerData/shots/shots_2026.zip"
OUT = Path("data/shot-maps.json")
SEASON = 20262027

def number(r, key):
    try:
        v = float(r[key])
        return v if math.isfinite(v) else None
    except (ValueError, TypeError, KeyError):
        return None

def integer(r, key):
    v = number(r, key)
    return int(v) if v is not None and v.is_integer() else None

def reconcile_score(g, gf, ga, shootout_check):
    """Allow only the official shootout winning goal, not arbitrary one-goal gaps."""
    official = (g.get("score"), g.get("against"))
    if (gf, ga) == official:
        return "exact"
    if gf == ga and official in ((gf+1, ga), (gf, ga+1)) and shootout_check(g):
        return "shootout"
    return None

def verified_shootout(g):
    gid = g["id"]
    url = f"https://api-web.nhle.com/v1/gamecenter/{gid}/landing"
    try:
        req = urllib.request.Request(url, headers={"User-Agent":"BoltWatch personal hockey analytics"})
        with urllib.request.urlopen(req, timeout=25) as response:
            j = json.loads(response.read(5_000_000))
        h, a = j.get("homeTeam",{}), j.get("awayTeam",{})
        tbl, opp = (h,a) if g["home"] else (a,h)
        last = j.get("gameOutcome",{}).get("lastPeriodType")
        if not last:
            last = j.get("periodDescriptor",{}).get("periodType")
        confirmed = (j.get("id")==gid and j.get("gameState") in ("OFF","FINAL")
                     and tbl.get("abbrev")=="TBL" and opp.get("abbrev") not in (None,"TBL")
                     and (tbl.get("score"),opp.get("score"))==(g["score"],g["against"])
                     and last=="SO")
        print("NHL shootout verification",gid,"last period",last,"confirmed",confirmed)
        return confirmed
    except (OSError, ValueError, TypeError, KeyError) as exc:
        print("::warning::Unable to confirm shootout",gid,str(exc))
        return False

def main():
    nhl = json.loads(Path("data/nhl.json").read_text())
    games = {g["id"]:g for g in nhl["schedule"]["data"] if g["state"] in ("OFF","FINAL")}
    if not games:
        raise ValueError("No verified completed Tampa Bay games")
    req = urllib.request.Request(URL, headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
    with urllib.request.urlopen(req, timeout=90) as response:
        archive = response.read(75_000_000)
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        entries = [i for i in z.infolist() if i.filename.lower().endswith(".csv") and i.file_size < 150_000_000]
        if len(entries)!=1:
            raise ValueError("Unexpected shot archive structure")
        raw = z.read(entries[0]).decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw))
    fields = set(reader.fieldnames or [])
    print("SOURCE FIELDS", sorted(fields))
    # Source dictionary: xCordAdjusted/yCordAdjusted orient every shot toward +x.
    # Do not use abs(x) or mirror y independently; negative x can represent a long shot.
    required = {"game_id","isPlayoffGame","homeTeamCode","awayTeamCode","teamCode",
                "shooterPlayerId","goalieIdForShot","event","xCordAdjusted","yCordAdjusted",
                "xGoal","period","homeSkatersOnIce","awaySkatersOnIce","shotOnEmptyNet"}
    if not required <= fields:
        raise ValueError("Missing shot source fields: "+str(sorted(required-fields)))
    rows, seen = [], set()
    coverage, dropped, goals_for, goals_against = Counter(), Counter(), Counter(), Counter()
    players, goalies = {}, {}
    for r in reader:
        if integer(r,"isPlayoffGame")!=0:
            continue
        if "TBL" not in (r["homeTeamCode"],r["awayTeamCode"]):
            continue
        gid = integer(r,"game_id")
        if gid is None:
            dropped["game_id"]+=1; continue
        # Source historically uses 5-digit game codes (20001); newer files may use full IDs.
        if gid < 100000:
            gid = 2026000000 + gid
        if gid not in games:
            continue
        team = r["teamCode"]
        if team not in (r["homeTeamCode"],r["awayTeamCode"]):
            dropped["team"]+=1; continue
        event = r["event"]
        if event not in ("SHOT","MISS","GOAL"):
            dropped["event"]+=1; continue
        period = integer(r,"period")
        if period not in (1,2,3,4):
            dropped["period"]+=1; continue
        sid = integer(r,"shooterPlayerId")
        goalie = integer(r,"goalieIdForShot")
        empty = integer(r,"shotOnEmptyNet")
        x,y,xg = (number(r,k) for k in ("xCordAdjusted","yCordAdjusted","xGoal"))
        if sid is None or sid<8000000 or x is None or y is None or not -100<=x<=100 or not -42.5<=y<=42.5:
            dropped["location_or_shooter"]+=1; continue
        # Keep unknown xG explicitly null, rather than zero.
        if xg is not None and not 0<=xg<=1:
            xg=None
        home, away = integer(r,"homeSkatersOnIce"),integer(r,"awaySkatersOnIce")
        attackers,defenders = (home,away) if team==r["homeTeamCode"] else (away,home)
        strength = f"{attackers}v{defenders}" if attackers in range(3,7) and defenders in range(3,7) else None
        if empty==1:
            goalie=None
        elif goalie is None or goalie<8000000:
            goalie=None
        event_id = r.get("shotID") or r.get("id") or ""
        if event_id:
            key=(gid,event_id)
            if key in seen:
                dropped["duplicate"]+=1;continue
            seen.add(key)
        # Use schedule date and verified team IDs; source names are display-only.
        name = (r.get("shooterName") or "").strip()
        gn = (r.get("goalieNameForShot") or "").strip()
        if name:
            players[str(sid)]=name
        if goalie and gn:
            goalies[str(goalie)]=gn
        # Only publish elapsed game seconds consistent with the recorded period.
        elapsed=integer(r,"time")
        start=(period-1)*1200
        if elapsed is None or not start<=elapsed<=start+(300 if period==4 else 1200):
            elapsed=None
        rows.append([gid,team=="TBL",sid,goalie,round(x,2),round(y,2),round(xg,4) if xg is not None else None,event,period,strength,(r.get("shotType") or "").strip(),empty==1,elapsed])
        coverage[gid]+=1
        if event=="GOAL":
            (goals_for if team=="TBL" else goals_against)[gid]+=1
    if len(rows)<max(100,40*len(games)) or len(coverage)<max(1,int(.80*len(games))):
        raise ValueError(f"Insufficient shot coverage: {len(rows)} attempts, {len(coverage)}/{len(games)} games, dropped {dict(dropped)}")
    if sum(r[6] is not None for r in rows)<.95*len(rows):
        raise ValueError("Insufficient valid xG coverage")
    # Reconcile goals (shootout goals are excluded). Do not use mismatched games in published data.
    valid_games={}
    for gid,count in coverage.items():
        g=games[gid]
        gf,ga=goals_for[gid],goals_against[gid]
        result = reconcile_score(g, gf, ga, verified_shootout)
        if result is None:
            dropped["goal_reconciliation_games"]+=1
            print("Excluded score mismatch",gid,(gf,ga),(g.get("score"),g.get("against")))
            continue
        if result=="shootout":
            print("Accepted verified shootout game",gid,"on-ice goals",(gf,ga),"official final",(g["score"],g["against"]))
        valid_games[str(gid)]={"date":g["date"],"opponent":g["opponent"],"home":g["home"],"attempts":count,
                              "scoreReconciliation":result}
    rows=[r for r in rows if str(r[0]) in valid_games]
    if len(valid_games)<max(1,int(.75*len(games))) or not rows:
        raise ValueError("Too few score-reconciled games")
    print("Verified elapsed times",sum(r[12] is not None for r in rows),"of",len(rows))
    roster={str(p["id"]):p["name"] for p in nhl["players"]["data"]}
    players.update(roster);goalies.update({str(p["id"]):p["name"] for p in nhl["players"]["data"] if p["pos"]=="G"})
    doc={"schema":1,"season":SEASON,"source":"MoneyPuck","sourceUrl":"https://moneypuck.com/data.htm",
         "fetched":datetime.now(timezone.utc).isoformat(),"coordinateSystem":"shot-relative xCordAdjusted/yCordAdjusted; attacks right",
         "fields":["game","forTBL","shooter","goalie","x","y","xg","event","period","strength","type","emptyNet","elapsedGameSeconds"],
         "games":valid_games,"completedGames":len(games),"players":players,"goalies":goalies,
         "shots":rows,"dropped":dict(dropped)}
    if OUT.exists():
        old=json.loads(OUT.read_text())
        if old.get("season")==SEASON and not old.get("games",{}).keys()<=valid_games.keys():
            raise ValueError("Shot coverage regressed; preserve published snapshot")
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc,separators=(",",":"),allow_nan=False)+"\n")
    tmp.replace(OUT)
    print("PUBLISHED",len(rows),"attempts across",len(valid_games),"of",len(games),"completed games; dropped",dict(dropped))
    print("Coverage",Counter(r[7] for r in rows),"goalies",len({r[3] for r in rows if r[3]}))
    print("Coordinate ranges",min(r[4] for r in rows),max(r[4] for r in rows),min(r[5] for r in rows),max(r[5] for r in rows))
if __name__=="__main__":
    assert reconcile_score({"score":4,"against":5},4,4,lambda g:True)=="shootout"
    assert reconcile_score({"score":5,"against":4},4,4,lambda g:True)=="shootout"
    assert reconcile_score({"score":4,"against":5},4,4,lambda g:False) is None
    assert reconcile_score({"score":4,"against":5},3,4,lambda g:True) is None
    assert reconcile_score({"score":4,"against":5},4,5,lambda g:False)=="exact"
    main()
