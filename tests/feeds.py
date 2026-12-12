import json
from pathlib import Path
import sys
from datetime import datetime, timedelta
sys.path.insert(0,'scripts')
from update_nhl import guard
from feed_fresh import fresh

data=json.loads(Path('data/nhl.json').read_text())
checked=datetime.fromisoformat(data['schedule']['checked'])
assert not fresh(data,18,checked+timedelta(hours=1))
for k in ['schedule','players']:
    old=data[k]['data']
    guard(k,old,old)
    try:
        guard(k,old,old[1:])
    except ValueError:
        continue
    raise AssertionError(k)
print('Heartbeat and truncation checks passed')
