"""Cache the actual affiliate crests as transparent PNGs for the schedule."""
from pathlib import Path
from io import BytesIO
from urllib.request import Request, urlopen
from PIL import Image, ImageDraw
sources = {"SYR":"https://r2.thesportsdb.com/images/media/team/badge/q9xy2a1582218468.png","ORL":"https://assets.leaguestat.com/echl/logos/61.png"}
out = Path("assets/team-logos")
out.mkdir(parents=True, exist_ok=True)
for code, url in sources.items():
    req = Request(url, headers={"User-Agent":"Mozilla/5.0", "Accept":"image/png,image/*"})
    with urlopen(req, timeout=25) as res:
        im = Image.open(BytesIO(res.read())).convert("RGBA")
    assert min(im.size) >= 48, (code, im.size)
    if im.getchannel("A").getextrema()[0] == 255:
        # Remove only edge-connected white background; retain interior white artwork.
        padded = Image.new("RGBA", (im.width+2, im.height+2), (255,255,255,255))
        padded.paste(im,(1,1))
        ImageDraw.floodfill(padded,(0,0),(0,0,0,0),thresh=22)
        im = padded.crop((1,1,im.width+1,im.height+1))
    alpha = im.getchannel("A")
    assert alpha.getextrema()[0] == 0 and alpha.getextrema()[1] > 200, (code,"not transparent")
    bbox = alpha.getbbox()
    assert bbox, code
    im = im.crop(bbox)
    im.thumbnail((128,128),Image.Resampling.LANCZOS)
    im.save(out/(code+".png"), optimize=True)
    print(code, im.size, "verified transparent PNG")
