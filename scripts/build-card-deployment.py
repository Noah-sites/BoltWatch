"""Download OnIce public season CSV; publish only derived deployment percentiles."""
import csv, io, json, math, re, urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

URL = "https://onice.dev/media/data/skaters_2026-27.csv"
def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())
def pick(fields, names):
    for n in names:
        if norm(n) in fields:
            return fields[norm(n)]
    raise ValueError("Missing " + str(names) + "; available columns: " + ", ".join(fields.values()))
def number(s):
    try:
        v=float(s)
        return v if math.isfinite(v) else None
    except (ValueError, TypeError):
        return None
def pct(pool,v):
    return int(100*(sum(x<v for x in pool)+(sum(x==v for x in pool)-1)/2)/(len(pool)-1)+.5)
def build(raw):
    reader=csv.DictReader(io.StringIO(raw))
    fields={norm(x):x for x in reader.fieldnames or []}
    print("OnIce CSV columns:", ", ".join(fields.values()), flush=True)
    pid=pick(fields,["player_id","playerId","nhl_id","id"])
    position=pick(fields,["position","pos"])
    sit=pick(fields,["situation","sit"])
    gt=pick(fields,["game_type","stype","game_type_id"])
    toi=pick(fields,["toi","time_on_ice","icetime"])
    qc=pick(fields,["qoc_toi","qoc_toi_per_game","qoc_toi_gp","quality_of_competition_toi","competition_toi","qoc_toi_avg","qoc_toi_pg"])
    qt=pick(fields,["qot_toi","qot_toi_per_game","qot_toi_gp","quality_of_teammates_toi","teammates_toi","qot_toi_avg","qot_toi_pg"])
    groups=defaultdict(list)
    for r in reader:
        if norm(r[sit]) not in ("5v5","5on5","55") or norm(r[gt]) not in ("2","regular","regularseason","reg"):
            continue
        if not r[pid].isdigit() or r[position].upper() not in ("C","L","R","LW","RW","F","D"):
            continue
        t,c,q=(number(r[k]) for k in (toi,qc,qt))
        if t is None or t<=0 or c is None or q is None or c<=0 or q<=0:
            continue
        groups[r[pid]].append((r[position].upper(),t,c,q))
    # OnIce reports TOI in minutes. Reject incompatible scales rather than publish misleading values.
    metrics={}
    for p,rs in groups.items():
        if len(rs)!=1:
            # Multiple team rows may include season totals; no double counting.
            continue
        pos,t,c,q=rs[0]
        if t<200 or not (1<=c<=35 and 1<=q<=35):
            continue
        metrics[p]=("D" if pos=="D" else "F",c,q)
    if len(metrics)<200:
        raise ValueError("Insufficient qualifying OnIce rows: "+str(len(metrics))+"; sample "+str(list(groups.items())[:2]))
    pools=defaultdict(list)
    for pos,c,q in metrics.values():
        pools[pos,"competition"].append(c)
        pools[pos,"teammates"].append(q)
    out={}
    for p,(pos,c,q) in metrics.items():
        out[p]={k:{"rank":pct(pools[pos,k],v),"v":round(v,3),"n":len(pools[pos,k])}
                for k,v in (("competition",c),("teammates",q))}
    return out
def main():
    req=urllib.request.Request(URL,headers={"User-Agent":"BoltWatch personal hockey analytics (public CSV)"})
    with urllib.request.urlopen(req,timeout=45) as res:
        raw=res.read(12_000_000).decode("utf-8-sig")
    data=build(raw)
    doc={"schema":1,"season":20262027,"source":"onice.dev","sourceUrl":"https://onice.dev/data/","fetched":datetime.now(timezone.utc).isoformat(),"players":data}
    path=Path("data/card-deployment.json")
    path.parent.mkdir(exist_ok=True)
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc,separators=(",",":"),allow_nan=False)+"\n")
    tmp.replace(path)
    print("Published deployment percentiles:",len(data),flush=True)
if __name__=="__main__":
    assert pct([1,2,3,4,5],3)==50
    main()
