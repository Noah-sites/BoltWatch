"""BoltWatch forecasts v1: date-safe training, untouched chronological test season,
official NHL results, MoneyPuck team game data, explicit simulation assumptions.
No sportsbook inputs. Never backfill an unrecorded live prediction.
"""
import csv, io, json, math, random, urllib.request, time
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, date
from pathlib import Path
BASE="https://api-web.nhle.com/v1/"
MP="https://moneypuck.com/moneypuck/playerData/careers/gameByGame/all_teams.csv"
SEASON=2026
MODEL="bw-logistic-v1"
OUT=Path("data/predictions.json")
CACHE=Path("data/prediction-training.json")
TRAIN=(2023,2024)
TEST=2025
TEAMS="ANA BOS BUF CAR CBJ CGY CHI COL DAL DET EDM FLA LAK MIN MTL NJD NSH NYI NYR OTT PHI PIT SEA SJS STL TBL TOR UTA VAN VGK WPG WSH".split()
# Arizona played in 2023-24; Utah from 2024-25.
def get(url):
    for attempt in range(2):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"BoltWatch personal hockey analytics","Accept":"application/json"})
            with urllib.request.urlopen(req,timeout=30) as r:return json.load(r)
        except (OSError,ValueError):
            if attempt:raise
            time.sleep(1)
def official_season(y):
    codes=[("ARI" if t=="UTA" and y==2023 else t) for t in TEAMS]
    season=str(y)+str(y+1)
    def club(t):
        return get(BASE+"club-schedule-season/"+t+"/"+season).get("games",[])
    games={}
    with ThreadPoolExecutor(max_workers=5) as pool:
        for rows in pool.map(club,codes):
            for g in rows:
                if g.get("gameType")!=2:continue
                h,a=g["homeTeam"],g["awayTeam"]
                ident=g["id"]
                end=g.get("gameOutcome",{}).get("lastPeriodType")
                state=g.get("gameState")
                final=state in ("OFF","FINAL") and isinstance(h.get("score"),int) and isinstance(a.get("score"),int) and h["score"]!=a["score"]
                item={"id":ident,"date":g["gameDate"],"start":g["startTimeUTC"],"home":h["abbrev"],"away":a["abbrev"],"state":state,"end":end,"h":h.get("score"),"a":a.get("score"),"final":final}
                if ident in games and games[ident]!=item:
                    # A game may become final while fetching the two clubs. Prefer final.
                    old=games[ident]
                    if old["final"] and not final:continue
                    if old["final"] and final and (old["h"],old["a"])!=(item["h"],item["a"]):raise ValueError("Conflicting official results")
                games[ident]=item
    rows=sorted(games.values(),key=lambda g:(g["date"],g["id"]))
    if len(rows)<1200 or len({g["home"] for g in rows}|{g["away"] for g in rows})!=32:raise ValueError("Incomplete NHL schedule "+str(y))
    if y<SEASON and (len(rows)!=1312 or any(not g["final"] or g["end"] not in ("REG","OT","SO") for g in rows)):raise ValueError("Historical results incomplete "+str(y))
    print("NHL schedule",y,len(rows),sum(g["final"] for g in rows))
    return rows
def mp_data():
    req=urllib.request.Request(MP,headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
    data={}
    with urllib.request.urlopen(req,timeout=120) as response:
        reader=csv.DictReader(io.TextIOWrapper(response,encoding="utf-8-sig"))
        needed={"season","gameId","team","opposingTeam","home_or_away","situation","xGoalsFor","xGoalsAgainst"}
        if not needed<=set(reader.fieldnames or []):raise ValueError("MoneyPuck schema: "+str(needed-set(reader.fieldnames or [])))
        for r in reader:
            if r["season"] not in {"2023","2024","2025","2026"} or r["situation"]!="all" or r["home_or_away"]!="HOME":continue
            try:
                gid=int(r["gameId"]);y=int(r["season"])
                if gid<100000:gid=y*1000000+gid
                if str(gid)[4:6]!="02":continue
                x,xa=float(r["xGoalsFor"]),float(r["xGoalsAgainst"])
                if not 0<=x<=20 or not 0<=xa<=20:continue
                data[gid]=(r["team"],r["opposingTeam"],x,xa)
            except (ValueError,TypeError):continue
    print("MoneyPuck regular games with xG",len(data))
    if len(data)<3000:raise ValueError("Insufficient historical xG data")
    return data
def avg(rows,k,prior=0,weight=6):
    vals=[r[k] for r in rows if r[k] is not None]
    return (sum(vals)+prior*weight)/(len(vals)+weight)
def features(hist,g):
    h,a=hist[g["home"]],hist[g["away"]]
    def profile(rows):
        s=rows[-30:]; recent=rows[-8:]
        rest=3 if not rows else min(5,max(0,(date.fromisoformat(g["date"])-date.fromisoformat(rows[-1]["date"])).days-1))
        return [avg(s,"gd"),avg(s,"xd"),avg(s,"save"),avg(recent,"gd",weight=4),avg(s,"win",.5),float(rest==0)]
    hp,ap=profile(h),profile(a)
    return [1.0]+[x-y for x,y in zip(hp,ap)]
def add(hist,g,mp):
    h,a=g["h"],g["a"]
    # Remove official shootout winner's synthetic goal from goal differential.
    if g["end"]=="SO":
        h-=int(h>a);a-=int(a>h) if g["h"]<g["a"] else 0
    x=mp.get(g["id"])
    if x and x[:2]!=(g["home"],g["away"]):x=None
    for team,gf,ga,xf,xa,win in [(g["home"],h,a,x[2] if x else None,x[3] if x else None,g["h"]>g["a"]),(g["away"],a,h,x[3] if x else None,x[2] if x else None,g["a"]>g["h"])]:
        hist[team].append({"date":g["date"],"gd":gf-ga,"xd":xf-xa if xf is not None else None,"save":xa-ga if xa is not None else None,"win":int(win)})
def examples(games,mp):
    hist=defaultdict(list);rows=[]
    by=defaultdict(list)
    for g in games:
        if g["final"]:by[g["date"]].append(g)
    for d,group in sorted(by.items()):
        for g in group:
            if len(hist[g["home"]])>=5 and len(hist[g["away"]])>=5:rows.append((features(hist,g),int(g["h"]>g["a"]),g["end"] in ("OT","SO")))
        for g in group:add(hist,g,mp)
    return rows,hist
def sigmoid(x):
    return 1/(1+math.exp(-max(-30,min(30,x))))
def predict(w,x):
    return max(.03,min(.97,sigmoid(sum(a*b for a,b in zip(w,x)))))
def fit(rows):
    # Small L2-regularized full batch logistic regression; fixed tuning before held-out season.
    w=[0.0]*7
    for _ in range(450):
        grad=[0.0]*7
        for x,y,_ot in rows:
            err=predict(w,x)-y
            for i in range(7):grad[i]+=err*x[i]
        for i in range(7):w[i]-=.12*(grad[i]/len(rows)+(.012*w[i] if i else 0))
    return w
def metrics(pairs):
    if not pairs:return {"n":0,"accuracy":None,"brier":None,"logLoss":None,"calibration":[]}
    n=len(pairs);bins=defaultdict(list)
    for p,y in pairs:bins[min(9,int(p*10))].append((p,y))
    return {"n":n,"accuracy":sum((p>=.5)==bool(y) for p,y in pairs)/n,"brier":sum((p-y)**2 for p,y in pairs)/n,"logLoss":-sum(y*math.log(max(1e-6,p))+(1-y)*math.log(max(1e-6,1-p)) for p,y in pairs)/n,"calibration":[{"range":str(i*10)+"–"+str((i+1)*10)+"%","n":len(v),"forecast":sum(p for p,y in v)/len(v),"actual":sum(y for p,y in v)/len(v)} for i,v in sorted(bins.items())]}
def atomic(path,obj):
    tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(obj,separators=(",",":"),allow_nan=False)+"\n");tmp.replace(path)
def train(mp):
    if CACHE.exists():
        c=json.loads(CACHE.read_text())
        if c.get("model")==MODEL and c.get("trainSeasons")==list(TRAIN) and c.get("testSeason")==TEST:return c
    tr=[]
    for y in TRAIN:
        games=official_season(y)
        if sum(g["id"] in mp for g in games)<.95*len(games):raise ValueError("Incomplete training xG coverage")
        tr+=examples(games,mp)[0]
    games=official_season(TEST)
    if sum(g["id"] in mp for g in games)<.95*len(games):raise ValueError("Incomplete holdout xG coverage")
    te,_=examples(games,mp);w=fit(tr)
    home=sum(y for _,y,_ in tr)/len(tr)
    back=metrics([(predict(w,x),y) for x,y,_ in te]);baseline=metrics([(home,y) for _,y,_ in te])
    # Keep the tested coefficients fixed so the live archive has a consistent model.
    c={"model":MODEL,"trainSeasons":list(TRAIN),"testSeason":TEST,"coefficients":w,"trainGames":len(tr),"backtest":back,"baseline":baseline,"otRate":sum(ot for _,_,ot in tr)/len(tr)}
    atomic(CACHE,c);print("HELD OUT",back,"baseline",baseline)
    return c
def project(nhl,career,remaining):
    gp=nhl["standings"]["data"]["gp"];rows=[]
    if gp<5:return rows
    byid={v["id"]:v for v in career.get("players",{}).values() if isinstance(v,dict) and "id" in v}
    for p in nhl["players"]["data"]:
        if p["pos"]=="G" or p["gp"]<5 or p["gp"]>gp:continue
        n=p["gp"];more=round(remaining*n/gp);total=n+more
        c=byid.get(p["id"],{}).get("nhlTotals",{}).get("regularSeason",{})
        cg=c.get("gamesPlayed",0)
        prior= min(20,max(0,cg-n)) if isinstance(cg,int) else 0
        if not all(isinstance(c.get(k),int) and c[k]>=p[v] for k,v in [("goals","g"),("assists","a")]):prior=0
        def rate(k,old):
            return (p[k]+prior*(c[old]-p[k])/(cg-n))/(n+prior) if prior else p[k]/n
        g=round(p["g"]+more*rate("g","goals"));a=round(p["a"]+more*rate("a","assists"))
        rows.append({"id":p["id"],"name":p["name"],"gp":n,"points":p["g"]+p["a"],"projectedGP":total,"goals":g,"assists":a,"projectedPoints":g+a,"pace":round((p["g"]+p["a"])*total/n),"priorGames":prior})
    return sorted(rows,key=lambda r:-r["projectedPoints"])
def simulate(games,hist,w,divisions,ot_rate,n=4000):
    rng=random.Random(20261207)
    teams=sorted(divisions);base={t:[0,0,0,0,0] for t in teams} # pts, RW, ROW, wins, GD
    def record(st,h,a,hw,ot,so=False,gd=1):
        winner,loser=(h,a) if hw else (a,h)
        st[winner][0]+=2;st[winner][3]+=1;st[winner][1]+=int(not ot);st[winner][2]+=int(not so);st[loser][0]+=int(ot);st[winner][4]+=gd;st[loser][4]-=gd
    for g in games:
        if g["final"]:
            if g["end"] not in ("REG","OT","SO"):raise ValueError("Missing final period type "+str(g["id"]))
            record(base,g["home"],g["away"],g["h"]>g["a"],g["end"]!="REG",g["end"]=="SO",abs(g["h"]-g["a"]))
    remaining=[g for g in games if not g["final"] and g["state"] not in ("CNCL",)]
    fixtures=[(g["home"],g["away"],predict(w,features(hist,g))) for g in remaining]
    nowdate=max((g["date"] for g in games if g["final"]),default=date.today().isoformat())
    # Neutral rest for future playoff series. Constant team strengths; no injury model.
    matchup={(h,a):predict(w,features(hist,{"home":h,"away":a,"date":nowdate})) for h in teams for a in teams if h!=a}
    divisions_by=defaultdict(list)
    for t,d in divisions.items():divisions_by[d].append(t)
    east=[d for d in divisions_by if d in ("Atlantic","Metropolitan")];west=[d for d in divisions_by if d in ("Central","Pacific")]
    if len(east)!=2 or len(west)!=2 or any(len(v)!=8 for v in divisions_by.values()):raise ValueError("Unexpected division alignment")
    hits=Counter();points=[];seeds=Counter();places=Counter()
    for _ in range(n):
        st={t:v[:] for t,v in base.items()}
        for h,a,p in fixtures:
            ot=rng.random()<ot_rate
            record(st,h,a,rng.random()<p,ot,ot and rng.random()<.4)
        order=lambda xs:sorted(xs,key=lambda t:(*st[t],rng.random()),reverse=True)
        points.append(st["TBL"][0]);brackets=[]
        def series(a,b):
            if order([a,b])[0]!=a:a,b=b,a
            wins=[0,0]
            for home_a in [True,True,False,False,True,False,True]:
                p=matchup[a,b] if home_a else 1-matchup[b,a]
                wins[0 if rng.random()<p else 1]+=1
                if max(wins)==4:return a if wins[0]==4 else b
        for conf in [east,west]:
            ranked=[order(divisions_by[d]) for d in conf];tops=[r[0] for r in ranked];wc=order(ranked[0][3:]+ranked[1][3:])[:2]
            qualified=ranked[0][:3]+ranked[1][:3]+wc
            for division in ranked:
                if "TBL" in division:
                    place=division.index("TBL")+1
                    places[place]+=1
                    seed=("A"+str(place) if place<=3 else "WC"+str(wc.index("TBL")+1) if "TBL" in wc else "Out")
                    seeds[seed]+=1
            if "TBL" in qualified:hits["playoffs"]+=1
            if "TBL" in tops:hits["division"]+=1
            top=order(tops)[0];half=[]
            for r in ranked:
                wildcard=wc[1] if r[0]==top else wc[0]
                first=series(r[0],wildcard);second=series(r[1],r[2]);half.append(series(first,second))
            finalist=series(*half);brackets.append(finalist)
            if finalist=="TBL":hits["final"]+=1
        if series(*brackets)=="TBL":hits["cup"]+=1
    points.sort()
    if sum(seeds.values())!=n or n-seeds["Out"]!=hits["playoffs"]:raise ValueError("Seed mismatch")
    return {"seeds":{k:seeds[k]/n for k in ("A1","A2","A3","WC1","WC2","Out")},"atlantic":[places[i]/n for i in range(1,9)],"runs":n,"playoffs":hits["playoffs"]/n,"division":hits["division"]/n,"final":hits["final"]/n,"cup":hits["cup"]/n,"meanPoints":sum(points)/n,"p10":points[int(n*.1)],"p90":points[int(n*.9)],"remainingGames":len(remaining),"otRate":ot_rate}
def scouting_snapshot(games,mp,standings,now):
    # Season standings and score-reconciled MoneyPuck data; no imputation.
    profiles={}
    for r in standings:
        team=r["teamAbbrev"]["default"];gp=r.get("gamesPlayed")
        if not isinstance(gp,int) or gp<=0:continue
        vals={k:r.get(v) for k,v in {"gp":"gamesPlayed","w":"wins","l":"losses","otl":"otLosses","gf":"goalFor","ga":"goalAgainst"}.items()}
        if not all(isinstance(v,int) and v>=0 for v in vals.values()):continue
        if vals["w"]+vals["l"]+vals["otl"]!=gp:continue
        rows=[g for g in games if g["final"] and team in (g["home"],g["away"])]
        if len(rows)==gp:
            diffs=[];recent=[]
            for g in rows:
                home=g["home"]==team
                x=mp.get(g["id"])
                if x and x[:2]==(g["home"],g["away"]):diffs.append((x[2]-x[3])*(1 if home else -1))
                recent.append((g["h"]-g["a"])*(1 if home else -1))
            if len(diffs)==gp:vals["xgd"]=round(sum(diffs)/gp,3)
            if len(recent)>=5:vals["recent"]=round(sum(recent[-5:])/5,3)
        profiles[team]=vals
    # Optional official special-teams report. Failures must not interrupt predictions.
    try:
        from urllib.parse import urlencode
        query=urlencode({"limit":50,"start":0,"cayenneExp":"seasonId=20262027 and gameTypeId=2"})
        summaries=get("https://api.nhle.com/stats/rest/en/team/summary?"+query).get("data",[])
        byname={str(r.get("teamFullName","")).strip().casefold():r for r in summaries}
        for r in standings:
            team=r["teamAbbrev"]["default"];profile=profiles.get(team)
            name=r.get("teamName",{}).get("default","")
            row=byname.get(name.casefold())
            if not profile or not row or row.get("gamesPlayed")!=profile["gp"]:continue
            for key,field in (("pp","powerPlayPct"),("pk","penaltyKillPct")):
                value=row.get(field)
                if isinstance(value,(float,int)) and 0<=value<=1:profile[key]=value
    except Exception as exc:
        print("Optional special teams unavailable:",exc)
    return {"updated":now.isoformat(),"teams":profiles}

def main():
    now=datetime.now(timezone.utc)
    mp=mp_data();c=train(mp);w=c["coefficients"]
    games=official_season(SEASON)
    _,hist=examples(games,mp)
    if min(len(hist[t]) for t in TEAMS)<10:raise ValueError("Incomplete current team histories")
    standings=get(BASE+"standings/now")["standings"]
    divisions={r["teamAbbrev"]["default"]:r["divisionName"] for r in standings}
    if set(divisions)!=set(TEAMS):raise ValueError("Standings team mismatch")
    current=json.loads(Path("data/nhl.json").read_text())
    careers=json.loads(Path("data/player-careers.json").read_text())
    old=json.loads(OUT.read_text()) if OUT.exists() else {}
    if old and (old.get("model")!=MODEL or old.get("season")!=20262027):
        raise ValueError("Archive needs explicit model or season migration")
    if sum(g["final"] for g in games)<old.get("coverage",{}).get("leagueGames",0):
        raise ValueError("League results regressed")
    if any(sum(t in (g["home"],g["away"]) for g in games)!=84 for t in TEAMS):
        raise ValueError("Incomplete 2026 schedule")
    archive=old.get("archive",{})
    if any(datetime.fromisoformat(r["recorded"])>=datetime.fromisoformat(r["start"].replace("Z","+00:00")) for r in archive.values()):
        raise ValueError("Invalid forecast lock")
    upcoming=[]
    for g in games:
        if "TBL" not in (g["home"],g["away"]):continue
        ident=str(g["id"]);home=g["home"]=="TBL";op=g["away"] if home else g["home"];prev=archive.get(ident)
        if prev and (prev["opponent"]!=op or prev["home"]!=home or prev["start"]!=g["start"]):
            # A reschedule needs review. Never score a stale lock as a matching fixture.
            prev=None
        if g["final"] and prev:
            prev["actual"]=int((g["h"]>g["a"])==home);prev["score"]=[g["h"] if home else g["a"],g["a"] if home else g["h"]]
        if g["final"] or g["state"] not in ("FUT","PRE") or datetime.fromisoformat(g["start"].replace("Z","+00:00"))<=now:continue
        x=features(hist,g);p=predict(w,x);p=p if home else 1-p
        # Forecast projected goals from shrunk actual GF/GA proxy plus xG differential;
        # not a separately fitted goal model, therefore no misleading score shown in v1.
        row={"id":g["id"],"date":g["date"],"start":g["start"],"opponent":op,"home":home,"probability":round(p,5),"recorded":now.isoformat(),"inputs":{"goalDiff":round(x[1]*(1 if home else -1),3),"xgDiff":round(x[2]*(1 if home else -1),3),"recentDiff":round(x[4]*(1 if home else -1),3)}}
        # First published pregame prediction is immutable; later forecasts are separate.
        if ident not in archive and (datetime.fromisoformat(g["start"].replace("Z","+00:00"))-now).total_seconds()<=7*86400:
            archive[ident]=dict(row)
        if prev or archive.get(ident,{}).get("start")==g["start"]:row["recordedProbability"]=archive[ident]["probability"]
        upcoming.append(row)
    live=metrics([(r["probability"],r["actual"]) for r in archive.values() if "actual" in r])
    # Projection uses current TBL published totals, and official remaining team games.
    remaining=sum(not g["final"] and "TBL" in (g["home"],g["away"]) and g["state"]!="CNCL" for g in games)
    # Avoid mixing a more recent league schedule and lagging player snapshot.
    total_tbl=sum("TBL" in (g["home"],g["away"]) and g["state"]!="CNCL" for g in games)
    projections=project(current,careers,max(0,total_tbl-current["standings"]["data"]["gp"]))
    sim=simulate(games,hist,w,divisions,c["otRate"])
    doc={"schema":1,"season":20262027,"model":MODEL,"fetched":now.isoformat(),"training":c,"upcoming":sorted(upcoming,key=lambda g:g["start"]),"archive":archive,"liveAccuracy":live,"players":projections,"playoffs":sim,"coverage":{"leagueGames":sum(g["final"] for g in games),"xgGames":sum(g["final"] and g["id"] in mp for g in games),"playerSnapshot":current["players"]["updated"],"remainingTBL":remaining}}
    if not doc["upcoming"] or not projections:raise ValueError("Incomplete prediction output")
    doc["scouting"]=scouting_snapshot(games,mp,standings,now)
    atomic(OUT,doc)
    print("PUBLISHED",len(doc["upcoming"]),"forecasts",len(archive),"locked",len(projections),"player projections",sim,"live",live)
if __name__=="__main__":
    assert abs(predict([0]*7,[1]*7)-.5)<1e-9
    main()
