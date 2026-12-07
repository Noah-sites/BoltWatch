"""Generate transparent PNGs from BoltWatch's existing attributed portrait URLs."""
import hashlib
import io
import json
import os
import re
from pathlib import Path

import requests
from PIL import Image, ImageOps, ImageDraw, ImageChops
from rembg import new_session, remove

ROOT = Path("assets/player-cutouts")
ROOT.mkdir(parents=True, exist_ok=True)
manifest_path = ROOT / "manifest.json"
manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
source = Path("data/scouting-photos.js").read_text()
photos = json.loads(re.search(r"const PLAYER_PHOTOS=(\{[\s\S]*?\});", source).group(1))
# Current NHL photos must be real, current-season Tampa Bay roster portraits.
# Never publish an old-team image or a grayscale placeholder as a current mug.
current_nhl = {p["name"]: p["id"] for p in json.loads(Path("data/nhl.json").read_text())["players"]["data"]
               if isinstance(p.get("id"), int)}
for name, player_id in current_nhl.items():
    photos[name] = [f"https://assets.nhle.com/mugs/nhl/20262027/TBL/{player_id}.png",
                    f"https://www.nhl.com/player/{player_id}", "NHL · Tampa Bay 2026–27", "nhl"]

# Discover new affiliate players from verified HockeyTech IDs without replacing
# curated or audited portraits. Missing/invalid images retain initials.
affiliates = json.loads(Path("data/affiliates.json").read_text()).get("teams", {})
for code, league in (("SYR", "ahl"), ("ORL", "echl")):
    for player in affiliates.get(code, {}).get("players", {}).get("data", []):
        name, pid = player.get("name"), player.get("id")
        if not isinstance(name, str) or not name.strip() or type(pid) is not int or pid <= 0 or name in photos:
            continue
        primary = f"https://assets.leaguestat.com/{league}/240x240/{pid}.jpg"
        alternate = f"https://assets.leaguestat.com/{league}/60x60/{pid}.jpg"
        credit = f"https://theahl.com/stats/player/{pid}" if league == "ahl" else "https://echl.com/stats/players"
        photos[name] = [primary, credit, league.upper() + " · league roster portrait", "portrait", alternate]

def is_current_hockey_portrait(im):
    # Reject NHL's grayscale silhouette and images without a visible blue jersey.
    # The official TBL seasonal URL is the only accepted source.
    sample = im.convert("RGBA")
    bounds = sample.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not bounds:
        return False
    sample = sample.crop(bounds)
    lower = sample.crop((0, int(sample.height * 0.72), sample.width, sample.height))
    pixels = [(r,g,b) for r,g,b,a in lower.getdata() if a >= 128]
    if not pixels:
        return False
    blue = sum(b > r * 1.16 and b > g * 1.06 and b-r >= 18 for r,g,b in pixels)
    return blue / len(pixels) >= 0.055

session = requests.Session()
session.headers.update({"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"})
model = None
success, failures = 0, []
for name, photo in photos.items():
    if name == "Oleg Kulebiakin":
        # Approved supplied image already has clean alpha and framing. Use directly.
        continue
    if photo[3] not in ("portrait", "nhl"):
        failures.append(name + " (not a headshot source)")
        continue
    urls = list(dict.fromkeys(u for u in [photo[0], photo[4] if len(photo)>4 else ""] if u.startswith("https://")))
    key = hashlib.sha256((name + "|" + "|".join(urls) + ("|strict-tbl-v1" if name in current_nhl else "") + ("|harvey-mask-v1" if name == "Jack Harvey" else "")).encode()).hexdigest()[:20]
    path = ROOT / (key + ".png")
    if not path.exists():
        result = None
        for url in urls:
            try:
                with session.get(url, timeout=(8, 25), stream=True, headers={"Referer": photo[1]}) as response:
                    response.raise_for_status()
                    if "text/html" in response.headers.get("Content-Type","").lower():
                        continue
                    data = bytearray()
                    for chunk in response.iter_content(65536):
                        data.extend(chunk)
                        if len(data)>12*1024*1024:
                            raise ValueError("Oversized source")
                with Image.open(io.BytesIO(data)) as im:
                    im = ImageOps.exif_transpose(im).convert("RGBA")
                    if name == "Max Vilén" and "vilen-webarticle-news2" in url:
                        im = im.crop((int(im.width*0.56), 0, im.width, int(im.height*0.92)))
                    im.thumbnail((480,480))
                    lo, hi = im.getchannel("A").getextrema()
                    if hi == 0:
                        continue
                    if lo < 32 and hi > 230:
                        out = im
                    else:
                        if model is None:
                            model = new_session("u2net")
                        out = remove(im, session=model).convert("RGBA")
                    if name == "Jack Harvey":
                        # The BU studio portrait has white clothing against a white
                        # backdrop. Preserve the actual jersey below the neckline.
                        # Coordinates traced conservatively on the 180x270 roster crop.
                        # Supersampling keeps the manually restored edge antialiased.
                        w, h = im.size
                        mask = Image.new("L", (w*4, h*4), 0)
                        points = [(0,181),(24,170),(42,160),(53,158),(66,175),
                                  (89,181),(110,175),(129,158),(141,159),
                                  (160,170),(180,180),(180,270),(0,270)]
                        ImageDraw.Draw(mask).polygon(
                            [(round(x*w*4/180),round(y*h*4/270)) for x,y in points],
                            fill=255)
                        mask = mask.resize(im.size, Image.Resampling.LANCZOS)
                        # Recover original RGB rather than the partly erased output.
                        restored_alpha = ImageChops.lighter(out.getchannel("A"), mask)
                        out = im.copy()
                        out.putalpha(restored_alpha)
                    alpha = out.getchannel("A")
                    solid = sum(alpha.histogram()[128:]) / (out.width * out.height)
                    if not 0.06 < solid < 0.99:
                        continue
                    if name in current_nhl and not is_current_hockey_portrait(out):
                        print(f"{name}: rejected placeholder or non-Lightning jersey", flush=True)
                        continue
                    out.thumbnail((320,320))
                    result = out
                    break
            except Exception as exc:
                print(f"{name}: source unavailable ({type(exc).__name__})", flush=True)
        if result is None:
            failures.append(name)
            if name in current_nhl:
                for url in urls:
                    manifest.pop(url, None)
                (Path("assets/player-headshots") / f"nhl-20262027-{current_nhl[name]}.png").unlink(missing_ok=True)
            continue
        result.save(path, optimize=True)
    for url in list(dict.fromkeys(urls + photo[5:])):
        manifest[url] = path.as_posix()
    success += 1

# Retain earlier usable files when a new source is temporarily unavailable.
manifest = {url: path for url,path in manifest.items() if Path(path).is_file()}
manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
print(f"Transparent portraits: {success}/{len(photos)}; unavailable: {', '.join(failures)}")
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
        f.write(f"## Player cutouts\nGenerated or cached: {success}/{len(photos)}\n\nUnavailable: {', '.join(failures) or 'None'}\n")

# Normalize actual portraits without manufacturing facial features or using action photos.
HEAD = Path("assets/player-headshots")
HEAD.mkdir(parents=True, exist_ok=True)
head_manifest = {}
for name, photo in photos.items():
    if name == "Oleg Kulebiakin":
        # Approved supplied image already has clean alpha and framing. Use directly.
        continue
    if photo[3] not in ("portrait", "nhl"):
        continue
    path_str = manifest.get(photo[0]) or (manifest.get(photo[4]) if len(photo)>4 else None)
    if not path_str or not Path(path_str).is_file():
        continue
    path = Path(path_str)
    with Image.open(path) as src:
        im = src.convert("RGBA")
        if name in current_nhl and not is_current_hockey_portrait(im):
            (HEAD / f"nhl-20262027-{current_nhl[name]}.png").unlink(missing_ok=True)
            continue
        bounds = im.getchannel("A").point(lambda a: 255 if a >= 32 else 0).getbbox()
        if not bounds:
            continue
        im = im.crop(bounds)
        # Use visual-review overrides for waist-up poses, preserving the head and
        # upper jersey rather than squeezing the entire torso into a tiny tile.
        torso_crop = {"Benjamin Rautiainen": 0.60, "Caleb Heil": 0.62,
                      "Aiden Foster": 0.54, "Holden Wale": 0.70,
                      "Kristóf Papp": 0.66}
        if name in torso_crop:
            im = im.crop((0, 0, im.width, max(1, round(im.height * torso_crop[name]))))
        if name == "Aiden Foster":
            # The cropped original is wider than it is tall; otherwise the
            # width constraint shrinks his head. Center-crop shoulder edges
            # to match the reference NHL head-and-shoulders proportions.
            width = min(im.width, max(1, round(im.height * 304 / 272)))
            left = (im.width - width) // 2
            im = im.crop((left, 0, left + width, im.height))
        # Pillow.thumbnail never enlarges a small image; resize explicitly.
        # Tight face-only source images cannot acquire shoulders by resizing.
        tight = {"Max Vilén", "Oleg Kulebiakin", "Jack Pridham",
                 "Hagen Burrows", "Everett Baldwin", "Ethan Hay"}
        low_res = min(im.size) < 100
        target_h = 220 if low_res or name in tight else 272
        if low_res and name in {"Ethan Szmagaj", "Nathan Dunkley", "Aaron Luchuk", "Luciano Wilson"}:
            target_h = 260
        # Match the reference head-and-shoulders scale for these audited sources.
        target_h = {"Aiden Foster": 272, "Kristóf Papp": 265,
                    "Joona Saarelainen": 272, "Jack Harvey": 272,
                    "Oleg Kulebiakin": 272}.get(name, target_h)
        if name == "Joona Saarelainen":
            target_h = 272
        scale = min(304 / im.width, target_h / im.height)
        im = im.resize((max(1, round(im.width * scale)),
                        max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (320, 320))
        canvas.alpha_composite(im, ((320-im.width)//2, 320-im.height))
        # Version the rendered asset, so browsers cannot keep the old tiny image.
        dest = HEAD / (hashlib.sha256((path.stem + ("|foster-framing-v4" if name == "Aiden Foster" else "|framing-v3" if name in {"Aiden Foster", "Kristóf Papp", "Ethan Szmagaj", "Nathan Dunkley", "Aaron Luchuk", "Luciano Wilson", "Oleg Kulebiakin"} else "|framing-v2")).encode()).hexdigest()[:20] + ".png")
        if name in current_nhl:
            dest = HEAD / f"nhl-20262027-{current_nhl[name]}.png"
        canvas.save(dest, optimize=True)
    for url in photo[:1] + photo[4:5]:
        head_manifest[url] = dest.as_posix()
(HEAD / "manifest.json").write_text(json.dumps(head_manifest, indent=2, sort_keys=True) + "\n")
print(f"Standardized headshots: {len(set(head_manifest.values()))}")
