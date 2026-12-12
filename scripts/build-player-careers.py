"""Collect season histories from the NHL's public player landing API."""
import concurrent.futures as cf
import datetime as dt
import json
import re
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

OUT=Path("data/player-careers.json")
SEASON=20262027
FIELDS=("gamesPlayed","goals","assists","points","plusMinus","pim","powerPlayGoals","powerPlayPoints","shorthandedGoals","shorthandedPoints","gameWinningGoals","otGoals","shots","shootingPctg","avgToi","faceoffWinningPctg","wins","losses","otLosses","gamesStarted","goalsAgainst","shotsAgainst","saves","goalsAgainstAvg","savePctg","shutouts","timeOnIce")
def norm(s):
    return re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFKD",str(s)).encode("ascii","ignore").decode().lower())
def label(s):
    return s.get("default","") if isinstance(s,dict) else str(s or "")
def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"BoltWatch fan statistics; career history"})
    with urllib.request.urlopen(req,timeout=15) as r:
        return json.load(r)
def extract(path, key):
    text=Path(path).read_text()
    return json.JSONDecoder().raw_decode(text.split("const "+key+"=",1)[1])[0]
def position_ok(a,b):
    return bool(a and b) and (a=="G")== (b=="G") and (a=="D")== (b=="D")
def clean_stats(r):
    return {k:r[k] for k in FIELDS if k in r and isinstance(r[k],(int,float,str)) and not isinstance(r[k],bool)}
def collect(p,known,old):
    name=p["name"]
    id=p.get("id") or known.get(name) or old.get("id")
    if not id:
        url="https://search.d3.nhle.com/api/v1/search/player?"+urllib.parse.urlencode({"culture":"en-us","limit":20,"q":name})
        candidates=fetch(url)
        if not isinstance(candidates,list):
            return None
        matches=[r for r in candidates if norm(r.get("name") or r.get("fullName") or "")==norm(name) and position_ok(p["pos"],r.get("positionCode") or r.get("position"))]
        if len(matches)!=1:
            return None
        id=int(matches[0]["playerId"])
    id=int(id)
    if id<8000000:
        return None
    raw=fetch("https://api-web.nhle.com/v1/player/"+str(id)+"/landing")
    full=label(raw.get("firstName"))+" "+label(raw.get("lastName"))
    if raw.get("playerId")!=id or norm(full)!=norm(name) or not position_ok(p["pos"],raw.get("position")):
        return None
    rows=[]
    for r in raw.get("seasonTotals",[]):
        season,typ=r.get("season"),r.get("gameTypeId")
        if not isinstance(season,int) or not 19001901<=season<=SEASON or typ not in (2,3):
            continue
        league,team=r.get("leagueAbbrev"),label(r.get("teamName"))
        stats=clean_stats(r)
        if not league or not isinstance(stats.get("gamesPlayed"),int):
            continue
        rows.append(dict(season=season,type=typ,league=league,team=team,**stats))
    if not rows:
        return None
    totals={k:clean_stats(v) for k,v in raw.get("careerTotals",{}).items() if k in ("regularSeason","playoffs") and isinstance(v,dict)}
    # Keep only the year for season-age comparisons. Never infer a birthday.
    birth=raw.get("birthDate")
    try:
        year=dt.date.fromisoformat(birth).year
    except (TypeError,ValueError):
        year=None
    if old.get("id")==id and any(not any((r["season"],r["type"],r["league"],r["team"])==(x["season"],x["type"],x["league"],x["team"]) and r["gamesPlayed"]>=x["gamesPlayed"] for r in rows) for x in old.get("rows",[]) if x["league"]=="NHL"):
        raise ValueError("NHL history regressed")
    return {"id":id,"name":name,"birthYear":year,"position":p["pos"],"rows":rows,"nhlTotals":totals,"updated":dt.datetime.now(dt.timezone.utc).isoformat()}
def main():
    roster=extract("index.html","INITIAL")
    known=extract("scripts/players.js","SAVED_NHL_PHOTO_IDS")
    old=json.loads(OUT.read_text()).get("players",{}) if OUT.exists() else {}
    players={p["name"]:old[p["name"]] for p in roster if p["name"] in old}
    def task(p):
        try:
            return p["name"],collect(p,known,old.get(p["name"],{}))
        except Exception as e:
            print(p["name"],str(e),flush=True)
            return p["name"],None
    count=0
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for name,result in pool.map(task,roster):
            if result:
                players[name]=result
                count+=1
    if count<15:
        raise RuntimeError("Too few validated NHL API career histories: "+str(count))
    doc={"schema":1,"season":SEASON,"source":"NHL player API","updated":dt.datetime.now(dt.timezone.utc).isoformat(),"players":players}
    OUT.parent.mkdir(exist_ok=True)
    tmp=OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n")
    tmp.replace(OUT)
    print("Career histories:",len(players),"of",len(roster),"current refresh:",count,flush=True)
if __name__=="__main__":
    main()
