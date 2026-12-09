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

def stats_roster(code,gp,team_goals,team_wins):
    # Use the official team-filtered regular-season report when club stats are incomplete.
    query=urlencode({"limit":100,"start":0,"isAggregate":"false","isGame":"false","cayenneExp":"teamId=14 and gameTypeId=2 and seasonId="+str(code)})
    players=[];seen=set()
    for report,pos in (("skater","F"),("goalie","G")):
        doc=get("https://api.nhle.com/stats/rest/en/"+report+"/summary?"+query)
        rows=doc.get("data",[])
        require(isinstance(rows,list) and rows and doc.get("total",len(rows))==len(rows),"Incomplete "+report+" report")
        for p in rows:
            ident=p.get("playerId");pg=p.get("gamesPlayed")
            n=p.get("skaterFullName" if report=="skater" else "goalieFullName")
            require(p.get("seasonId")==code and str(p.get("teamAbbrevs","")).strip()=="TBL","Ambiguous team-filtered player stint")
            require(integer(ident) and ident not in seen and isinstance(n,str) and n.strip() and integer(pg) and pg<=gp,"Invalid stats-report player")
            seen.add(ident)
            if not pg:continue
            row={"id":ident,"name":n.strip(),"pos":p.get("positionCode") or pos,"gp":pg}
            if report=="goalie":
                row["pos"]="G";wins=p.get("wins")
                require(integer(wins) and wins<=pg,"Missing official goalie wins")
                row["w"]=wins
                for keys,key,high in ((("savePct","savePercentage"),"sv",1),(("goalsAgainstAverage","goalsAgainstAvg"),"gaa",60)):
                    v=next((p[k] for k in keys if number(p.get(k))),None)
                    if number(v) and 0<=v<=high:row[key]=v
            else:
                g,a=p.get("goals"),p.get("assists");require(integer(g) and integer(a),"Missing official skater totals")
                row.update(g=g,a=a)
            players.append(row)
    require(len(players)>=15 and any(p["pos"]=="G" for p in players),"Incomplete official roster")
    require(sum(p.get("g",0) for p in players)<=team_goals and sum(p.get("w",0) for p in players)==team_wins,"Official roster totals do not reconcile")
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
    try:
        players=normalize_roster(get(BASE+"club-stats/TBL/"+str(code)+"/2"),gp)
        require(sum(p.get("g",0) for p in players)<=gf and sum(p.get("w",0) for p in players if p["pos"]=="G")==w,"Roster totals do not reconcile")
    except Exception as exc:
        print("Season",y,"club stats rejected:",exc,"; using official stats report",flush=True)
        players=stats_roster(code,gp,gf,w)
    meta={"year":y,"gp":gp,"w":w,"l":l,"t":ties,"otl":otl,"pts":points,"gf":gf,"ga":ga,"postGP":len(post),"postW":sum(g[5]>g[6] for g in post)}
    return {"schema":1,"year":y,"source":"NHL official club stats, team summary and schedule","summary":meta,"players":sorted(players,key=lambda p:p["id"]),"games":sorted(games,key=lambda g:(g[1],g[0]))}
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
