"""Lossless, manifest-aware headshot optimization. Never remove unique source cutouts."""
from collections import defaultdict
from pathlib import Path
import hashlib
import json
import re
from PIL import Image

ROOT=Path("assets/player-headshots")
MANIFEST=ROOT/"manifest.json"
HASHED=re.compile(r"^[a-f0-9]{20}\.(?:png|webp)$")
TEXT_EXT={".html",".js",".json",".css",".py",".md",".yml",".yaml",".mjs"}
SKIP={MANIFEST,Path("assets/player-cutouts/manifest.json")}
def main():
    manifest=json.loads(MANIFEST.read_text())
    all_files=[p for p in ROOT.iterdir() if p.is_file() and p.suffix in (".png",".webp")]
    before=sum(p.stat().st_size for p in all_files)
    # Protect explicit paths in markup, source, data and docs; named NHL images
    # also remain at their original URLs because some consumers construct them.
    haystack=[]
    for p in Path(".").rglob("*"):
        if ".git" in p.parts or not p.is_file() or p in SKIP or p.suffix not in TEXT_EXT:continue
        try:haystack.append(p.read_text())
        except (OSError,UnicodeError):continue
    text="\n".join(haystack)
    protected={p for p in all_files if not HASHED.fullmatch(p.name) or p.name in text}
    groups=defaultdict(list)
    for p in all_files:groups[hashlib.sha256(p.read_bytes()).hexdigest()].append(p)
    def replace(old,new):
        for key,value in list(manifest.items()):
            if value==old.as_posix():manifest[key]=new.as_posix()
    removed=converted=0
    for group in groups.values():
        if len(group)<2:continue
        keep=sorted(group,key=lambda p:(p not in protected,p.as_posix() not in manifest.values(),p.name))[0]
        for p in group:
            if p==keep or p in protected:continue
            replace(p,keep);p.unlink();removed+=1
    # Only convert current manifest targets. Verify every RGBA pixel, including alpha.
    for p in sorted({Path(x) for x in manifest.values()}):
        if p.parent!=ROOT or not HASHED.fullmatch(p.name) or p.suffix!=".png" or p in protected or not p.is_file():continue
        dest=p.with_suffix(".webp")
        if dest.exists():continue
        try:
            with Image.open(p) as src:
                original=src.convert("RGBA")
                original.save(dest,format="WEBP",lossless=True,quality=100,method=6,exact=True)
                with Image.open(dest) as check:
                    verified=check.size==original.size and check.convert("RGBA").tobytes()==original.tobytes()
            if not verified or dest.stat().st_size>=p.stat().st_size:
                dest.unlink(missing_ok=True);continue
            replace(p,dest);p.unlink();converted+=1
        except (OSError,ValueError) as exc:
            dest.unlink(missing_ok=True);print("Retained original",p,str(exc))
    if not all(Path(x).is_file() for x in manifest.values()):
        raise ValueError("Broken portrait manifest")
    MANIFEST.write_text(json.dumps(manifest,indent=2,sort_keys=True)+"\n")
    after=sum(p.stat().st_size for p in ROOT.iterdir() if p.suffix in (".png",".webp") and p.is_file())
    print(f"PORTRAIT OPTIMIZATION: {removed} exact duplicates removed, {converted} pixel-identical WebP conversions, {before} -> {after} bytes; saved {before-after} bytes")
if __name__=="__main__":
    main()
