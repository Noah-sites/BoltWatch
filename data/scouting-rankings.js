/* Editorial ranking and sources. Change these without editing UI code. */
const RANKINGS=[
  {
    "name": "Sam O'Reilly",
    "rank": 1,
    "tier": 1,
    "role": "Middle-six two-way center",
    "note": "Strong two-way junior résumé and early NHL exposure. Offensive ceiling remains uncertain.",
    "stage": "NHL-ready candidate",
    "sources": [
      "nhl",
      "dfo",
      "ep",
      "dob"
    ]
  },
  {
    "name": "Benjamin Rautiainen",
    "rank": 2,
    "tier": 1,
    "role": "Scoring winger; top-six upside",
    "note": "Exceptional prior Liiga production at a young age. North American pace and translation are the next questions.",
    "stage": "Overseas development",
    "sources": [
      "nhl",
      "ep",
      "dob",
      "rw"
    ]
  },
  {
    "name": "Ethan Gauthier",
    "rank": 3,
    "tier": 2,
    "role": "Middle-six / checking winger",
    "note": "Second-round pedigree and improving professional production support a plausible NHL role; consistency is the next test.",
    "stage": "Pro development",
    "sources": [
      "nhl",
      "ep",
      "dob"
    ]
  },
  {
    "name": "Ethan Czata",
    "rank": 4,
    "tier": 2,
    "role": "Two-way middle-six center",
    "note": "Young second-round center with a defensive foundation and room to add strength and offense.",
    "stage": "Junior development",
    "sources": [
      "nhl",
      "ep",
      "dob"
    ]
  },
  {
    "name": "Dylan Duke",
    "rank": 5,
    "tier": 2,
    "role": "Bottom-six energy winger",
    "note": "Strong AHL scoring history and NHL exposure. Size and skating create uncertainty about lasting impact.",
    "stage": "NHL-ready candidate",
    "sources": [
      "nhl",
      "dfo",
      "dob"
    ]
  },
  {
    "name": "Oleg Kulebiakin",
    "rank": 6,
    "tier": 2,
    "role": "Offensive winger; middle-six upside",
    "note": "Skilled recent second-round pick with offensive upside and substantial skating and physical translation risk.",
    "stage": "Junior development",
    "sources": [
      "dfo",
      "dob",
      "model"
    ]
  },
  {
    "name": "Jack Pridham",
    "rank": 7,
    "tier": 2,
    "role": "Middle-six scoring winger",
    "note": "Productive junior résumé and college transition offer a development path. Scoring needs to translate beyond junior.",
    "stage": "College development",
    "sources": [
      "ep",
      "dob",
      "model"
    ]
  },
  {
    "name": "Tomas Kralovic",
    "rank": 8,
    "tier": 3,
    "role": "Depth defenseman; higher upside possible",
    "note": "Third-round pick with professional experience and improving mobility. Limited AHL output warrants caution.",
    "stage": "Pro development",
    "sources": [
      "dfo",
      "foley",
      "model"
    ]
  },
  {
    "name": "Everett Baldwin",
    "rank": 9,
    "tier": 3,
    "role": "Third-pair defenseman",
    "note": "Multiple scouting lists identify him as a notable defense prospect; college progression is the next test.",
    "stage": "College development",
    "sources": [
      "dob",
      "foley",
      "model"
    ]
  },
  {
    "name": "Jayson Shaugabay",
    "rank": 10,
    "tier": 3,
    "role": "Offensive depth winger",
    "note": "College playmaking merits attention, but size and pace create translation risk.",
    "stage": "College development",
    "sources": [
      "dfo",
      "dob",
      "foley"
    ]
  },
  {
    "name": "Cooper Soller",
    "rank": 11,
    "tier": 3,
    "role": "Middle-six upside; high uncertainty",
    "note": "Early junior scoring is encouraging for a recent fifth-round pick; must sustain progress at stronger levels.",
    "stage": "Junior development",
    "sources": [
      "dob",
      "model",
      "tracker"
    ]
  },
  {
    "name": "Joona Saarelainen",
    "rank": 12,
    "tier": 3,
    "role": "Depth scoring forward",
    "note": "Young production in a strong pro league is encouraging; physical adaptation remains important.",
    "stage": "Overseas development",
    "sources": [
      "foley",
      "model",
      "tracker"
    ]
  },
  {
    "name": "Daniil Pylenkov",
    "rank": 13,
    "tier": 3,
    "role": "Depth puck-moving defenseman",
    "note": "KHL production creates a potential North American pathway. Age and transfer uncertainty limit long-term upside.",
    "stage": "Overseas development",
    "sources": [
      "dob",
      "model",
      "tracker"
    ]
  },
  {
    "name": "Lucas Mercuri",
    "rank": 14,
    "tier": 3,
    "role": "Fourth-line center",
    "note": "NHL appearances and AHL production support a possible depth role, not a guaranteed permanent spot.",
    "stage": "NHL-ready candidate",
    "sources": [
      "foley",
      "model",
      "tracker"
    ]
  },
  {
    "name": "Jan Golicic",
    "rank": 15,
    "tier": 3,
    "role": "Third-pair defenseman",
    "note": "Drafted college defenseman with support in prospect lists; NHL translation is speculative.",
    "stage": "College development",
    "sources": [
      "dob",
      "model"
    ]
  },
  {
    "name": "Caleb Heil",
    "rank": 16,
    "tier": 3,
    "role": "NHL backup upside",
    "note": "Promising early college save results; small samples and long goalie development timelines demand caution.",
    "stage": "College development",
    "sources": [
      "model",
      "tracker",
      "dfo"
    ]
  }
];
const RANK_SOURCES={
  "nhl": [
    "NHL.com · Top prospects (Aug 26, 2026)",
    "https://frontend.d3.nhle.com/news/topic/32-in-32/tampa-bay-lightning-top-prospects-for-2026-27-season-32-in-32"
  ],
  "dfo": [
    "Daily Faceoff · Top 10 (Aug 11, 2026)",
    "https://www.dailyfaceoff.com/news/2026-27-nhl-prospect-pool-breakdown-tampa-bay-lightning-top-10-scouting-reports-rookies"
  ],
  "ep": [
    "Elite Prospects · 2026–27 pool rankings",
    "https://www.eliteprospects.com/news/nhl-prospects/ranking-all-32-nhl-organizations-prospect-systems-for-2026-27"
  ],
  "dob": [
    "DobberProspects · Summer series (Sep 15, 2026)",
    "https://dobberprospects.com/2026/09/15/32-in-32-summer-series-tampa-bay-lightning-take-2/"
  ],
  "foley": [
    "Gabriel Foley · Pool rankings (Sep 2, 2026)",
    "https://gabrielfoley.substack.com/p/2026-nhl-prospect-pool-rankings-32"
  ],
  "model": [
    "StatSkaters · Prospect model (late Nov 2026 sample)",
    "https://statskaters.com/teams/TBL/prospects"
  ],
  "rw": [
    "RotoWire · 2026–27 top 50 prospects",
    "https://www.rotowire.com/hockey/article/nhl-top-prospects-2026-27-134852"
  ],
  "tracker": [
    "Elite Prospects · In the system",
    "https://www.eliteprospects.com/team/75/tampa-bay-lightning/in-the-system"
  ]
};
