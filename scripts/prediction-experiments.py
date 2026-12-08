"""Experimental Elo / goalie feature selection. No actual future starter is assumed.
Historical goalie estimates use only earlier-date appearances, never the goalie
who actually starts the target game. MoneyPuck goalie data is not republished.
"""
import importlib.util
import csv, io, json, math, urllib.request, zipfile
from collections import defaultdict
from pathlib import Path
spec=importlib.util.spec_from_file_location("bwbase",Path(__file__).with_name("build-predictions.py"))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
HISTORICAL_URL="https://peter-tanner.com/moneypuck/downloads/shots_{}.zip"
CURRENT_URL="https://moneypuck.com/moneypuck/playerData/shots/shots_{}.zip"
OUT=Path("data/prediction-experiments.json")
VERSION="elo-goalie-shot-v1"

def goalie_data(years=(2023,2024,2025,2026)):
    rows=defaultdict(list)
    for y in years:
        url=(HISTORICAL_URL if y<2026 else CURRENT_URL).format(y)
        print("Downloading official MoneyPuck shot archive",y,url,flush=True)
        req=urllib.request.Request(url,headers={"User-Agent":"BoltWatch personal hockey analytics (public data download)"})
        with urllib.request.urlopen(req,timeout=120) as response:
            archive=response.read(100_000_000)
        agg={}
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            entries=[i for i in z.infolist() if i.filename.lower().endswith(".csv") and i.file_size<350_000_000]
            if len(entries)!=1:raise ValueError("Unexpected shot archive")
            with z.open(entries[0]) as raw:
                reader=csv.DictReader(io.TextIOWrapper(raw,encoding="utf-8-sig"))
                needed={"game_id","homeTeamCode","awayTeamCode","teamCode","goalieIdForShot","goalieNameForShot","xGoal","event","isPlayoffGame","period","shotOnEmptyNet"}
                if not needed<=set(reader.fieldnames or []):raise ValueError("Missing goalie shot fields "+str(needed-set(reader.fieldnames or [])))
                seen=set()
                for r in reader:
                    if r["isPlayoffGame"]!="0" or r["shotOnEmptyNet"]!="0" or r["event"] not in ("SHOT","MISS","GOAL"):continue
                    try:
                        if int(r["period"]) not in (1,2,3,4):continue
                        gid=int(r["game_id"]);pid=int(float(r["goalieIdForShot"]));xg=float(r["xGoal"])
                        if gid<100000:gid=y*1000000+gid
                        if pid<8000000 or not 0<=xg<=1 or str(gid)[4:6]!="02":continue
                        home,away,shoot=r["homeTeamCode"],r["awayTeamCode"],r["teamCode"]
                        if shoot not in (home,away):continue
                        defending=away if shoot==home else home
                        sid=r.get("shotID") or r.get("id")
                        if sid:
                            key=(gid,sid)
                            if key in seen:continue
                            seen.add(key)
                        key=(gid,defending,pid)
                        v=agg.setdefault(key,[r["goalieNameForShot"],0,0.])
                        v[1]+=1;v[2]+=xg-int(r["event"]=="GOAL")
                    except (ValueError,TypeError):continue
        for (gid,t,pid),(name,count,gsa) in agg.items():rows[gid].append((t,pid,name,count,gsa))
        print("GOALIE SHOT GAMES",y,len({g for g,t,p in agg}))
    if len(rows)<100*len(years):raise ValueError("Insufficient goalie history")
    return rows

def fresh():
    return {"hist":defaultdict(list),"elo":defaultdict(lambda:1500.),"gstats":defaultdict(list),"usage":defaultdict(list),"names":{}}

def goalie_profile(state,team):
    # A probability mixture from the last eight team games. This is not a confirmed starter.
    last=state["usage"][team][-8:]
    weights=defaultdict(float)
    for i,group in enumerate(last):
        for pid,count in group:weights[pid]+=(.8**(len(last)-1-i))*count
    if not weights:return 0.0,[]
    total=sum(weights.values());out=[]
    for pid,weight in sorted(weights.items(),key=lambda kv:-kv[1]):
        appearances=state["gstats"][pid][-25:]
        attempts=sum(s for s,v in appearances);gsa=sum(v for s,v in appearances)
        # 300 unblocked attempts of neutral prior protects against tiny samples.
        rate=100*gsa/(attempts+300)
        out.append({"id":pid,"name":state["names"].get(pid,str(pid)),"share":weight/total,"gsax100":rate,"attempts":attempts})
    return sum(r["share"]*r["gsax100"] for r in out),out

def features(state,g):
    h,a=g["home"],g["away"]
    gh,_=goalie_profile(state,h);ga,_=goalie_profile(state,a)
    return base.features(state["hist"],g)+[(state["elo"][h]-state["elo"][a])/200.,gh-ga]

def update(state,g,mp,goalies):
    h,a=g["home"],g["away"]
    expected=1/(1+10**((state["elo"][a]-state["elo"][h]-35)/400))
    y=int(g["h"]>g["a"])
    delta=20*(y-expected)
    state["elo"][h]+=delta;state["elo"][a]-=delta
    base.add(state["hist"],g,mp)
    groups=defaultdict(list)
    for t,pid,name,toi,gsa in goalies.get(g["id"],[]):
        if t not in (h,a):continue
        state["gstats"][pid].append((toi,gsa));state["names"][pid]=name;groups[t].append((pid,toi))
    for t in (h,a):state["usage"][t].append(groups[t])

def examples(games,mp,goalies):
    state=fresh();rows=[]
    by=defaultdict(list)
    for g in games:
        if g["final"]:by[g["date"]].append(g)
    for _,group in sorted(by.items()):
        for g in group:
            if len(state["hist"][g["home"]])>=5 and len(state["hist"][g["away"]])>=5:
                rows.append((features(state,g),int(g["h"]>g["a"]),g["end"] in ("OT","SO")))
        for g in group:update(state,g,mp,goalies)
    return rows,state

CANDIDATES={"V1":list(range(7)),"Elo":list(range(8)),"Goalie mixture":list(range(7))+[8],"Elo + goalie mixture":list(range(9))}
def take(rows,idx):return [([x[i] for i in idx],y,ot) for x,y,ot in rows]
def fit(rows):
    size=len(rows[0][0]);w=[0.0]*size
    for _ in range(450):
        grad=[0.0]*size
        for x,y,_ in rows:
            err=base.predict(w,x)-y
            for i in range(size):grad[i]+=err*x[i]
        for i in range(size):w[i]-=.12*(grad[i]/len(rows)+(.012*w[i] if i else 0))
    return w
def evaluate(rows,w,idx):
    return base.metrics([(base.predict(w,x),y) for x,y,_ in take(rows,idx)])
def compact(m):return {k:m[k] for k in ("n","accuracy","brier","logLoss")}
def run(mp,goalies,current=None):
    if OUT.exists():
        old=json.loads(OUT.read_text())
        if old.get("version")==VERSION:return old
    seasons={}
    for y in (2023,2024,2025):
        games=base.official_season(y)
        verified=sum(g["id"] in goalies and {r[0] for r in goalies[g["id"]]}=={g["home"],g["away"]} for g in games)
        if verified<.95*len(games):raise ValueError("Insufficient two-team goalie coverage "+str(y)+" "+str(verified))
        if sum(g["id"] in mp for g in games)<.95*len(games):raise ValueError("Insufficient xG coverage")
        seasons[y]=examples(games,mp,goalies)[0]
        print("GOALIE COVERAGE",y,verified,len(games))
    if current is None:current=base.official_season(2026)
    live_rows,_=examples(current,mp,goalies)
    candidates={}
    for name,idx in CANDIDATES.items():
        w0=fit(take(seasons[2023],idx));validation=evaluate(seasons[2024],w0,idx)
        w=fit(take(seasons[2023]+seasons[2024],idx))
        heldout=evaluate(seasons[2025],w,idx)
        current_test=evaluate(live_rows,w,idx)
        candidates[name]={"indices":idx,"coefficients":w,"validation":compact(validation),"heldout":heldout,"currentRetrospective":compact(current_test)}
        print("CANDIDATE",name,compact(validation),compact(heldout),compact(current_test))
    # Select using 2024 only. 2025 is a retrospective comparison (V1 already viewed).
    # Require lower Brier on validation AND 2025, plus no degradation on 2026
    # retrospective Brier; otherwise keep V1. Neither 2025 nor current are fresh
    # untouched tests after this decision; live forecasts are the prospective test.
    baseline=candidates["V1"]
    choice=min(candidates,key=lambda n:candidates[n]["validation"]["brier"])
    c=candidates[choice]
    if choice!="V1" and not (c["heldout"]["brier"]<baseline["heldout"]["brier"] and c["currentRetrospective"]["brier"]<=baseline["currentRetrospective"]["brier"]):choice="V1"
    result={"version":VERSION,"selected":choice,"candidates":candidates,"selectionSeason":2024,"comparisonSeason":2025,"currentSeason":2026,"trainGames":len(seasons[2023])+len(seasons[2024]),"goalieMethod":"Recency-weighted mixture of prior eight team games; shrunk GSAx per 100 unblocked attempts from prior 25 appearances. Not a confirmed starter."}
    base.atomic(OUT,result)
    print("SELECTED",choice)
    return result

if __name__=="__main__":
    run(base.mp_data(),goalie_data())
