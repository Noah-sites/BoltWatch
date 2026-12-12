"""Static regression checks for the public BoltWatch pages and generated data."""
from html.parser import HTMLParser
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit, unquote
import json
import re

ROOT=Path(".")
PAGES=["about.html","gm.html","history.html","game.html","index.html","watchlist.html","compare.html","shot-maps.html","predictions.html","teams.html","lines.html","injuries.html","cap.html","draft-capital.html","scouting.html","news.html"]
NAV=["index.html","index.html#roster","watchlist.html","compare.html","shot-maps.html","predictions.html","teams.html","lines.html","injuries.html","cap.html","draft-capital.html","scouting.html","news.html"]

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[];self.scripts=[];self.assets=[];self.nav=[];self.in_nav=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if a.get("id"):self.ids.append(a["id"])
        if tag=="nav" and "site-nav" in a.get("class","").split():self.in_nav=True
        if tag=="a" and self.in_nav:self.nav.append(a.get("href"))
        if tag=="script" and a.get("src"):self.scripts.append(a["src"]);self.assets.append(a["src"])
        if tag=="link" and a.get("rel")=="stylesheet" and a.get("href"):self.assets.append(a["href"])
        if tag=="img" and a.get("src"):self.assets.append(a["src"])
    def handle_endtag(self,tag):
        if tag=="nav":self.in_nav=False

def check(ok,message):
    if not ok:raise AssertionError(message)

def main():
    for file in PAGES:
        raw=Path(file).read_text()
        p=Page();p.feed(raw)
        duplicates=[k for k,v in Counter(p.ids).items() if v>1]
        check(not duplicates,f"{file}: duplicate IDs {duplicates}")
        check(p.nav==NAV,f"{file}: navigation mismatch {p.nav}")
        for value in p.assets:
            u=urlsplit(value)
            if not u.scheme and not u.netloc and u.path:
                check(Path(unquote(u.path)).is_file(),f"{file}: missing local asset {value}")
        scripts=[urlsplit(s).path for s in p.scripts]
        consumers={"scripts/nhl-feed.js","scripts/player-analytics.js","scripts/performance-chart.js","scripts/trends.js","scripts/scouting.js","scripts/compare.js","scripts/shot-maps.js","scripts/predictions.js","scripts/draft-capital.js","scripts/opponent-scouting.js","scripts/franchise-history.js"}
        if consumers.intersection(scripts):
            check("scripts/data-loader.js" in scripts,f"{file}: shared data loader missing")
            check(all(scripts.index("scripts/data-loader.js")<scripts.index(x) for x in consumers.intersection(scripts)),f"{file}: shared data loader order")
        if file=="index.html":
            order=["scripts/players.js","scripts/player-analytics.js","scripts/player-career.js","scripts/player-profile.js","scripts/player-runtime.js"]
            check([scripts.index(x) for x in order]==sorted(scripts.index(x) for x in order),"Player script order")
            check(raw.count('id="bw-home-prediction"')==1 and "bw-h-forecast-panel" in raw,"Forecast placement")
    for name in ("player-headshots","player-cutouts"):
        manifest=json.loads(Path("assets",name,"manifest.json").read_text())
        check(all(Path(v).is_file() for v in manifest.values()),f"{name}: missing manifest target")
    index=Path("index.html").read_text()
    doc=json.loads(Path("data/roster-snapshot.json").read_text())
    keys={"players":"INITIAL","advanced":"ADVANCED_SNAPSHOT","sources":"ADVANCED_SOURCES","possession":"POSSESSION_SNAPSHOT","supplement":"ADVANCED_SUPPLEMENT","supplementSources":"SUPPLEMENT_SOURCES"}
    for key,name in keys.items():
        vals=re.findall(r"^const "+name+r"=(.*);$",index,re.M)
        check(len(vals)==1,f"Missing/duplicate canonical roster declaration {name}")
        check(json.loads(vals[0])==doc[key],f"Generated roster snapshot mismatch {name}")
    shot=json.loads(Path("data/shot-maps.json").read_text())
    check(all(r[0] in [int(k) for k in shot["games"]] for r in shot["shots"]),"Shot game references")
    pred=json.loads(Path("data/predictions.json").read_text())
    from datetime import datetime
    parse=lambda x:datetime.fromisoformat(x.replace("Z","+00:00"))
    check(all(parse(x["recorded"])<parse(x["start"]) and 0<=x["probability"]<=1 for x in pred["archive"].values()),"Invalid archived predictions")
    check(pred["playoffs"]["cup"]<=pred["playoffs"]["final"]<=pred["playoffs"]["playoffs"],"Inconsistent playoff probabilities")
    archive=ROOT/"data/franchise-history.json"
    if archive.exists():
        history=json.loads(archive.read_text())
        years=[s["year"] for s in history["seasons"]]
        check(len(years)==len(set(years)) and 2004 not in years,"Invalid history season coverage")
        for meta in history["seasons"]:
            season=json.loads((ROOT/"data"/f"history-{meta['year']}.json").read_text())
            check(season["summary"]==meta,"Historical summary mismatch")
            reg=[g for g in season["games"] if g[2]==2]
            check(len(reg)==meta["gp"] and sum(g[5]>g[6] for g in reg)==meta["w"],"Historical game count mismatch")
            check(len({p["id"] for p in season["players"]})==len(season["players"]),"Duplicate historical player")
            check(sum(p.get("w",0) for p in season["players"] if p["pos"]=="G")==meta["w"],"Historical goalie wins mismatch")
    print(f"STATIC AUDIT PASS: {len(PAGES)} pages, navigation, unique IDs, local assets, script order, portrait manifests, roster snapshot, shot and forecast integrity.")
if __name__=="__main__":
    main()

if __name__=="__main__":
    import xml.etree.ElementTree as ET
    urls=[x.text for x in ET.parse("sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert len(urls)==len(set(urls))
    for f in PAGES:
        page=Path(f).read_text()
        for tag in ('name="description"', 'rel="canonical"', 'property="og:image"', 'class="bw-skip"', 'class="bw-independent"'):
            check(page.count(tag)==1, f+' missing or duplicate '+tag)
        if f not in ['watchlist.html','gm.html']:
            check(re.search(r'rel="canonical" href="([^"]+)"',page)[1] in urls, f+' missing from sitemap')
    if Path("data/units.json").exists():
        players={p['id']:p['pos'] for p in json.loads(Path('data/nhl.json').read_text())['players']['data']}
        units=json.loads(Path("data/units.json").read_text())['units']
        for u in units:
            assert len(set(u['ids']))==len(u['ids']) and all(players[i] in ({'D'} if len(u['ids'])==2 else {'F','C','LW','RW'}) for i in u['ids'])
            assert 0<u['seconds']<=u['gp']*3600
    print("Metadata, sitemap and shared ice integrity passed")
