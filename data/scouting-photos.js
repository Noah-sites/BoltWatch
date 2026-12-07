/* Shared photo map: [primary image, source page, credit, crop, optional alternate image].
   NHL and HockeyTech IDs come from the published team feeds; individual portraits from named roster sources.
   League assets may be unavailable for individual IDs; renderers retain initials in that case. */
const PLAYER_PHOTOS={
  "Aaron Luchuk": [
    "https://assets.leaguestat.com/echl/60x60/7725.jpg",
    "https://echl.com/players/7725/aaron-luchuk",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/7725.jpg"
  ],
  "Aiden Foster": [
    "https://assets.leaguestat.com/whl/240x240/29470.jpg",
    "https://chl.ca/whl-wheatkings/stats",
    "WHL",
    "portrait",
    "https://assets.leaguestat.com/whl/60x60/29470.jpg"
  ],
  "Andrei Vasilevskiy": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8476883.png",
    "https://www.nhl.com/player/8476883",
    "NHL (2025–26 portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8476883.png"
  ],
  "Andrew Bruder": [
    "https://assets.leaguestat.com/echl/60x60/10774.jpg",
    "https://echl.com/players/10774/andrew-bruder",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10774.jpg"
  ],
  "Anthony Cirelli": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8478519.png",
    "https://www.nhl.com/player/8478519",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8478519.png"
  ],
  "Benjamin Rautiainen": [
    "https://liiga-backend-prod.s3.eu-north-1.amazonaws.com/2027/362185137%3Atappara/33490124.png",
    "https://www.tappara.fi/fi-fi/article/pelaaja/78-benjamin-rautiainen/5611/",
    "Tappara / Liiga",
    "portrait",
    "https://www.sjry.fi/media/filer_public_thumbnails/filer_public/e2/e6/e2e6ce41-6d1f-4c9c-8bba-b4b150982ccf/sjry-saitti_rautiainen.jpg__1000x1000_q85_crop_subsampling-2_upscale.jpg",
    "https://www.sjry.fi/media/filer_public_thumbnails/filer_public/e2/e6/e2e6ce41-6d1f-4c9c-8bba-b4b150982ccf/sjry-saitti_rautiainen.jpg__1000x1000_q85_crop_subsampling-2_upscale.jpg"
  ],
  "Brandon Hagel": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8479542.png",
    "https://www.nhl.com/player/8479542",
    "NHL (2025–26 portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8479542.png"
  ],
  "Brandon Saigeon": [
    "https://assets.leaguestat.com/echl/60x60/8284.jpg",
    "https://echl.com/players/8284/brandon-saigeon",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/8284.jpg"
  ],
  "Brayden Point": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8478010.png",
    "https://www.nhl.com/player/8478010",
    "NHL (2025–26 portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8478010.png"
  ],
  "Brendan Furry": [
    "https://assets.leaguestat.com/ahl/240x240/9693.jpg",
    "https://theahl.com/stats/player/9693",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9693.jpg"
  ],
  "Brendan Harris": [
    "https://assets.leaguestat.com/echl/60x60/8692.jpg",
    "https://echl.com/players/8692/brendan-harris",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/8692.jpg"
  ],
  "Brennan Saulnier": [
    "https://assets.leaguestat.com/echl/60x60/7432.jpg",
    "https://echl.com/players/7432/brennan-saulnier",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/7432.jpg"
  ],
  "Caleb Heil": [
    "https://assets.ngin.com/attachments/profiles/c771-215815789/HEIL_CALEB.JPG",
    "https://teamusa.usahockey.com/worldjuniors2026-calebheil",
    "USA Hockey",
    "portrait"
  ],
  "Charle-Edouard D'Astous": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8480426.png",
    "https://www.nhl.com/player/8480426",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8480426.png"
  ],
  "Clark Bishop": [
    "https://assets.leaguestat.com/ahl/240x240/6453.jpg",
    "https://theahl.com/stats/player/6453",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/6453.jpg"
  ],
  "Colton Kammerer": [
    "https://assets.leaguestat.com/echl/60x60/11416.jpg",
    "https://echl.com/players/11416/colton-kammerer",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11416.jpg"
  ],
  "Connor Eddy": [
    "https://assets.leaguestat.com/echl/60x60/11309.jpg",
    "https://echl.com/players/11309/connor-eddy",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11309.jpg"
  ],
  "Connor Kurth": [
    "https://assets.leaguestat.com/ahl/240x240/10565.jpg",
    "https://theahl.com/stats/player/10565",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11078.jpg"
  ],
  "Conor Geekie": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8483447.png",
    "https://www.nhl.com/player/8483447",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8483447.png"
  ],
  "Cooper Flinton": [
    "https://assets.leaguestat.com/ahl/240x240/10526.jpg",
    "https://theahl.com/stats/player/10526",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11149.jpg"
  ],
  "Cooper Soller": [
    "https://sfstampede.com/images/2026/9/25/Soller.png?quality=90&width=80",
    "https://sfstampede.com/sports/mhockey/roster?view=3",
    "Sioux Falls Stampede",
    "portrait",
    "https://files.eliteprospects.com/layout/players/14-soller%2C-cooper-%2868%29-ep.jpg"
  ],
  "Daniel Laatsch": [
    "https://assets.leaguestat.com/echl/60x60/10983.jpg",
    "https://echl.com/players/10983/daniel-laatsch",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10983.jpg"
  ],
  "Daniil Pylenkov": [
    "https://www.dynamo.ru/data/players/zS50cutg2llTY6iD1SzS.png",
    "https://www.dynamo.ru/player/45-pylenkov",
    "Dynamo Moscow",
    "portrait",
    "https://cms-cdn-rg-prod-bemymedia-com.s3.us-east-2.amazonaws.com/znd_ae9ec1d682.jpg",
    "https://img.khl.ru/teamplayers/12911/26646/320.jpg"
  ],
  "Dennis Hildeby": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8483710.png",
    "https://www.nhl.com/player/8483710",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8483710.png"
  ],
  "Dominic James": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8483752.png",
    "https://www.nhl.com/player/8483752",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8483752.png"
  ],
  "Dylan Duke": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8482663.png",
    "https://www.nhl.com/player/8482663",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8482663.png"
  ],
  "Dyllan Gill": [
    "https://assets.leaguestat.com/ahl/240x240/10393.jpg",
    "https://theahl.com/stats/player/10393",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11047.jpg"
  ],
  "Elliot Desnoyers": [
    "https://assets.leaguestat.com/ahl/240x240/9381.jpg",
    "https://theahl.com/stats/player/9381",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9381.jpg"
  ],
  "Emil Lilleberg": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8482929.png",
    "https://www.nhl.com/player/8482929",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8482929.png"
  ],
  "Erik Cernak": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8478416.png",
    "https://www.nhl.com/player/8478416",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8478416.png"
  ],
  "Ethan Czata": [
    "https://assets.leaguestat.com/ohl/240x240/8964.jpg",
    "https://chl.ca/ohl-storm/players/8964/game_by_game/",
    "OHL",
    "portrait",
    "https://assets.leaguestat.com/ohl/60x60/8964.jpg"
  ],
  "Ethan Gauthier": [
    "https://assets.leaguestat.com/ahl/240x240/10607.jpg",
    "https://theahl.com/stats/player/10607",
    "AHL",
    "portrait",
    "https://images.sidearmdev.com/convert?type=webp&url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fsyracusecrunch.com%2Fimages%2F2025%2F10%2F10%2FGauthier_Ethan.jpg"
  ],
  "Ethan Hay": [
    "https://www.collegehockeynews.com/images/hs/team/030/061794_ethan_hay.jpg",
    "https://collegehockeyinc.com/players/career/61794",
    "College Hockey News",
    "portrait"
  ],
  "Ethan Szmagaj": [
    "https://assets.leaguestat.com/echl/60x60/10797.jpg",
    "https://echl.com/players/10797/ethan-szmagaj",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10797.jpg"
  ],
  "Everett Baldwin": [
    "https://www.collegehockeynews.com/images/hs/team/046/060514_everett_baldwin.jpg",
    "https://collegehockeyinc.com/players/career/60514",
    "College Hockey News",
    "portrait"
  ],
  "Gabriel Szturc": [
    "https://assets.leaguestat.com/ahl/240x240/9901.jpg",
    "https://theahl.com/stats/player/9901",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9901.jpg"
  ],
  "Gage Goncalves": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8482201.png",
    "https://www.nhl.com/player/8482201",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8482201.png"
  ],
  "Grant Spada": [
    "https://assets.leaguestat.com/ohl/240x240/9063.jpg",
    "https://chl.ca/ohl-67s/players/9063/game_by_game/",
    "OHL",
    "portrait",
    "https://assets.leaguestat.com/ohl/60x60/9063.jpg"
  ],
  "Hagen Burrows": [
    "https://www.collegehockeynews.com/images/hs/team/043/059909_hagen_burrows.jpg",
    "https://collegehockeyinc.com/players/career/59909",
    "College Hockey News",
    "portrait"
  ],
  "Harrison Meneghin": [
    "https://assets.leaguestat.com/echl/60x60/11079.jpg",
    "https://echl.com/players/11079/harrison-meneghin",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11079.jpg"
  ],
  "Holden Wale": [
    "https://assets.leaguestat.com/echl/60x60/10573.jpg",
    "https://echl.com/players/10573/holden-wale",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10573.jpg"
  ],
  "Hugo Alnefelt": [
    "https://ingoalmag.com/wp-content/uploads/2026/04/hugo-alnefelt-mug.webp",
    "https://ingoalmag.com/goaltenders/hugo-alnefelt/",
    "NHL / InGoal Magazine",
    "nhl"
  ],
  "Ilya Mikheyev": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8481624.png",
    "https://www.nhl.com/player/8481624",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8481624.png"
  ],
  "J.J. Moser": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8482655.png",
    "https://www.nhl.com/player/8482655",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8482655.png"
  ],
  "Jack Dougherty": [
    "https://assets.leaguestat.com/echl/60x60/9581.jpg",
    "https://echl.com/players/9581/jack-dougherty",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/9581.jpg"
  ],
  "Jack Harvey": [
    "https://images.sidearmdev.com/crop?height=270&type=webp&url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fgoterriers.com%2Fimages%2F2026%2F9%2F24%2F12_HARVEY_MIH_MEDIADAY26_WHITE_127.jpg&width=180",
    "https://goterriers.com/sports/mens-ice-hockey/roster/jack-harvey/27802",
    "Boston University Athletics",
    "portrait"
  ],
  "Jack Pridham": [
    "https://www.collegehockeynews.com/images/hs/team/020/128384_jack_pridham.jpg",
    "https://denverpioneers.com/sports/mens-ice-hockey/roster/jack-pridham/6504",
    "Denver Athletics / College Hockey News",
    "portrait"
  ],
  "Jake Guentzel": [
    "https://a.espncdn.com/i/headshots/nhl/players/full/3042083.png",
    "https://www.espn.com/nhl/player/_/id/3042083",
    "ESPN",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8477404.png"
  ],
  "Jakob Pelletier": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8481592.png",
    "https://www.nhl.com/player/8481592",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8481592.png"
  ],
  "Jan Golicic": [
    "https://www.eishockey.info/photos/20251001-Jan-Golicic-Tampa-Bay-Lightning-460-NHL-Media.jpg",
    "https://www.eishockey.info/eishockey/jan-golicic/spieler/21429",
    "NHL Media / Eishockey.info",
    "portrait"
  ],
  "Jansen Harkins": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8478424.png",
    "https://www.nhl.com/player/8478424",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8478424.png"
  ],
  "Jarod Crespo": [
    "https://assets.leaguestat.com/echl/60x60/11411.jpg",
    "https://echl.com/players/11411/jarod-crespo",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11411.jpg"
  ],
  "Jarred Tinordi": [
    "https://assets.leaguestat.com/ahl/240x240/4666.jpg",
    "https://theahl.com/stats/player/4666",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/4666.jpg"
  ],
  "Jayson Shaugabay": [
    "https://images.sidearmdev.com/convert?type=webp&url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fumd.sidearmsports.com%2Fimages%2F2025%2F9%2F5%2FJayson_Shaugabay.png",
    "https://umdbulldogs.com/sports/mens-ice-hockey/roster/jayson-shaugabay/8289",
    "UMD Athletics",
    "portrait"
  ],
  "Jeffrey Viel": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8479705.png",
    "https://www.nhl.com/player/8479705",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8479705.png"
  ],
  "Joe Connor": [
    "https://www.collegehockeynews.com/images/hs/team/041/059224_joe_connor.jpg",
    "https://collegehockeyinc.com/players/career/59224",
    "College Hockey News",
    "portrait"
  ],
  "John Carlson": [
    "https://a.espncdn.com/i/headshots/nhl/players/full/5118.png",
    "https://www.espn.com/nhl/player/_/id/5118",
    "ESPN",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8474590.png"
  ],
  "John Parker-Jones": [
    "https://assets.leaguestat.com/echl/60x60/9449.jpg",
    "https://echl.com/players/9449/john-parker-jones",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/9449.jpg"
  ],
  "Joona Saarelainen": [
    "https://dmo80yt5fpxz.cloudfront.net/players/medium/12-saarelainen%2C-joona-%2871%29-ep.webp",
    "https://www.eliteprospects.com/player/785788/joona-saarelainen",
    "Elite Prospects / Dan Hickling",
    "action",
    "https://pbs.twimg.com/media/GoVrpkdWYAAE-wy.jpg",
    "https://www.leijonat.fi/images/FIN12_Saarelainen_Joona_010.jpg"
  ],
  "Kade Landry": [
    "https://assets.leaguestat.com/echl/60x60/10594.jpg",
    "https://echl.com/players/10594/kade-landry",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10594.jpg"
  ],
  "Kaden Pitre": [
    "https://www.collegehockeynews.com/images/hs/team/060/128330_kaden_pitre.jpg",
    "https://collegehockeyinc.com/players/career/128330",
    "College Hockey News",
    "portrait"
  ],
  "Keegan McMullen": [
    "https://assets.leaguestat.com/echl/60x60/11344.jpg",
    "https://echl.com/players/11344/keegan-mcmullen",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11344.jpg"
  ],
  "Klavs Veinbergs": [
    "https://images.sidearmdev.com/convert?type=webp&url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fcctigers.com%2Fimages%2F2025%2F8%2F28%2FWeb_Veinbergs__Klavs.jpg",
    "https://cctigers.com/sports/mens-ice-hockey/roster/klavs-veinbergs/8269",
    "Colorado College Athletics",
    "portrait"
  ],
  "Kobe Walker": [
    "https://assets.leaguestat.com/echl/60x60/10176.jpg",
    "https://echl.com/players/10176/kobe-walker",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10176.jpg"
  ],
  "Kristóf Papp": [
    "https://assets.leaguestat.com/echl/60x60/10689.jpg",
    "https://echl.com/players/10689/kristof-papp",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10689.jpg"
  ],
  "Liam Valente": [
    "https://assets.leaguestat.com/echl/60x60/11631.jpg",
    "https://echl.com/players/11631/liam-valente",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11631.jpg"
  ],
  "Lucas Mercuri": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8482518.png",
    "https://www.nhl.com/player/8482518",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8482518.png"
  ],
  "Luciano Wilson": [
    "https://assets.leaguestat.com/echl/60x60/11265.jpg",
    "https://echl.com/players/11265/luciano-wilson",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11265.jpg"
  ],
  "Lukas Sillinger": [
    "https://assets.leaguestat.com/echl/60x60/11197.jpg",
    "https://echl.com/players/11197/lukas-sillinger",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11197.jpg"
  ],
  "Mads Søgaard": [
    "https://assets.leaguestat.com/ahl/240x240/7785.jpg",
    "https://theahl.com/stats/player/7785",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/7785.jpg"
  ],
  "Marco Mignosa": [
    "https://www.collegehockeynews.com/images/hs/team/060/128329_marco_mignosa.jpg",
    "https://collegehockeyinc.com/players/career/128329",
    "College Hockey News",
    "portrait"
  ],
  "Massimo Lombardi": [
    "https://assets.leaguestat.com/echl/60x60/11310.jpg",
    "https://echl.com/players/11310/massimo-lombardi",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11310.jpg"
  ],
  "Matteo Pietroniro": [
    "https://assets.leaguestat.com/ahl/240x240/8884.jpg",
    "https://theahl.com/stats/player/8884",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/8884.jpg"
  ],
  "Max Crozier": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8481719.png",
    "https://www.nhl.com/player/8481719",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8481719.png"
  ],
  "Max Vilén": [
    "https://assets.leaguestat.com/lhjmq/240x240/23761.jpg",
    "https://chl.ca/lhjmq-wildcats/roster/",
    "QMJHL / Moncton Wildcats",
    "portrait",
    "https://media.chl.ca/wp-content/uploads/sites/3/2026/10/05180352/vilen-webarticle-news2.jpg",
    "https://dmo80yt5fpxz.cloudfront.net/players/medium/23-vilen-max-5-ep.webp"
  ],
  "Maxim Groshev": [
    "https://assets.leaguestat.com/ahl/240x240/9896.jpg",
    "https://theahl.com/stats/player/9896",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9896.jpg"
  ],
  "Maxim Strbak": [
    "https://assets.leaguestat.com/echl/60x60/11627.jpg",
    "https://echl.com/players/11627/maxim-strbak",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11627.jpg"
  ],
  "Michael Callahan": [
    "https://assets.leaguestat.com/ahl/240x240/9032.jpg",
    "https://theahl.com/stats/player/9032",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9032.jpg"
  ],
  "Mikhail Shalagin": [
    "https://files.eliteprospects.com/layout/players/5733b1b65f30033a0c9d190e2666ff38-cropped.jpeg",
    "https://www.eliteprospects.com/player/340214/mikhail-shalagin",
    "Elite Prospects (archival portrait)",
    "portrait",
    "https://img.khl.ru/teamplayers/15535/24806/320.jpg",
    "https://img.khl.ru/teamplayers/15535/24806/320.jpg"
  ],
  "Milo Roelens": [
    "https://assets.leaguestat.com/ahl/240x240/10165.jpg",
    "https://theahl.com/stats/player/10165",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10669.jpg"
  ],
  "Morgan Anderberg": [
    "https://dmo80yt5fpxz.cloudfront.net/players/medium/bb250925jo077.webp",
    "https://www.eliteprospects.com/player/855448/morgan-anderberg",
    "Elite Prospects / Bildbyrån",
    "action"
  ],
  "Nathan Dunkley": [
    "https://assets.leaguestat.com/echl/60x60/10716.jpg",
    "https://echl.com/players/10716/nathan-dunkley",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10716.jpg"
  ],
  "Nick Abruzzese": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8481720.png",
    "https://www.nhl.com/player/8481720",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8481720.png"
  ],
  "Nikita Kucherov": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8476453.png",
    "https://www.nhl.com/player/8476453",
    "NHL (2025–26 portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8476453.png"
  ],
  "Noah Steen": [
    "https://assets.leaguestat.com/ahl/240x240/11025.jpg",
    "https://theahl.com/stats/player/11025",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/11025.jpg"
  ],
  "Oleg Kulebiakin": [
    "https://assets.leaguestat.com/lhjmq/240x240/23745.jpg",
    "https://chl.ca/lhjmq-mooseheads/players/23745",
    "QMJHL",
    "portrait",
    "https://www.surlabande.com/media/d8f9403eb5854f20850406662bce18ee.webp"
  ],
  "Olivier Rodrigue": [
    "https://assets.leaguestat.com/ahl/240x240/8484.jpg",
    "https://theahl.com/stats/player/8484",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/8484.jpg"
  ],
  "Pontus Holmberg": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8480995.png",
    "https://www.nhl.com/player/8480995",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8480995.png"
  ],
  "Roman Luttsev": [
    "https://img.khl.ru/teamplayers/15522/42067/320.jpg",
    "https://www.vhlru.ru/en/players/42067/games/",
    "VHL",
    "portrait",
    "https://img.khl.ru/teamplayers/15522/42067/320.jpg?portrait=1",
    "https://img.khl.ru/teamplayers/15522/42067/320.jpg"
  ],
  "Ryan Bednard": [
    "https://assets.leaguestat.com/echl/60x60/8222.jpg",
    "https://echl.com/players/8222/ryan-bednard",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/8222.jpg"
  ],
  "Ryan McDonagh": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8474151.png",
    "https://www.nhl.com/player/8474151",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8474151.png"
  ],
  "Sam O'Reilly": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8484770.png",
    "https://www.nhl.com/player/8484770",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8484770.png"
  ],
  "Scott Ratzlaff": [
    "https://assets.leaguestat.com/echl/60x60/11084.jpg",
    "https://echl.com/players/11084/scott-ratzlaff",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/11084.jpg"
  ],
  "Scott Sabourin": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8477149.png",
    "https://www.nhl.com/player/8477149",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8477149.png"
  ],
  "Shawn Element": [
    "https://assets.leaguestat.com/ahl/240x240/8837.jpg",
    "https://theahl.com/stats/player/8837",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/9209.jpg"
  ],
  "Simon Lundmark": [
    "https://assets.leaguestat.com/ahl/240x240/8922.jpg",
    "https://theahl.com/stats/player/8922",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/8922.jpg"
  ],
  "Stepan Shurygin": [
    "https://assets.leaguestat.com/ohl/240x240/9382.jpg",
    "https://chl.ca/ohl-spirit/stats/players",
    "OHL",
    "portrait",
    "https://assets.leaguestat.com/ohl/60x60/9382.jpg"
  ],
  "Steven Santini": [
    "https://assets.leaguestat.com/ahl/240x240/6522.jpg",
    "https://theahl.com/stats/player/6522",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/6522.jpg"
  ],
  "Tomas Kralovic": [
    "https://assets.leaguestat.com/ahl/240x240/11358.jpg",
    "https://theahl.com/stats/player/11358",
    "AHL",
    "portrait",
    "https://img.hockeyslovakia.sk/co_tClubPlayerWeb/9/Roster-foto/Kralovic.png"
  ],
  "Tommy Miller": [
    "https://assets.leaguestat.com/ahl/240x240/9079.jpg",
    "https://theahl.com/stats/player/9079",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9079.jpg"
  ],
  "Tony Follmer": [
    "https://assets.leaguestat.com/echl/60x60/10765.jpg",
    "https://echl.com/players/10765/tony-follmer",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10765.jpg"
  ],
  "Tristan Allard": [
    "https://assets.leaguestat.com/ahl/240x240/9754.jpg",
    "https://theahl.com/stats/player/9754",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/ahl/60x60/9754.jpg"
  ],
  "Tyler Bird": [
    "https://assets.leaguestat.com/echl/60x60/7708.jpg",
    "https://echl.com/players/7708/tyler-bird",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/7708.jpg"
  ],
  "Victor Hedman": [
    "https://a.espncdn.com/i/headshots/nhl/players/full/5157.png",
    "https://www.espn.com/nhl/player/_/id/5157",
    "ESPN",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8475167.png"
  ],
  "Warren Clark": [
    "https://www.collegehockeynews.com/images/hs/team/042/059655_warren_clark.jpg",
    "https://collegehockeyinc.com/players/career/59655",
    "College Hockey News",
    "portrait"
  ],
  "Yanni Gourde": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8476826.png",
    "https://www.nhl.com/player/8476826",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8476826.png"
  ],
  "Zach Faremouth": [
    "https://assets.leaguestat.com/echl/60x60/10780.jpg",
    "https://echl.com/players/10780/zach-faremouth",
    "ECHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/10780.jpg"
  ],
  "Zach Uens": [
    "https://assets.leaguestat.com/ahl/240x240/9029.jpg",
    "https://theahl.com/stats/player/9029",
    "AHL",
    "portrait",
    "https://assets.leaguestat.com/echl/60x60/9677.jpg"
  ],
  "Zemgus Girgensons": [
    "https://assets.nhle.com/mugs/nhl/20252026/TBL/8476878.png",
    "https://www.nhl.com/player/8476878",
    "NHL (seasonal portrait)",
    "nhl",
    "https://assets.nhle.com/mugs/nhl/20262027/TBL/8476878.png"
  ]
};
