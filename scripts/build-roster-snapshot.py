"""Generate the scouting data view without changing the canonical roster declarations."""
import json
import re
from pathlib import Path

SOURCE = Path("index.html")
DEST = Path("data/roster-snapshot.json")
KEYS = {"players":"INITIAL","advanced":"ADVANCED_SNAPSHOT","sources":"ADVANCED_SOURCES",
        "possession":"POSSESSION_SNAPSHOT","supplement":"ADVANCED_SUPPLEMENT","supplementSources":"SUPPLEMENT_SOURCES"}

def main():
    text = SOURCE.read_text()
    doc = {"schema":1,"season":20262027}
    for key, name in KEYS.items():
        matches = re.findall(r"^const "+name+r"=(.*);$", text, re.M)
        if len(matches)!=1:
            raise ValueError("Missing or duplicate roster declaration: "+name)
        doc[key]=json.loads(matches[0])
    if not isinstance(doc["players"],list) or len(doc["players"])<50:
        raise ValueError("Incomplete roster snapshot")
    if len({p["name"] for p in doc["players"]})!=len(doc["players"]):
        raise ValueError("Duplicate roster names")
    value=json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n"
    if DEST.exists() and DEST.read_text()==value:
        print("Roster snapshot unchanged")
        return
    tmp=DEST.with_suffix(".tmp")
    tmp.write_text(value)
    tmp.replace(DEST)
    print("Roster snapshot",len(doc["players"]),"players",DEST.stat().st_size,"bytes")

if __name__=="__main__":
    main()
