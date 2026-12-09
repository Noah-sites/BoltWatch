"""Build a compact, lazily loaded franchise history from official NHL records.
Completed seasons only. A failed historical request never overwrites a good season.
"""
import json, math
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode

ROOT=Path("data")
BASE="https://api-web.nhle.com/v1/"
YEARS=[y for y in range(1992,2026) if y!=2004]
def get(url):
    req=Request(url,headers={"User-Agent":"BoltWatch fan dashboard history","Accept":"application/json"})
    with urlopen(req,timeout=25) as response:return json.load(response)
def integer(x):return type(x) is int and x>=0
def number(x):return type(x) in (int,float) and math.isfinite(x)
def name(v):return v.get("default","") if isinstance(v,dict) else str(v or "")
def atomic(path,doc):
    tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n");tmp.replace(path)
def require(ok,message):
    if not ok:raise ValueError(message)
def normalize_roster(raw,gp):
    players=[];seen=set()
    for group in ("skaters","goalies"):
        for p in raw.get(group,[]):
            ident=p.get("playerId");n=(name(p.get("firstName"))+" "+name(p.get("lastName"))).strip();pg=p.get("gamesPlayed")
            require(integer(ident) and ident not in seen and n and integer(pg) and pg<=gp,"Invalid historical player")
            seen.add(ident)
            if not pg:continue
            if group=="goalies":
                wins=p.get("wins");require(integer(wins) and wins<=pg,"Invalid goalie wins")
                row={"id":ident,"name":n,"pos":"G","gp":pg,"w":wins}
                for field,key,high in (("savePercentage","sv",1),("goalsAgainstAverage","gaa",60)):
                    val=p.get(field)
                    if number(val) and 0<=val<=high:row[key]=val
            else:
                g,a=p.get("goals"),p.get("assists");require(integer(g) and integer(a),"Invalid scoring totals")
                row={"id":ident,"name":n,"pos":p.get("positionCode") or "F","gp":pg,"g":g,"a":a}
            players.append(row)
    require(len(players)>=15 and any(p["pos"]=="G" for p in players),"Incomplete season roster")
    return players

def reconciled(players,reg,w):
    # NHL scoreboard counts a synthetic goal for a shootout winner.
    goals=sum(g[5]-int(g[7]=="SO" and g[5]>g[6]) for g in reg)
    require(sum(p.get("g",0) for p in players)==goals,"Player goals do not reconcile with completed games")
    require(sum(p.get("w",0) for p in players if p["pos"]=="G")==w,"Goalie wins do not reconcile")
    require(len({p["id"] for p in players})==len(players),"Duplicate historical player")

def box_roster(reg,w):
    """Use only Tampa's own side of each official final regular-season box score."""
    def game_rows(g):
        raw=get(BASE+"gamecenter/"+str(g[0])+"/boxscore")
        side="homeTeam" if g[3] else "awayTeam"
        other="awayTeam" if g[3] else "homeTeam"
        require(raw.get("id")==g[0] and raw.get(side,{}).get("abbrev")=="TBL"
                and raw[side].get("score")==g[5] and raw.get(other,{}).get("score")==g[6],
                "Box score does not match official schedule")
        groups=raw.get("playerByGameStats",{}).get(side,{})
        rows=[];seen=set()
        for group in ("forwards","defense","goalies"):
            require(isinstance(groups.get(group),list),"Incomplete box score")
            for p in groups[group]:
                ident=p.get("playerId");n=name(p.get("name")).strip()
                require(integer(ident) and ident not in seen,"Invalid box-score player ID")
                seen.add(ident)
                if group=="goalies":
                    toi=p.get("toi")
                    require(isinstance(toi,str) and ":" in toi,"Missing goalie ice time")
                    minutes,seconds=map(int,toi.split(":"))
                    require(minutes>=0 and 0<=seconds<60,"Invalid goalie ice time")
                    duration=minutes*60+seconds
                    if duration==0:continue
                    row={"id":ident,"name":n,"pos":"G","gp":1,"w":int(p.get("decision")=="W"),"seconds":duration}
                    sa,ga=p.get("shotsAgainst"),p.get("goalsAgainst")
                    if integer(sa) and integer(ga) and ga<=sa:row.update(sa=sa,ga=ga)
                    # A goalie goal is possible; the NHL boxscore may omit it.
                else:
                    goals,assists=p.get("goals"),p.get("assists")
                    require(integer(goals) and integer(assists),"Missing box-score scoring totals")
                    row={"id":ident,"name":n,"pos":p.get("position") or ("D" if group=="defense" else "F"),"gp":1,"g":goals,"a":assists}
                rows.append(row)
        require(len(rows)>=15 and any(p["pos"]=="G" for p in rows),"Incomplete participating roster")
        expected=g[5]-int(g[7]=="SO" and g[5]>g[6])
        require(sum(p.get("g",0) for p in rows)==expected,"Box-score goals do not reconcile")
        require(sum(p.get("w",0) for p in rows)==int(g[5]>g[6]),"Box-score goalie decision does not reconcile")
        return rows
    totals={}
    # Four parallel season jobs, each fetching games serially, keeps request concurrency bounded.
    for g in reg:
        for p in game_rows(g):
            t=totals.setdefault(p["id"],{"id":p["id"],"pos":p["pos"],"gp":0,"g":0,"a":0,"w":0,"seconds":0,"sa":0,"ga":0,"goalieSamples":0})
            require((t["pos"]=="G")==(p["pos"]=="G"),"Inconsistent position")
            for k in ("gp","g","a","w","seconds","sa","ga"):t[k]+=p.get(k,0)
            if "sa" in p:t["goalieSamples"]+=1
    players=[]
    for ident,t in totals.items():
        # NHL box scores often use abbreviated names; use official player identity instead.
        raw=get(BASE+"player/"+str(ident)+"/landing")
        n=(name(raw.get("firstName"))+" "+name(raw.get("lastName"))).strip()
        require(raw.get("playerId")==ident and n,"Historical player identity mismatch")
        row={k:t[k] for k in ("id","pos","gp")};row["name"]=n
        if t["pos"]=="G":
            row["w"]=t["w"]
            if t["goalieSamples"]==t["gp"]:
                if t["sa"]:row["sv"]=(t["sa"]-t["ga"])/t["sa"]
                if t["seconds"]:row["gaa"]=3600*t["ga"]/t["seconds"]
        else:row.update(g=t["g"],a=t["a"])
        players.append(row)
    reconciled(players,reg,w)
    return players

def landing_roster(code,gp,reg,w,raw):
    """Recover exact team stints from official player season histories."""
    candidates={}
    for group in ("skaters","goalies"):
        for p in raw.get(group,[]):
            ident=p.get("playerId")
            if integer(ident):candidates[ident]=group
    query=urlencode({"limit":100,"start":0,"isAggregate":"false","isGame":"false","cayenneExp":"teamId=14 and gameTypeId=2 and seasonId="+str(code)})
    for report,group in (("skater","skaters"),("goalie","goalies")):
        doc=get("https://api.nhle.com/stats/rest/en/"+report+"/summary?"+query)
        rows=doc.get("data",[])
        require(isinstance(rows,list) and rows and doc.get("total",len(rows))==len(rows),"Incomplete official candidate list")
        for p in rows:
            if integer(p.get("playerId")):candidates[p["playerId"]]=group
    players=[]
    for ident,group in candidates.items():
        p=get(BASE+"player/"+str(ident)+"/landing")
        n=(name(p.get("firstName"))+" "+name(p.get("lastName"))).strip()
        require(p.get("playerId")==ident and n,"Historical player identity mismatch")
        stints=[r for r in p.get("seasonTotals",[]) if r.get("season")==code and r.get("gameTypeId")==2 and r.get("leagueAbbrev")=="NHL" and name(r.get("teamName"))=="Tampa Bay Lightning"]
        require(len(stints)<=1,"Ambiguous exact Tampa Bay stint")
        if not stints:continue
        s=stints[0];pg=s.get("gamesPlayed")
        require(integer(pg) and pg<=gp,"Invalid team-specific games played")
        if not pg:continue
        row={"id":ident,"name":n,"pos":"G" if group=="goalies" else p.get("position") or "F","gp":pg}
        if group=="goalies":
            wins=s.get("wins")
            require(integer(wins) and wins<=pg,"Missing team-specific goalie wins")
            row["w"]=wins
            for field,key,high in (("savePctg","sv",1),("goalsAgainstAvg","gaa",60)):
                v=s.get(field)
                if number(v) and 0<=v<=high:row[key]=v
        else:
            g,a=s.get("goals"),s.get("assists");require(integer(g) and integer(a),"Missing team-specific scoring")
            row.update(g=g,a=a)
        players.append(row)
    require(len(players)>=15 and any(p["pos"]=="G" for p in players),"Incomplete team-specific roster")
    reconciled(players,reg,w)
    return players

def season(y,official):
    code=int(str(y)+str(y+1));summary=official.get(code)
    require(summary is not None,"No official team season summary")
    gp=summary.get("gamesPlayed");w=summary.get("wins");l=summary.get("losses");ties=summary.get("ties");otl=summary.get("otLosses")
    ties=ties if integer(ties) else (0 if y>=2005 else None)
    otl=otl if integer(otl) else (0 if y<1999 else None)
    points=summary.get("points");gf=summary.get("goalsFor");ga=summary.get("goalsAgainst")
    require(all(integer(x) for x in (gp,w,l,ties,otl,points,gf,ga)) and gp==w+l+ties+otl and points==2*w+ties+otl,"Invalid official standings")
    raw=get(BASE+"club-schedule-season/TBL/"+str(code)).get("games",[])
    games=[];seen=set()
    for g in raw:
        typ=g.get("gameType")
        if typ not in (2,3):continue
        h,a=g.get("homeTeam",{}),g.get("awayTeam",{});home=h.get("abbrev")=="TBL"
        require(home or a.get("abbrev")=="TBL","Unexpected club")
        if g.get("gameState") not in ("FINAL","OFF"):continue
        ident=g.get("id");s,o=(h,a) if home else (a,h)
        require(integer(ident) and ident not in seen and integer(s.get("score")) and integer(o.get("score")) and g.get("gameDate") and o.get("abbrev"),"Invalid historical result")
        seen.add(ident);games.append([ident,g["gameDate"],typ,home,o["abbrev"],s["score"],o["score"],g.get("gameOutcome",{}).get("lastPeriodType")])
    reg=[g for g in games if g[2]==2];post=[g for g in games if g[2]==3]
    require(len(reg)==gp and sum(g[5]>g[6] for g in reg)==w and sum(g[5]==g[6] for g in reg)==ties,"Schedule does not reconcile with official team summary")
    club=get(BASE+"club-stats/TBL/"+str(code)+"/2")
    source="NHL official club stats, team summary and schedule"
    try:
        players=normalize_roster(club,gp)
        reconciled(players,reg,w)
    except Exception as exc:
        print("Season",y,"club stats rejected:",exc,"; using exact player team stints",flush=True)
        try:
            players=landing_roster(code,gp,reg,w,club)
            source="NHL official player team stints, team summary and schedule"
        except Exception as exc:
            print("Season",y,"team stints rejected:",exc,"; reconstructing game box scores",flush=True)
            players=box_roster(reg,w)
            source="NHL official game box scores, player identities, team summary and schedule"
    print("Season",y,"validated",len(players),"players",source,flush=True)
    meta={"year":y,"gp":gp,"w":w,"l":l,"t":ties,"otl":otl,"pts":points,"gf":gf,"ga":ga,"postGP":len(post),"postW":sum(g[5]>g[6] for g in post)}
    return {"schema":1,"year":y,"source":source,"summary":meta,"players":sorted(players,key=lambda p:p["id"]),"games":sorted(games,key=lambda g:(g[1],g[0]))}
def main():
    query=urlencode({"limit":100,"start":0,"isAggregate":"false","isGame":"false","cayenneExp":"teamId=14 and gameTypeId=2 and seasonId>=19921993 and seasonId<=20252026"})
    official={r["seasonId"]:r for r in get("https://api.nhle.com/stats/rest/en/team/summary?"+query).get("data",[]) if r.get("teamId")==14 and integer(r.get("seasonId"))}
    require(len(official)>=len(YEARS)-2,"Incomplete official franchise season summaries")
    def collect(y):
        path=ROOT/("history-"+str(y)+".json")
        if path.exists():
            old=json.loads(path.read_text())
            if old.get("schema")==1 and old.get("year")==y:return old
        try:
            doc=season(y,official);atomic(path,doc);return doc
        except Exception as exc:
            print("Season",y,"unavailable:",exc,flush=True);return None
    with ThreadPoolExecutor(max_workers=4) as pool:docs=[x for x in pool.map(collect,YEARS) if x]
    require(docs,"No verified historical seasons")
    totals={}
    for doc in docs:
        for p in doc["players"]:
            t=totals.setdefault(p["id"],{"id":p["id"],"name":p["name"],"pos":p["pos"],"gp":0,"g":0,"a":0,"w":0,"seasons":0})
            for k in ("gp","g","a","w"):t[k]+=p.get(k,0)
            t["name"]=p["name"];t["seasons"]+=1
    skaters=[p for p in totals.values() if p["pos"]!="G"];goalies=[p for p in totals.values() if p["pos"]=="G"]
    rank=lambda rows,k:sorted(rows,key=lambda p:(-k(p),p["name"]))[:10]
    leaders={"points":rank(skaters,lambda p:p["g"]+p["a"]),"goals":rank(skaters,lambda p:p["g"]),"assists":rank(skaters,lambda p:p["a"]),"games":rank(skaters,lambda p:p["gp"]),"wins":rank(goalies,lambda p:p["w"])}
    index={"schema":1,"updated":datetime.now(timezone.utc).isoformat(),"expected":len(YEARS),"seasons":[d["summary"] for d in docs],"leaders":leaders,"alumni":sorted(totals.values(),key=lambda p:p["name"])}
    atomic(ROOT/"franchise-history.json",index)
    print("Verified",len(docs),"of",len(YEARS),"completed playing seasons;",len(totals),"historical players",flush=True)
if __name__=="__main__":main()
