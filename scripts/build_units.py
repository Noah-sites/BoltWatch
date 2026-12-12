"""Aggregate only the listed noncommercial MoneyPuck 5v5 line download."""
import csv
from datetime import datetime, timezone
import io
import json
import math
from pathlib import Path
import re
from urllib.request import Request, urlopen

SOURCE='https://moneypuck.com/moneypuck/playerData/seasonSummary/2026/regular/lines.csv'
OUT=Path('data/units.json')

def build(rows,players):
    positions={x['id']:x['pos'] for x in players}
    units={}
    skipped=0
    for r in rows:
        if r['team']!='TBL' or r['situation']!='5on5' or r['season']!='2026':
            continue
        raw=r['lineId']
        if not re.fullmatch(r'(?:\d{7}){2,3}',raw):
            raise ValueError('Unrecognized line ID')
        ids=tuple(sorted(int(raw[i:i+7]) for i in range(0,len(raw),7)))
        if len(set(ids))!=len(ids) or ids in units:
            raise ValueError('Duplicate or ambiguous unit')
        valid={'D'} if len(ids)==2 else {'F','C','LW','RW'}
        if any(positions.get(i) not in valid for i in ids):
            skipped+=1
            continue
        def value(k,integer=False):
            x=float(r[k])
            if not math.isfinite(x) or x<0 or integer and not x.is_integer():
                raise ValueError('Invalid '+k)
            return int(x) if integer else round(x,3)
        gp=value('games_played',True)
        seconds=value('icetime')
        if not 0<gp<=84 or not 0<seconds<=3600*gp:
            raise ValueError('Implausible ice time')
        unit={'ids':ids,'gp':gp,'seconds':seconds}
        for prefix,k in [('g','goals'),('s','shotsOnGoal'),('x','xGoals')]:
            for side,suffix in [('f','For'),('a','Against')]:
                unit[prefix+side]=value(k+suffix,prefix!='x')
        if unit['gf']>unit['sf'] or unit['ga']>unit['sa']:
            raise ValueError('Goals exceed shots')
        units[ids]=unit
    result=sorted(units.values(),key=lambda u:-u['seconds'])
    print('Matched units',len(result),'unmatched',skipped)
    if not all(any(len(u['ids'])==n and u['seconds']>=600 for u in result) for n in [2,3]):
        raise ValueError('Incomplete line or pair coverage')
    return result

def main():
    with urlopen(Request(SOURCE,headers={'User-Agent':'BoltWatch noncommercial line analysis'}),timeout=45) as response:
        rows=csv.DictReader(io.TextIOWrapper(response,encoding='utf-8-sig'))
        print('Columns',rows.fieldnames)
        units=build(rows,json.loads(Path('data/nhl.json').read_text())['players']['data'])
    if OUT.exists():
        previous=json.loads(OUT.read_text())['units']
        new={tuple(r['ids']):r for r in units}
        for old in previous:
            item=new.get(tuple(old['ids']))
            if not item or item['gp']<old['gp'] or item['seconds']+5<old['seconds']:
                raise ValueError('Shared sample regressed, retaining prior feed')
    doc=dict(schema=1,season=20262027,source='MoneyPuck.com',sourceUrl=SOURCE,
             fetched=datetime.now(timezone.utc).isoformat(),units=units)
    tmp=OUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(doc,separators=(',',':'),allow_nan=False)+'\n')
    tmp.replace(OUT)
if __name__=='__main__':
    main()
