"""Skip an opportunistic refresh only if all component heartbeats are recent."""
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

def fresh(doc, minutes, now):
    for club in doc.get("teams", {"TBL": doc}).values():
        for key in ("players", "standings", "schedule"):
            feed = club.get(key, {})
            if feed.get("check_status") != "ok":
                return False
            age = (now - datetime.fromisoformat(feed["checked"])).total_seconds()
            if not 0 <= age < minutes*60:
                return False
    return True

if __name__ == "__main__":
    data = json.loads(Path("data", sys.argv[1]+".json").read_text())
    sys.exit(0 if fresh(data, int(sys.argv[2]), datetime.now(timezone.utc)) else 1)
