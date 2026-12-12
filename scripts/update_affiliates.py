"""Syracuse and Orlando regular-season data from public HockeyTech league feeds."""
import json, pathlib, re, sys, time, math, os
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

ROOT=pathlib.Path(__file__).resolve().parents[1]
DEST=ROOT/"data"/"affiliates.json"
SEASON=20262027
CONFIG={
 "SYR":dict(league="AHL",client="ahl",key="ccb91f29d6744675",team="Syracuse Crunch",city="Syracuse",division="North",referer="https://theahl.com/"),
 "ORL":dict(league="ECHL",client="echl",key="2c2b89ea7345cae8",team="Orlando Solar Bears",city="Orlando",division="South",referer="https://echl.com/"),
}
def need(condition,message):
    if not condition: raise ValueError(message)
def pick(row,*keys):
    for k in keys:
        v=row.get(k)
        if v is not None and v!="" and v!="-": return v
    return None
def integer(v,lo=0,hi=10000):
    try:
        n=float(v); return int(n) if math.isfinite(n) and n.is_integer() and lo<=n<=hi else None
    except (ValueError,TypeError): return None
def decimal(v,lo=0,hi=10000):
    try:
        n=float(str(v).strip().rstrip("%")); return n if math.isfinite(n) and lo<=n<=hi else None
    except (ValueError,TypeError): return None
def norm(v): return re.sub(r"[^a-z0-9]","",str(v or "").lower())
def records(payload):
    if isinstance(payload,list):
        for item in payload: yield from records(item)
    elif isinstance(payload,dict):
        yield payload
        for value in payload.values():
            if isinstance(value,(list,dict)): yield from records(value)
def fetch(c,view,**params):
    query=dict(feed="modulekit",view=view,client_code=c["client"],key=os.environ.get("SDV_"+c["league"]+"_API_KEY",c["key"]),fmt="json",lang="en",**params)
    url="https://lscluster.hockeytech.com/feed/?"+urlencode(query)
    for i in range(3):
        try:
            time.sleep(1.2)
            req=Request(url,headers={"User-Agent":"BoltWatch fan dashboard/1.0","Accept":"application/json","Referer":c["referer"]})
            with urlopen(req,timeout=20) as response: raw=response.read().decode("utf-8-sig").strip()
            if not raw.startswith(("{","[")): raw=raw[raw.index("(")+1:raw.rindex(")")]
            return json.loads(raw)
        except Exception:
            if i==2: raise
            time.sleep(2**i)
def season(c):
    matches=set()
    for r in records(fetch(c,"seasons")):
        label=str(pick(r,"season_name","name","season_short") or "").lower()
        sid=integer(pick(r,"season_id","id"),1)
        if sid and re.search(r"(?:2026|26)\s*[-–/]\s*(?:2027|27)\b",label) and not re.search(r"pre.?season|play.?off|all.?star|exhibition|career",label) and str(r.get("playoff","0")) not in ("1","true","True"):
            matches.add(sid)
    need(len(matches)==1,f"ambiguous season: {matches}")
    return matches.pop()
def team_info(c,sid):
    rows={}
    for r in records(fetch(c,"teamsbyseason",season_id=sid)):
        tid=integer(pick(r,"team_id","id"),1)
        label=" ".join(str(r.get(k,"")) for k in ("name","team_name","team_label","city","team_nickname","nickname"))
        if tid and norm(c["city"]) in norm(label): rows[tid]=r
    need(len(rows)==1,"team ID not uniquely resolved")
    return next(iter(rows))
def roster(c,sid,tid):
    raw=[]
    ids=set()
    for goalie in (False,True):
        payload=fetch(c,"statviewtype",type="goalies" if goalie else "skaters",season_id=sid,team_id=tid,sort="active",order_direction="desc")
        out=[]
        for r in records(payload):
            ident=integer(r.get("player_id"),1,99999999)
            gp=integer(pick(r,"games_played","gp"),0,84)
            n=str(pick(r,"name","player_name","display_name") or (" ".join(str(r.get(k,"")) for k in ("first_name","last_name")))).strip()
            if ident is None or gp is None or not n: continue
            team_id=integer(pick(r,"team_id"),1)
            if team_id is not None and team_id!=tid: continue
            if ident in ids: continue
            pos="G" if goalie else str(pick(r,"position","position_code") or "F").upper()
            pos={"L":"LW","R":"RW","LD":"D","RD":"D","LEFT WING":"LW","RIGHT WING":"RW","CENTER":"C","DEFENSE":"D","FORWARD":"F"}.get(pos,pos)
            if pos not in ("C","RW","LW","D","F","G") or (not goalie and pos=="G"): continue
            x=dict(id=ident,name=n,pos=pos,gp=gp)
            if goalie:
                w=integer(pick(r,"wins","w"),0,gp); gaa=decimal(pick(r,"goals_against_average","gaa"),0,60); sv=decimal(pick(r,"save_percentage","save_pct","sv_pct"),0,100)
                if sv is not None and sv>1: sv/=100
                if w is None: continue
                x.update(w=w,gaa=gaa,sv=sv)
                so=integer(pick(r,"shutouts","so"),0,gp)
                if so is not None: x["so"]=so
            else:
                g=integer(pick(r,"goals","g")); a=integer(pick(r,"assists","a"))
                if g is None or a is None: continue
                x.update(g=g,a=a)
                pm=integer(pick(r,"plus_minus","plusMinus","plusminus"),-1000,1000)
                if pm is not None: x["pm"]=pm
                shots=integer(pick(r,"shots","shots_on_goal")); pim=integer(pick(r,"penalty_minutes","pim"))
                if shots is not None and shots>=g:
                    x["sog"]=shots
                    if shots: x["shpct"]=round(100*g/shots,2)
                if pim is not None: x["pim"]=pim
            ids.add(ident); out.append(x)
        need(len(out)>=(1 if goalie else 12),f"incomplete {'goalies' if goalie else 'skaters'}: {len(out)}")
        raw.extend(out)
    return sorted(raw,key=lambda p:p["id"])
def standings(c,sid,tid):
    payload=fetch(c,"statviewtype",type="standings",stat="division",season_id=sid)
    matches=[]
    for r in records(payload):
        gp=integer(pick(r,"games_played","gp"),0,84)
        if gp is None: continue
        rid=integer(pick(r,"team_id","id"),1)
        label=str(pick(r,"team","team_name","name") or "")
        if rid!=tid and norm(c["city"]) not in norm(label): continue
        x={"gp":gp}
        for k,fields in {"rank":("team_rank","division_rank","rank"),"w":("wins","w"),"l":("losses","l"),"otl":("ot_losses","overtime_losses","otl"),"sol":("shootout_losses","so_losses","sol"),"pts":("points","pts"),"gf":("goals_for","gf"),"ga":("goals_against","ga")}.items():
            x[k]=integer(pick(r,*fields))
        if any(v is None for v in x.values()): continue
        if not (1<=x["rank"]<=10 and gp==x["w"]+x["l"]+x["otl"]+x["sol"] and x["pts"]==2*x["w"]+x["otl"]+x["sol"]): continue
        x["division"]=c["division"]
        if x not in matches: matches.append(x)
    need(len(matches)==1,"missing or ambiguous division standings")
    return matches[0]
def start_time(r):
    for k in ("game_date_utc","start_time_utc","game_time_utc","date_time_utc","game_date_iso","GameDateISO8601","game_date"):
        v=r.get(k)
        if not v: continue
        try:
            d=datetime.fromisoformat(str(v).replace("Z","+00:00"))
            if d.tzinfo is not None: return d
            if "_utc" in k and "T" in str(v): return d.replace(tzinfo=timezone.utc)
        except ValueError: pass
    # LeagueStat also publishes an explicit Eastern time field.
    day=pick(r,"date_played","game_date","date")
    eastern=pick(r,"game_time_eastern","game_time_et","eastern_time")
    if day and eastern:
        for fmt in ("%Y-%m-%d %I:%M %p","%Y-%m-%d %H:%M"):
            try: return datetime.strptime(str(day)[:10]+" "+str(eastern).strip(),fmt).replace(tzinfo=ZoneInfo("America/New_York"))
            except ValueError: pass
    return None
def schedule(c,sid,tid):
    # Full season schedule endpoint, scoped server-side by season_id.
    payload=fetch(c,"schedule",season_id=sid)
    games=payload.get("SiteKit",{}).get("Schedule",[]) if isinstance(payload,dict) else []
    need(isinstance(games,list) and len(games)>0,"season schedule missing")
    out={}
    matched=0
    for r in games:
        if not isinstance(r,dict): continue
        ident=integer(pick(r,"game_id","id"),1,9999999999)
        hid=integer(r.get("home_team"),1)
        aid=integer(r.get("visiting_team"),1)
        if tid not in (hid,aid): continue
        need(integer(r.get("season_id"),1)==sid,"wrong season in schedule")
        matched+=1
        need(ident is not None and ident not in out and hid!=aid,"invalid or duplicate game")
        home=hid==tid
        opponent=r.get("visiting_team_name" if home else "home_team_name")
        need(isinstance(opponent,str) and opponent.strip() and not opponent.strip().isdigit(),"opponent name missing")
        # GameDateISO8601 contains the venue's actual UTC offset. date_time_played
        # may contain a misleading Z suffix on a venue-local clock, so do not use it.
        start_raw=r.get("GameDateISO8601")
        need(isinstance(start_raw,str),"offset-aware start time missing")
        start=datetime.fromisoformat(start_raw.replace("Z","+00:00"))
        need(start.tzinfo is not None,"start time lacks timezone")
        day=start.astimezone(ZoneInfo("America/New_York")).date().isoformat()
        need("2026-09-01"<=day<="2027-05-01","game outside season")
        status=str(r.get("game_status") or "").strip().lower()
        flag=str(r.get("final","0"))
        if flag=="1" or "final" in status: state="FINAL"
        elif re.search(r"postpon|cancel|suspend",status): state="PPD"
        elif str(r.get("started","0"))=="1" or re.search(r"in progress|live|intermission|period",status): state="LIVE"
        elif status: state="FUT"
        else: raise ValueError("missing game status")
        hs=integer(r.get("home_goal_count"),0,100)
        aws=integer(r.get("visiting_goal_count"),0,100)
        if state=="FINAL": need(hs is not None and aws is not None and hs!=aws,"invalid final score")
        if state not in ("FINAL","LIVE"): hs=aws=None
        result_type="SO" if str(r.get("shootout","0"))=="1" else "OT" if str(r.get("overtime","0"))=="1" else "REG"
        out[ident]=dict(id=ident,date=day,start=start.astimezone(timezone.utc).isoformat(),home=home,opponent=opponent,state=state,score=hs if home else aws,against=aws if home else hs,result_type=result_type)
    need(matched==len(out) and len(out)==72,f"incomplete season schedule: {len(out)} of 72 games")
    need(sum(g["home"] for g in out.values())==36,"unexpected home/away schedule count")
    return sorted(out.values(),key=lambda g:g["start"])
def guard(key,prior,new):
    if not prior:return
    if key=="standings":need(new["gp"]>=prior["gp"],"standings regressed")
    elif key=="players":
        old={p["id"]:p for p in prior}
        need(len(new)>=len(prior)*.85,"abrupt roster truncation")
        need(all(p["id"] not in old or p["gp"]>=old[p["id"]]["gp"] for p in new),"player GP regressed")
    else:
        now={g["id"]:g for g in new}
        need(all(g["id"] in now and now[g["id"]]["state"]=="FINAL" for g in prior if g["state"]=="FINAL"),"completed game regressed")
def main():
    db=json.loads(DEST.read_text()) if DEST.exists() else {"schema":1,"season":SEASON,"teams":{}}
    need(db.get("schema")==1 and db.get("season")==SEASON,"database mismatch")
    changed=False; successes=0
    for code,c in CONFIG.items():
        try:
            sid=season(c);tid=team_info(c,sid)
            print(code,"season",sid,"team",tid)
        except Exception as e:
            for key in ("players","standings","schedule"):
                feed=db["teams"].get(code,{}).get(key)
                if feed:
                    feed.update(attempted=datetime.now(timezone.utc).isoformat(timespec="seconds"),check_status="error")
                    changed=True
            print(f"::warning::{code} lookup failed: {e}");continue
        team=db["teams"].setdefault(code,{"league":c["league"],"team":c["team"]})
        for key,fn in (("players",roster),("standings",standings),("schedule",schedule)):
            try:
                result=fn(c,sid,tid); prior=team.get(key,{}).get("data")
                guard(key,prior,result);successes+=1
                now=datetime.now(timezone.utc).isoformat(timespec="seconds")
                if result!=prior:
                    team[key]={"updated":now,"data":result}
                team[key].update(checked=now,attempted=now,check_status="ok")
                changed=True
                print(code,key,"OK",len(result) if isinstance(result,list) else result)
            except Exception as e:
                if key in team:
                    team[key].update(attempted=datetime.now(timezone.utc).isoformat(timespec="seconds"),check_status="error")
                    changed=True
                print(f"::warning::{code} {key} retained previous data: {e}")
    if changed:
        DEST.parent.mkdir(exist_ok=True);tmp=DEST.with_suffix(".tmp");tmp.write_text(json.dumps(db,ensure_ascii=False,sort_keys=True,indent=2)+"\n");tmp.replace(DEST)
    return 0 if successes else 1
if __name__=="__main__":sys.exit(main())
