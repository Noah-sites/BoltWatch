"""Retrospective audit only. No changes to production coefficients or locks."""
from runpy import run_path
from pathlib import Path
import json

def audit():
    m = run_path(str(Path(__file__).with_name("build-predictions.py")))
    mp = m["mp_data"]()
    model = json.loads(m["CACHE"].read_text())
    games = m["official_season"](2025)
    if sum(g["id"] in mp for g in games) < .95*len(games):
        raise ValueError("Holdout xG incomplete")
    rows, _ = m["examples"](games, mp)
    pairs = [(m["predict"](model["coefficients"], x), y) for x,y,_ in rows]
    home = model["baseline"]["calibration"][0]["forecast"]
    # Fixed 20% pull toward the training prior, evaluated on an already seen season.
    for name, series in [('frozen',pairs), ('home',[(home,y) for p,y in pairs]),
                         ('shrink',[(.8*p+.2*home,y) for p,y in pairs])]:
        out = m["metrics"](series)
        print("AUDIT", name, {k:out[k] for k in ("n","accuracy","brier","logLoss")})

if __name__ == "__main__":
    audit()
