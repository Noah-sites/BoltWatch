import sys, runpy
from collections import defaultdict
sys.path.insert(0,'scripts')
from shift_units import units
m=runpy.run_path('scripts/build-predictions.py')
teams=m['TEAMS']
divs={team:['Atlantic','Metropolitan','Central','Pacific'][i//8] for i,team in enumerate(teams)}
divs['TBL'],divs['ANA']=divs['ANA'],divs['TBL']
sim=m['simulate']([],defaultdict(list),[0]*7,divs,.2,100)
assert abs(sum(sim['atlantic'])-1)<1e-9
assert abs(sum(sim['seeds'].values())-1)<1e-9
assert sim['seeds']['A1']==sim['division']
assert m['metrics']([(.5,1),(.5,0)])['brier']==.25
# Same-day games must not update that day's features.
games=[dict(id=i,home='A',away='B',date='2025-10-%02d'%min(6,i),h=4,a=2,final=True,end='REG') for i in range(1,8)]
examples=m['examples'](games,{})[0]
assert examples[0][0]==examples[1][0]
positions={i:'GDDCCC'[i%6] for i in range(12)}
rows=[dict(gameId=1,period=j,typeCode=517,teamAbbrev='TBL' if i<6 else 'BOS',playerId=i,startTime='00:00',endTime='20:00',duration='20:00') for i in positions for j in range(1,4)]
out=units(1,rows,positions,[dict(period=1,elapsed=100,event='GOAL',side=1,xg=.1)])
assert out['5v5 D',(1,2)]==dict(seconds=3600,shots=1,goals=1,xg=.1)
assert units(1,rows[:-3],positions)['PP',(1,2,3,4,5)]['seconds']==3600
print('Seed, chronological feature and shift fixture tests pass')
from build_units import build
sample=dict(team='TBL',situation='5on5',season='2026',games_played='5',icetime='700',goalsFor='1',goalsAgainst='0',shotsOnGoalFor='5',shotsOnGoalAgainst='3',xGoalsFor='0.4',xGoalsAgainst='0.1')
roster=[dict(id=8000000+i,pos=pos) for i,pos in enumerate('DDCCC')]
pair=dict(sample,lineId='80000008000001')
line=dict(sample,lineId='800000280000038000004')
assert len(build([pair,line],roster))==2
try:build([pair,line,line],roster)
except ValueError:pass
else:raise AssertionError('duplicate lines')
