"""Offline adapter for authorized, complete NHL regulation shift charts.

Never infer future lineups. Inputs must include both clubs and verified roster
positions. Events, if supplied, use elapsed period seconds and an explicit side.
"""
from collections import defaultdict
import re

def seconds(clock):
    if not re.fullmatch(r'\d{1,2}:[0-5]\d',clock):
        raise ValueError('bad shift clock')
    m,s=map(int,clock.split(':'))
    return 60*m+s

def units(game, shifts, positions, events=None):
    segments=defaultdict(list)
    teams=set()
    for s in shifts:
        if s['gameId']!=game:
            raise ValueError('wrong game')
        if s['typeCode']!=517 or s['period'] not in (1,2,3):
            continue
        pid=s['playerId']
        if positions.get(pid) not in ('C','L','R','LW','RW','F','D','G'):
            raise ValueError('unknown position')
        a,b=seconds(s['startTime']),seconds(s['endTime'])
        if not 0<=a<=b<=1200 or b-a!=seconds(s['duration']):
            raise ValueError('invalid shift interval')
        teams.add(s['teamAbbrev'])
        if b>a:segments[s['period']].append((a,b,s['teamAbbrev'],pid))
    if len(teams)!=2 or 'TBL' not in teams or len(segments)!=3:
        raise ValueError('incomplete game')
    other=next(t for t in teams if t!='TBL')
    totals={}
    for period,rows in segments.items():
        times=sorted({0,1200}|{t for r in rows for t in r[:2]})
        for a,b in zip(times,times[1:]):
            on={t:[] for t in teams}
            for start,end,t,p in rows:
                if start<=a<end:on[t].append(p)
            if any(len(v)!=len(set(v)) for v in on.values()):
                raise ValueError('overlapping shifts')
            if any(sum(positions[p]=='G' for p in v)!=1 for v in on.values()):continue
            own=[p for p in on['TBL'] if positions[p]!='G']
            strength=len(own),len(on[other])-1
            if strength==(5,5):
                d=[p for p in own if positions[p]=='D']
                if len(d)!=2:continue
                groups=[('5v5 D',d),('5v5 F',[p for p in own if p not in d])]
            elif strength in [(5,4),(5,3),(4,3),(4,5),(3,5),(3,4)]:
                groups=[('PP' if strength[0]>strength[1] else 'PK',own)]
            else:continue
            for kind,ids in groups:
                key=kind,tuple(sorted(ids))
                stat=totals.setdefault(key,dict(seconds=0,shots=None,goals=None,xg=None))
                stat['seconds']+=b-a
                if events is None:continue
                # Boundary events cannot be assigned reliably during changes.
                inside=[e for e in events if e['period']==period and a<e['elapsed']<b]
                for k,accepted in [('shots',('SHOT','GOAL')),('goals',('GOAL',))]:
                    stat[k]=(stat[k] or 0)+sum(e['side'] for e in inside if e['event'] in accepted)
                if all(e.get('xg') is not None for e in events):
                    stat['xg']=(stat['xg'] or 0)+sum(e['side']*e['xg'] for e in inside)
    return totals
