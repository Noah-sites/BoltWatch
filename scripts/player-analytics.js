// Shared local-first snapshot reader. Each feed keeps independent validation and caching.
async function bwFetchPlayerData(file, valid) {
  for (const url of ['data/' + file, 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/' + file]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(url, {cache: 'no-store', signal: controller.signal});
      if (!response.ok) continue;
      const doc = await response.json();
      if (valid(doc)) return doc;
    } catch {} finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/* Hybrid player profile: only measured statistics; percentiles compare tracked peers, never WAR. */
function bwCardLine(p){
 const lines=seasonLines(p,p.lines);
 return lines.find(l=>l.league==='NHL'&&l.gp>0)||lines.find(l=>l.gp>0)||lines[0]||null;
}
function bwCardGroup(p){return p.pos==='G'?'goalies':p.pos==='D'?'defensemen':'forwards'}
function bwCardAdvancedSample(p,l,k){
 if(!l||l.stints)return null;
 const id=[p.name,l.league,l.team].join('|'),rec=advRecord(p,l),pos=possessionRecord(p,l);
 let v,gp,source;
 if((k==='sat'||k==='usat')&&Number.isFinite(pos?.[k])){v=pos[k];gp=pos.gp;source='possession:'+String(pos.provider||POSSESSION_SOURCE.name).toLowerCase()}
 else if(k!=='sat'&&k!=='usat'&&Number.isFinite(LOG_SUPPLEMENT[id]?.[k]?.v)){const x=LOG_SUPPLEMENT[id][k];v=x.v;gp=x.gp;source=x.source}
 else if(k!=='sat'&&k!=='usat'&&Number.isFinite(rec?.[k])){v=rec[k];gp=rec.agp;source='primary:'+rec.source}
 else {const x=supplemental(p,l,k);if(!x)return null;v=x.v;gp=x.gp;source=/^usat_/.test(x.source)?'possession:onice':x.source}
 if(!Number.isFinite(v)||!Number.isFinite(gp)||gp<5||!source)return null;
 return {v,gp,source};
}
const BWPC_RATE_ADV={ixgRate:'ixg',gaxRate:'gax',sogRate:'sog',gsaxRate:'gsax',xgaRate:'xga'};
const BWPC_ADV=new Set(['sat','usat','shpct','hdsv',...Object.keys(BWPC_RATE_ADV)]);
function bwCardSample(p,l,k){
 if(!l||!Number.isFinite(l.gp)||l.gp<5)return null;
 if(BWPC_ADV.has(k)){const base=BWPC_RATE_ADV[k]||k,a=bwCardAdvancedSample(p,l,base);if(!a)return null;return {v:BWPC_RATE_ADV[k]?a.v/a.gp:a.v,source:a.source,gp:a.gp}}
 let v;
 if(['ptsRate','gRate','aRate','wRate'].includes(k)){
  const x=k==='ptsRate'?pts(l):l[k==='gRate'?'g':k==='aRate'?'a':'w'];
  v=Number.isFinite(x)?x/l.gp:null;
 }else v=l[k];
 return Number.isFinite(v)?{v,source:'season',gp:l.gp}:null;
}
function bwCardMetric(p,l,k){return bwCardSample(p,l,k)?.v??null}
function bwCardPercentile(p,l,k){
 const sample=bwCardSample(p,l,k);if(!sample)return null;
 const value=sample.v,lower=['gaa','xgaRate'].includes(k);
 const pool=data.filter(q=>bwCardGroup(q)===bwCardGroup(p)).flatMap(q=>seasonLines(q,q.lines).filter(x=>x.league===l.league).map(x=>({name:q.name,s:bwCardSample(q,x,k)})));
 const unique=new Map();for(const x of pool)if(x.s&&x.s.source===sample.source){if(unique.has(x.name))unique.set(x.name,null);else unique.set(x.name,x.s.v)}
 const vs=[...unique.values()].filter(Number.isFinite);
 if(vs.length<5||unique.get(p.name)!==value)return null;
 const worse=vs.filter(v=>lower?v>value:v<value).length,tied=vs.filter(v=>v===value).length;
 return {rank:Math.round(100*(worse+(tied-1)/2)/(vs.length-1)),n:vs.length};
}
function bwCardNumber(k,v){
 if(!Number.isFinite(v))return '—';
 return k==='sv'?(v*100).toFixed(1)+'%':['sat','usat','shpct','hdsv'].includes(k)?v.toFixed(1)+'%':k==='gaa'||k.endsWith('Rate')?((['gaxRate','gsaxRate'].includes(k)&&v>0?'+':'')+v.toFixed(2)):String(v);
}
function bwCardTone(rank){return rank==null?'neutral':rank>=90?'elite':rank>=65?'high':rank>=35?'middle':rank>=10?'low':'bottom'}

const BWPC_HOCKEY_CATEGORIES=[
 ['EV Offense','evOff','5v5 on-ice xGF/60',false],
 ['EV Defense','evDef','5v5 on-ice xGA/60',true],
 ['PP','pp','5v4 on-ice xGF/60',false],
 ['PK','pk','4v5 on-ice xGA/60',true],
 ['Finishing','finishing','All-situations G−xG/60',false],
 ['Goals','goals','5v5 goals/60',false],
 ['1st Assists','assists','5v5 primary assists/60',false],
 ['Penalties','penalties','Penalties drawn minus taken/60',false],
 ['Competition','competition','Quality of opponents (TOI)',false],
 ['Teammates','teammates','Quality of linemates (TOI)',false]
];
let bwCardLeagueData=null,bwCardLeaguePending=null;
async function bwCardLeagueLoad(){
 if(bwCardLeagueData&&Date.now()-bwCardLeagueData.loaded<300000)return bwCardLeagueData.doc;
 if(bwCardLeaguePending)return bwCardLeaguePending;
 bwCardLeaguePending=(async()=>{
  const j = await bwFetchPlayerData('card-percentiles.json', j => j.schema===1&&j.season===20262027&&j.source==='MoneyPuck'&&j.players&&Object.keys(j.players).length>=200&&Number.isFinite(Date.parse(j.fetched)));
  if (j) { bwCardLeagueData={doc:j,loaded:Date.now()}; return j; }
  return bwCardLeagueData?.doc||null;
 })();
 try{return await bwCardLeaguePending}finally{bwCardLeaguePending=null}
}

let bwCardDeploymentData=null,bwCardDeploymentPending=null;
function bwCardDeploymentLoad(){
 if(bwCardDeploymentData&&Date.now()-bwCardDeploymentData.loaded<300000)return Promise.resolve(bwCardDeploymentData.doc);
 if(bwCardDeploymentPending)return bwCardDeploymentPending;
 bwCardDeploymentPending=(async()=>{
  const j = await bwFetchPlayerData('card-deployment.json', j => j.schema===1&&j.season===20262027&&j.source==='onice.dev'&&j.players&&Object.keys(j.players).length>=200&&Number.isFinite(Date.parse(j.fetched)));
  if (j) { bwCardDeploymentData={doc:j,loaded:Date.now()}; return j; }
  return bwCardDeploymentData?.doc||null;
 })().finally(()=>{bwCardDeploymentPending=null});
 return bwCardDeploymentPending;
}
function bwCardValidRank(item){return Number.isInteger(item?.rank)&&item.rank>=0&&item.rank<=100&&Number.isFinite(item.v)&&Number.isInteger(item.n)&&item.n>=5}
function bwCardDeploymentRow(p,l,doc){return l?.league==='NHL'?doc?.players?.[Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0)]:null}
function bwCardHasAnalytics(p,l,doc,deploy){
 if(l?.league!=='NHL')return false;
 if(p.pos==='G')return ['sv','gaa','wRate','gsaxRate','xgaRate','hdsv'].filter(k=>bwCardPercentile(p,l,k)).length>=2;
 const row=bwCardDeploymentRow(p,l,doc),d=bwCardDeploymentRow(p,l,deploy);
 return BWPC_HOCKEY_CATEGORIES.filter(([,key])=>bwCardValidRank((key==='competition'||key==='teammates')?d?.[key]:row?.[key])).length>=2;
}

function bwCardHockeyTiles(p,l,doc,deploy){
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0), row=l?.league==='NHL'?doc?.players?.[id]:null;
 return BWPC_HOCKEY_CATEGORIES.map(([label,key,definition])=>{
  const isDeployment=key==='competition'||key==='teammates',item=isDeployment?bwCardDeploymentRow(p,l,deploy)?.[key]:row?.[key],ok=bwCardValidRank(item);
  const fallback=!ok&&key==='finishing'&&l?bwCardPercentile(p,l,'gaxRate'):null,raw=fallback?bwCardMetric(p,l,'gaxRate'):null;
  const rank=ok?item.rank:fallback?.rank;
  const note=ok?item.v.toFixed(2)+(isDeployment?' min':'')+' · '+item.n+' NHL peers':fallback?bwCardNumber('gaxRate',raw)+' / GP · organization peers':isDeployment?'Not ranked':'Not ranked';
  return '<div class="bwpc-tile '+bwCardTone(rank)+'" title="'+esc(fallback?'Goals above expected per game · tracked positional peers':definition+(ok?' · '+item.n+' NHL peers'+(isDeployment?' · Data: onice.dev':''):' · unavailable'))+'"><small>'+esc(label)+'</small><strong>'+(rank==null?'—':rank+'%')+'</strong><span>'+esc(note)+'</span></div>';
 }).join('');
}
function bwCardHockeyCaption(p,l,doc,deploy){
 if(l?.league!=='NHL')return 'League-wide percentiles unavailable.';
 return 'NHL '+bwCardGroup(p)+' · 2026–27. '+(doc?'Data: <a href="https://moneypuck.com/data.htm" target="_blank" rel="noopener">MoneyPuck</a> · updated '+esc(String(doc.fetched).slice(0,10))+'.':'League-wide statistics unavailable.')+(deploy?' · Deployment: <a href="https://onice.dev" target="_blank" rel="noopener">onice.dev</a> · updated '+esc(String(deploy.fetched).slice(0,10))+'.':'');
}
function bwCardHockeyNote(){
 return 'Percentiles compare current-season performance and deployment with NHL positional peers.';
}
function bwCardHydrateHockey(root,p,l){
 if(!root||p.pos==='G'||l?.league!=='NHL')return;
 Promise.all([bwCardLeagueLoad(),bwCardDeploymentLoad()]).then(([doc,deploy])=>{
  if(!root.isConnected||!bwCardHasAnalytics(p,l,doc,deploy))return;
  root.querySelector('.bwpc-hockey-grid').innerHTML=bwCardHockeyTiles(p,l,doc,deploy);
  root.querySelector('.bwpc-hockey-context').innerHTML=bwCardHockeyCaption(p,l,doc,deploy);
  root.closest('.bwpc-body').hidden=false;

 }).catch(()=>{});
}


/* Microstats layout: a source-aware registry, with no synthetic data. */
const BWPC_MICRO_GROUPS=[
 ['Shooting',[['goals','Goals'],['xGoals','MoneyPuck xG'],['shots','Shots on goal'],['inZoneShots','Non-rush unblocked attempts'],['rushShots','Rush unblocked attempts'],['shotsOffHDPasses','Shots off high-danger passes'],['hdShots','High-danger attempts'],['hdXG','High-danger xG'],['rebounds','Rebounds created'],['maxShotSpeed','Top shot speed']]],
 ['Playmaking',[['primaryAssists','Primary assists'],['secondaryAssists','Secondary assists'],['xAssists','xAssists'],['primaryShotAssists','Primary shot assists'],['inZoneShotAssists','In-zone shot assists'],['rushShotAssists','Rush shot assists'],['highDangerPasses','High-danger passes']]],
 ['Transition',[['zoneEntries','Zone entries'],['entriesWithPossession','Entries with possession'],['zoneExits','Zone exits'],['exitsWithPossession','Exits with possession'],['offZoneTime','Offensive-zone puck time'],['neutralZoneTime','Neutral-zone puck time'],['defZoneTime','Defensive-zone puck time']]],
 ['Skating & puck involvement',[['skatingSpeed','Top skating speed'],['forecheckInvolvement','Forecheck involvement'],['hits','Hits'],['dZonePuckTouches','D-zone puck touches'],['takeaways','Takeaways'],['giveaways','Giveaway avoidance'],['speedBursts','Speed bursts over 20 mph'],['distanceSkated','Total distance skated']]]
];
function bwCardMicroEligible(p,l){return p.pos!=='G'&&l?.league==='NHL'&&l.gp>0}

function bwCardMicroMoneyPuck(p,l,doc){
 if(!bwCardMicroEligible(p,l)||doc?.season!==20262027||doc?.source!=='MoneyPuck')return null;
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0),row=doc.players?.[id];
 if(!row)return null;
 const metrics={};
 for(const [key,sourceKey] of Object.entries({goals:'goals',xGoals:'microXGoals',shots:'microShots',inZoneShots:'microNonRush',rushShots:'microRush',primaryAssists:'assists',hits:'microHits',hdShots:'microHDShots',hdXG:'microHDxG',rebounds:'microRebounds',secondaryAssists:'microSecondary',takeaways:'microTakeaways',giveaways:'microGiveaways'})){
  const m=row[sourceKey];if(!bwCardValidRank(m))continue;
  metrics[key]={rank:m.rank,source:'MoneyPuck.com',basis:((key==='inZoneShots'||key==='rushShots')?'Event-inferred rush classification; unblocked attempts · ':'')+'5v5 per 60 · '+m.v.toFixed(2)+' per 60 · '+m.n+' NHL positional peers · min. 200 min · updated '+String(doc.fetched).slice(0,10)};
 }
 return {season:20262027,players:{[id]:{kind:'observed',metrics}}};
}


let bwCardEdgeCache=null,bwCardEdgePending=null;
async function bwCardEdgeLoad(){
 if(bwCardEdgeCache&&Date.now()-bwCardEdgeCache.loaded<300000)return bwCardEdgeCache.doc;
 if(bwCardEdgePending)return bwCardEdgePending;
 bwCardEdgePending=(async()=>{
  const j = await bwFetchPlayerData('card-edge.json', j => j.schema===1&&j.season===20262027&&j.source==='NHL EDGE'&&j.players&&Number.isFinite(Date.parse(j.fetched)));
  if (j) { bwCardEdgeCache={doc:j,loaded:Date.now()}; return j; }
  return bwCardEdgeCache?.doc||null;
 })().finally(()=>{bwCardEdgePending=null});
 return bwCardEdgePending;
}
function bwCardMicroCombined(p,l,mp,edge){
 if(!bwCardMicroEligible(p,l))return null;
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0);
 const doc=bwCardMicroMoneyPuck(p,l,mp)||{season:20262027,players:{[id]:{kind:'observed',metrics:{}}}};
 const m=edge?.season===20262027&&edge?.source==='NHL EDGE'?edge.players?.[id]:null;
 if(Number.isInteger(m?.rank)&&m.rank>=0&&m.rank<=100&&Number.isFinite(m.mph)&&m.mph>0&&m.mph<40){
  doc.players[id].metrics.skatingSpeed={rank:m.rank,source:'NHL EDGE',basis:'Maximum skating speed · '+m.mph.toFixed(2)+' mph · NHL EDGE qualifying skaters · all situations · updated '+String(edge.fetched).slice(0,10)};
 }
 const specs={maxShotSpeed:['Maximum shot speed','mph',130],distanceSkated:['Season distance skated','mi',3000],speedBursts:['Season bursts over 20 mph','bursts',10000],offZoneTime:['Offensive-zone puck-time share','%',100],neutralZoneTime:['Neutral-zone puck-time share','%',100],defZoneTime:['Defensive-zone puck-time share','%',100]};
 for(const [key,[label,unit,max]] of Object.entries(specs)){
  const x=m?.metrics?.[key];if(!Number.isInteger(x?.rank)||x.rank<0||x.rank>100||!Number.isFinite(x.v)||x.v<0||x.v>max)continue;
  doc.players[id].metrics[key]={rank:x.rank,source:'NHL EDGE',basis:label+' · '+x.v.toFixed(unit==='bursts'?0:1)+' '+unit+' · NHL EDGE qualifying skaters · all situations · updated '+String(edge.fetched).slice(0,10)};
 }
 return doc;
}

function bwCardMicroMarkup(p,l,doc=null){
 if(!bwCardMicroEligible(p,l))return '';
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0);
 const player=doc?.season===20262027?doc?.players?.[id]:null;
 const rankFor=k=>{const m=player?.metrics?.[k];return Number.isInteger(m?.rank)&&m.rank>=0&&m.rank<=100&&typeof m.source==='string'&&m.source.trim()&&typeof m.basis==='string'&&m.basis.trim()?m:null};
 const valid=BWPC_MICRO_GROUPS.flatMap(([,metrics])=>metrics).filter(([k])=>rankFor(k)).length;
 const groups=BWPC_MICRO_GROUPS.map(([title,metrics])=>[title,metrics.filter(([k])=>rankFor(k))]).filter(([,metrics])=>metrics.length).map(([title,metrics])=>'<div class="bwpc-micro-group"><h4>'+esc(title)+'</h4><dl>'+metrics.map(([k,label])=>{
   const m=rankFor(k);const tone=m?bwCardTone(m.rank):'pending';
   return '<div class="bwpc-micro-row" title="'+esc(m?m.source+' · '+m.basis:'Data not connected')+'"><dt>'+esc(label)+'</dt><dd class="'+tone+'" aria-label="'+esc(m?m.rank+' percentile; '+m.source+'; '+m.basis:'Not available')+'">'+(m?m.rank+'%':'—')+'</dd></div>';
 }).join('')+'</dl></div>').join('');
 return '<section class="bwpc-micro" id="bwpc-micro"><div class="bwpc-micro-header"><div><h3>Microstats</h3><p>'+(valid?'MoneyPuck · 5v5 per 60; NHL EDGE · all situations':'No qualifying current-season data available')+'</p></div><span>2026–27 · '+esc(player?.kind==='projected'?'Projected':'Current season')+'</span></div><div class="bwpc-micro-grid">'+groups+'</div><div class="bwpc-micro-foot"><span>'+(valid?'Percentiles · '+valid+' metrics available':'No qualifying percentiles loaded')+'</span><div class="bwpc-micro-legend"><i></i><span>Low</span><i></i><span>Average</span><i></i><span>High</span></div></div></section>';
}


/* BoltWatch OVR: manually calibrated 2026–27 season-performance snapshot, Dec 7, 2026. */
const BWPC_SEASON_RATINGS=Object.freeze({"Brandon Hagel":93,"Nikita Kucherov":93,"Jake Guentzel":91,"Anthony Cirelli":88,"John Carlson":88,"Erik Cernak":86,"Brayden Point":88,"Charle-Edouard D'Astous":83,"Andrei Vasilevskiy":85,"Ryan McDonagh":85,"J.J. Moser":84,"Victor Hedman":83,"Pontus Holmberg":81,"Ilya Mikheyev":82,"Gage Goncalves":78,"Max Crozier":81,"Zemgus Girgensons":79,"Conor Geekie":79,"Yanni Gourde":79,"Sam O'Reilly":78,"Dominic James":77,"Emil Lilleberg":76,"Jeffrey Viel":75,"Scott Sabourin":74,"Dennis Hildeby":73});
const BWPC_PROVISIONAL_RATINGS=new Set(["Yanni Gourde","Sam O'Reilly","Dominic James","Emil Lilleberg","Scott Sabourin"]);
function bwCardOverall(p,l,doc){
 if(l?.league!=='NHL')return null;
 return Object.prototype.hasOwnProperty.call(BWPC_SEASON_RATINGS,p.name)?BWPC_SEASON_RATINGS[p.name]:null;
}
function bwCardOverallMarkup(p,l,doc){
 if(l?.league!=='NHL')return '<div class="bwpc-no-rating"></div>';
 const ovr=bwCardOverall(p,l,doc);
 const provisional=BWPC_PROVISIONAL_RATINGS.has(p.name);
 const tip=ovr===null?'Not rated: insufficient NHL playing time or not yet assessed.':'BoltWatch OVR: manually calibrated current-season performance, Dec 7, 2026; not an official EA rating.'+(provisional?' Provisional: limited sample.':'');
 return '<div class="bwpc-rating bwpc-ovr '+(ovr===null?'neutral':ovr>=90?'elite':ovr>=80?'high':'middle')+'" title="'+esc(tip)+'"><small>OVR</small><strong>'+(ovr===null?'—':ovr)+'</strong><span>'+(provisional?'PROVISIONAL':'BOLT RATING')+'</span></div>';
}
// The reviewed ratings are a dated snapshot; automatic percentile refreshes do not overwrite them.
function bwCardHydrateOverall(d,p,l){}

function bwCardMarkup(p,l){
 const goalie=p.pos==='G', useful=bwCardHasAnalytics(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc);
 const basics=goalie?[['GP',l?.gp],['W',l?.w],['GAA',bwCardNumber('gaa',l?.gaa)],['SV%',bwCardNumber('sv',l?.sv)],['GS',advValueSafe(p,l,'gs')],['SO',advValueSafe(p,l,'so')]]:[['GP',l?.gp],['G',l?.g],['A',l?.a],['PTS',l?pts(l):null],['P/GP',l?rate(l):null],['+/-',pmFormat(l?.pm)],['ATOI',l?advFormat('toi',advValue(p,l,'toi')):null]];
 const comparisons=goalie?[['Save %','sv'],['GAA','gaa'],['Wins / GP','wRate']]:[['Points / GP','ptsRate'],['Goals / GP','gRate'],['Assists / GP','aRate']];
 const advanced=goalie?[['GSAx / GP','gsaxRate'],['Expected GA / GP','xgaRate'],['High-danger SV%','hdsv']]:[['Shot attempts %','sat'],['Unblocked attempts %','usat'],['Goals above xG / GP','gaxRate'],['Expected goals / GP','ixgRate'],['Shooting %','shpct'],['Shots / GP','sogRate']];
 const boxes=p.pos!=='G'?bwCardHockeyTiles(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc):comparisons.concat(advanced).map(([label,k])=>{
  const v=bwCardMetric(p,l,k),pr=bwCardPercentile(p,l,k),sample=bwCardSample(p,l,k);
  return '<div class="bwpc-tile '+bwCardTone(pr?.rank)+'" title="'+esc((sample?sample.gp+' GP · ':'')+(pr?pr.n+' comparable tracked players':'Insufficient data'))+'"><small>'+esc(label)+'</small><strong>'+(pr?pr.rank+'%':'—')+'</strong><span>'+esc(bwCardNumber(k,v))+' · '+(pr?pr.n+' peers':'Unranked')+'</span></div>';
 }).join('');
 const photo=playerPhoto(p);
 return '<article class="bwpc"><div class="bwpc-head">'+miniPortrait(p)+'<div class="bwpc-identity"><small>'+esc(l?.team||'Tampa Bay organization')+'</small><h2>'+esc(p.name)+rosterInjury(p.name)+'</h2><p>'+esc([p.pos,p.age?'Age '+p.age:null,l?.league].filter(Boolean).join(' · '))+'</p></div>'+bwCardOverallMarkup(p,l,bwCardLeagueData?.doc)+'<div class="bwpc-actions"><button type="button" class="bwpc-star '+(stars.has(p.name)?'on':'')+'" aria-label="'+(stars.has(p.name)?'Remove from':'Add to')+' watchlist" aria-pressed="'+stars.has(p.name)+'">'+(stars.has(p.name)?'★':'☆')+'</button><button type="button" class="btn close bwpc-close" id="close" aria-label="Close player profile" title="Close player profile">×</button></div></div><div class="bwpc-strip" style="--bwpc-count:'+basics.length+'">'+basics.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(fmt(v))+'</strong></div>').join('')+'</div><div class="bwpc-body"'+(useful?'':' hidden')+'><section id="bwpc-profile"><h3>Performance profile</h3><p class="bwpc-caption bwpc-hockey-context">'+(goalie?'Tracked '+esc(l?.league||'league')+' goalies · min. 5 GP and 5 comparable players.':bwCardHockeyCaption(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc))+'</p><div class="bwpc-grid '+(goalie?'':'bwpc-hockey-grid')+'">'+boxes+'</div><p class="bwpc-caption">'+(goalie?'Blue = higher percentile; red = lower percentile.':bwCardHockeyNote())+'</p></section><section id="bwpc-history"><h3>Season trends</h3><p class="bwpc-caption">Loading career statistics…</p></section></div>'+bwCardMicroMarkup(p,l,bwCardMicroCombined(p,l,bwCardLeagueData?.doc,bwCardEdgeCache?.doc))+'<footer class="bwpc-foot"><strong>BOLT<span>WATCH</span></strong><small>2026–27 regular season'+(photo?' · <a href="'+esc(photo[1])+'" target="_blank" rel="noopener">Photo source</a>':'')+'</small></footer></article>';
}
function advValueSafe(p,l,k){return l?advFormat(k,advValue(p,l,k)):'—'}
function bwCardStyles(){
 if($('bwpc-style'))return;
 const style=document.createElement('style');style.id='bwpc-style';style.textContent="#detail .bwpc-micro{background:#141f2e;color:#eff6ff;padding:18px;margin:0;border-top:3px solid #338bd0}\n#detail .bwpc-micro-header{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid #315373;padding-bottom:10px;margin-bottom:15px}#detail .bwpc-micro-header h3{color:#f5f9ff;font-size:16px;margin:0 0 4px}#detail .bwpc-micro-header p,#detail .bwpc-micro-header>span{color:#adc0d7;font-size:11px;margin:0;line-height:1.5}\n#detail .bwpc-micro-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 24px}#detail .bwpc-micro-group{min-width:0}#detail .bwpc-micro-group h4{font-size:11px;text-transform:uppercase;letter-spacing:.7px;color:#a8c4e3;margin:0 0 6px}#detail .bwpc-micro-group dl{margin:0;padding:0}\n#detail .bwpc-micro-row{display:grid;grid-template-columns:minmax(0,1fr) 66px;align-items:stretch;gap:8px;min-height:35px;border-bottom:1px solid #26384b}#detail .bwpc-micro-row dt{align-self:center;font-size:13px;line-height:1.25;padding:6px 0;overflow-wrap:anywhere}#detail .bwpc-micro-row dd{margin:0;display:grid;place-items:center;font-weight:700;font-size:16px;color:#fff;background:#23374d}#detail .bwpc-micro-row dd.pending{color:#a6b7c8}#detail .bwpc-micro-row dd.elite{background:#218bd0}#detail .bwpc-micro-row dd.high{background:#286b9e}#detail .bwpc-micro-row dd.middle{background:#425469}#detail .bwpc-micro-row dd.low{background:#794657}#detail .bwpc-micro-row dd.bottom{background:#a83e51}\n#detail .bwpc-micro-foot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;margin-top:15px;color:#adc0d7;font-size:10px}#detail .bwpc-micro-legend{display:flex;align-items:center;gap:5px}#detail .bwpc-micro-legend i{width:10px;height:10px;background:#a83e51;border-radius:2px}#detail .bwpc-micro-legend i:nth-of-type(2){background:#425469}#detail .bwpc-micro-legend i:nth-of-type(3){background:#218bd0}\n@media(max-width:600px){#detail .bwpc-micro{padding:12px}#detail .bwpc-micro-grid{gap:14px;grid-template-columns:minmax(0,1fr)}#detail .bwpc-micro-row{grid-template-columns:minmax(0,1fr) 62px}}"+
 '#detail.bwpc-dialog{max-width:850px;width:calc(100% - 24px);padding:16px;max-height:calc(100% - 24px);overflow:auto}'+
 '#detail .bwpc{background:#f8fafc;color:#152d49;border:1px solid #b9cadd;border-radius:10px;overflow:hidden;font-family:inherit;font-variant-numeric:tabular-nums}'+
 '#detail .bwpc-head:has(.bwpc-no-rating){grid-template-columns:90px minmax(0,1fr) 0 50px}#detail .bwpc-no-rating{width:0}#detail .bwpc-head{position:static!important;display:grid;grid-template-columns:90px minmax(0,1fr) minmax(105px,130px) 50px;align-items:center;gap:13px;background:#102d50;color:#fff;padding:14px 16px;border:0;box-shadow:none;min-height:110px}'+
 '#detail .bwpc-head .mini-portrait{width:90px;height:90px;flex:none;position:relative;background:transparent;color:#dbeafe;font-size:23px}#detail .bwpc-head .mini-portrait img{width:100%;height:100%;object-fit:contain;object-position:center bottom}'+
 '#detail .bwpc-identity{min-width:0;display:block;height:auto;margin:0;padding:0;text-align:left}#detail .bwpc-identity>small{display:block;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#bfd6ef}#detail .bwpc-identity h2{font-size:clamp(19px,3vw,29px);line-height:1.15;margin:5px 0;color:white;overflow-wrap:anywhere}#detail .bwpc-identity p{margin:0;color:#d1e0ef;font-size:12px}'+
 '#detail .bwpc-rating{display:block;height:auto;margin:0;background:#1c4777;border:1px solid #537ca9;border-radius:6px;padding:9px 11px;text-align:center;min-width:105px}#detail .bwpc-rating small,#detail .bwpc-rating span{display:block;color:#dbeafe;font-size:9px;line-height:1.4}#detail .bwpc-rating strong{display:block;font-size:30px;line-height:1.15;margin:3px 0}'+
 '#detail .bwpc-actions{display:grid;justify-items:center;gap:8px;height:auto;margin:0;padding:0}#detail .bwpc-close{float:none;font-size:11px;padding:7px}#detail .bwpc-star{background:transparent;border:0;color:#dbeafe;font-size:27px;line-height:1;padding:4px;cursor:pointer}#detail .bwpc-star.on{color:#ffc96b}'+
 '#detail .bwpc-strip{display:grid;grid-template-columns:repeat(var(--bwpc-count),minmax(0,1fr));padding:13px 10px;border-bottom:1px solid #d3dce7;text-align:center}#detail .bwpc-strip>div{border-right:1px solid #dce4ed;padding:4px}#detail .bwpc-strip>div:last-child{border:0}#detail .bwpc-strip small{display:block;color:#64748b;font-size:10px;font-weight:600}#detail .bwpc-strip strong{display:block;font-size:21px;margin-top:5px;color:#102d50}'+
 '#detail .bwpc-body[hidden]{display:none!important}#detail .bwpc-body{display:grid;grid-template-columns:1.12fr 1fr;gap:16px;padding:16px}#detail .bwpc-body>section{min-width:0}#detail .bwpc-body>section+section{border-left:1px solid #dce4ed;padding-left:16px}#detail .bwpc h3{font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#183552;margin:0 0 5px}#detail .bwpc-caption{font-size:10px;color:#50637b;line-height:1.5;margin:5px 0 10px}'+
 '#detail .bwpc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#detail .bwpc-tile{display:flex;flex-direction:column;justify-content:center;min-height:70px;text-align:center;background:#e4ebf3;border-radius:5px;padding:5px;color:#173a58}#detail .bwpc-tile small,#detail .bwpc-tile span{font-size:10px;line-height:1.3;overflow-wrap:anywhere}#detail .bwpc-tile span{font-size:9px}#detail .bwpc-hockey-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#detail .bwpc-hockey-context a{color:#1760a9}#detail .bwpc-tile strong{font-size:28px;margin:3px 0;line-height:1.1}#detail .bwpc-tile.elite{background:#1760a9;color:#fff}#detail .bwpc-tile.high{background:#3976ae;color:#fff}#detail .bwpc-tile.middle{background:#dce7ef}#detail .bwpc-tile.low{background:#f0d4d5;color:#873b42}#detail .bwpc-tile.bottom{background:#a84855;color:#fff}#detail .bwpc-rating.elite{background:#1760a9}#detail .bwpc-rating.high{background:#3976ae}#detail .bwpc-rating.middle{background:#dce7ef;color:#173a58}#detail .bwpc-rating.low{background:#f0d4d5;color:#873b42}#detail .bwpc-rating.bottom{background:#a84855}#detail .bwpc-rating.middle small,#detail .bwpc-rating.middle span,#detail .bwpc-rating.low small,#detail .bwpc-rating.low span{color:inherit}'+
 '#detail .bwpc-history-svg{width:100%;height:auto;display:block;overflow:visible}#detail .bwpc-history-table{min-width:0;width:100%;font-size:11px;margin-top:8px}#detail .bwpc-history-table th,#detail .bwpc-history-table td{background:transparent;color:#243e5b;border-bottom:1px solid #dce4ed;padding:5px 2px;font-size:10px;text-align:right;position:static}#detail .bwpc-history-table th:first-child,#detail .bwpc-history-table td:first-child{text-align:left}'+
 '#detail .bwpc-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid #d3dce7;margin:0;padding:12px 16px;color:#102d50}#detail .bwpc-foot strong{font-size:15px;letter-spacing:.5px}#detail .bwpc-foot strong span,#detail .bwpc-foot a,#detail #bwpc-history a{color:#1760a9}#detail .bwpc-foot small{font-size:10px;color:#52657a;text-align:right}'+
 '@media(max-width:600px){#detail.bwpc-dialog{padding:8px}#detail .bwpc-head:has(.bwpc-no-rating){grid-template-columns:64px minmax(0,1fr) auto}#detail .bwpc-no-rating{display:none}#detail .bwpc-head{grid-template-columns:64px minmax(0,1fr) auto;padding:10px;gap:8px}#detail .bwpc-head .mini-portrait{width:64px;height:74px}#detail .bwpc-rating{grid-column:1/3;grid-row:2;display:flex;align-items:center;justify-content:center;gap:8px;padding:7px;min-width:0;flex-wrap:wrap}#detail .bwpc-rating strong{font-size:23px}#detail .bwpc-actions{grid-column:3;grid-row:1/3}#detail .bwpc-strip{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:8px}#detail .bwpc-strip strong{font-size:17px}#detail .bwpc-body{grid-template-columns:minmax(0,1fr);padding:12px}#detail .bwpc-body>section+section{border-left:0;border-top:1px solid #dce4ed;padding:12px 0 0}#detail .bwpc-tile strong{font-size:25px}}';
 style.textContent+="\n#detail.bwpc-dialog{max-width:690px;padding:8px}\n#detail .bwpc-head{min-height:76px;padding:8px 12px;gap:9px;grid-template-columns:64px minmax(0,1fr) minmax(82px,105px) 32px}\n#detail .bwpc-head:has(.bwpc-no-rating){grid-template-columns:64px minmax(0,1fr) 0 32px}\n#detail .bwpc-head .mini-portrait{width:64px;height:64px}\n#detail .bwpc-identity h2{font-size:clamp(18px,3vw,25px);margin:3px 0}\n#detail .bwpc-rating{min-width:0;padding:5px 6px}\n#detail .bwpc-rating strong{font-size:22px}\n#detail .bwpc-actions{gap:4px}\n#detail .bwpc-star{font-size:22px}\n#detail .bwpc-close{font-size:20px;padding:1px 6px;line-height:1.2}\n#detail .bwpc-strip{padding:7px 5px}\n#detail .bwpc-strip strong{font-size:17px;margin-top:3px}\n#detail .bwpc-tabs{display:flex;gap:0;border-bottom:1px solid #c4d2e1;background:#edf2f7;overflow-x:auto}\n#detail .bwpc-tabs button{flex:1 0 auto;min-height:40px;padding:8px 10px;border:0;border-bottom:3px solid transparent;background:transparent;color:#50637b;font:inherit;font-size:12px;font-weight:650;cursor:pointer;white-space:nowrap}\n#detail .bwpc-tabs button[aria-selected=true]{color:#124f8e;background:#f8fafc;border-bottom-color:#2175b9}\n#detail .bwpc-tabs button:focus-visible{outline:2px solid #2175b9;outline-offset:-3px}\n#detail .bwpc-panel[hidden]{display:none!important}\n#detail .bwpc-panel{padding:12px;min-width:0}\n#detail .bwpc-panel:has(>.bwpc-micro){padding:0}\n#detail .bwpc-panel .bwpc-body{display:block;padding:0}\n#detail .bwpc-body:not([hidden])+.bwpc-overview-fallback{display:none}\n#detail .bwpc-overview-fallback{font-size:12px;color:#50637b;margin:8px 0}\n#detail .bwpc-grid,#detail .bwpc-hockey-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 13px}\n#detail .bwpc-tile{display:grid;grid-template-columns:minmax(0,1fr) 51px;grid-template-rows:auto auto;min-height:32px;text-align:left;gap:0 5px;padding:3px 5px;background:transparent!important;border-bottom:1px solid #dce4ed;border-radius:0;color:#173a58!important}\n#detail .bwpc-tile small{grid-column:1;grid-row:1;font-size:11px;font-weight:600}\n#detail .bwpc-tile span{grid-column:1;grid-row:2;font-size:9px;color:#64748b}\n#detail .bwpc-tile strong{grid-column:2;grid-row:1/3;display:grid;place-items:center;align-self:stretch;margin:0;border-radius:3px;font-size:16px;background:#e4ebf3;color:#173a58}\n#detail .bwpc-tile.elite strong{background:#1760a9;color:white}\n#detail .bwpc-tile.high strong{background:#3976ae;color:white}\n#detail .bwpc-tile.middle strong{background:#dce7ef}\n#detail .bwpc-tile.low strong{background:#f0d4d5;color:#873b42}\n#detail .bwpc-tile.bottom strong{background:#a84855;color:white}\n#detail .bwpc-micro{padding:12px;border-top:0}\n#detail .bwpc-micro-header h3{color:#f5f9ff}\n#detail .bwpc-micro-grid{gap:12px 16px}\n#detail .bwpc-micro-row{min-height:28px;grid-template-columns:minmax(0,1fr) 52px}\n#detail .bwpc-micro-row dt{font-size:12px;padding:4px 0}\n#detail .bwpc-micro-row dd{font-size:14px}\n#detail #bwpc-history{margin-top:12px}\n#detail .bwpc-foot{padding:7px 12px}\n#detail .bwpc-panel .linecard{margin:0 0 8px}\n@media(max-width:600px){#detail.bwpc-dialog{padding:4px}#detail .bwpc-head,#detail .bwpc-head:has(.bwpc-no-rating){grid-template-columns:52px minmax(0,1fr) 32px;min-height:65px;padding:7px;gap:6px}#detail .bwpc-head .mini-portrait{width:52px;height:52px}#detail .bwpc-rating{grid-column:1/3;grid-row:2;display:flex;padding:3px;gap:6px}#detail .bwpc-rating strong{font-size:18px}#detail .bwpc-actions{grid-column:3;grid-row:1/3}#detail .bwpc-strip{row-gap:4px}#detail .bwpc-strip strong{font-size:15px}#detail .bwpc-panel{padding:8px}#detail .bwpc-grid,#detail .bwpc-hockey-grid{gap:3px 8px}#detail .bwpc-tile{grid-template-columns:minmax(0,1fr) 39px;padding:3px 1px}#detail .bwpc-tile strong{font-size:14px}#detail .bwpc-micro-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#detail .bwpc-micro-row{grid-template-columns:minmax(0,1fr) 34px;gap:3px}#detail .bwpc-micro-row dt{font-size:11px}#detail .bwpc-micro-row dd{font-size:12px}}\n@media(max-width:360px){#detail .bwpc-micro-grid,#detail .bwpc-grid,#detail .bwpc-hockey-grid{grid-template-columns:1fr}}\n";
 style.textContent+="#detail .bwcareer-title{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px}#detail .bwcareer-title h3{font-size:15px;color:#102d50;margin:0;letter-spacing:0;text-transform:none}#detail .bwcareer-switch{display:flex;gap:3px;border:1px solid #bdcde0;border-radius:6px;background:#e9eff6;padding:3px}#detail .bwcareer-switch button{border:0;border-radius:4px;background:transparent;color:#4c6178;font:inherit;font-size:12px;font-weight:650;padding:7px 10px;cursor:pointer}#detail .bwcareer-switch button[aria-pressed=true]{color:white;background:#1b568e}#detail .bwcareer-scroll{overflow:auto;max-width:100%;border:1px solid #cfdae6;border-radius:6px}#detail .bwcareer-table{border-collapse:collapse;width:100%;min-width:660px;font-size:12px;text-align:right}#detail .bwcareer-table td,#detail .bwcareer-table th{padding:8px 9px;border-bottom:1px solid #dce4ed;color:#183653;background:#f8fafc;white-space:nowrap;position:static}#detail .bwcareer-table thead th{background:#e0eaf5;color:#315779;font-size:10px;text-transform:uppercase}#detail .bwcareer-table td:nth-child(-n+3),#detail .bwcareer-table th:nth-child(-n+3){text-align:left}#detail .bwcareer-table tbody tr:nth-child(even) td{background:#edf3f8}#detail .bwcareer-table .bwcareer-current td{background:#e2edf8}#detail .bwcareer-table .bwcareer-key{font-weight:700;color:#165b99}#detail .bwcareer-table tfoot th,#detail .bwcareer-table tfoot td{background:#d9e6f3;font-weight:700}#detail .bwcareer-empty,#detail .bwcareer-source{font-size:11px;color:#52677e;line-height:1.5;margin:8px 0}#detail .bwcareer-source a{color:#1760a9}";
 style.textContent+="#detail #bwpc-panel-stats .linecard{background:#f8fafc;color:#183653;border:1px solid #cfdae6;padding:12px;border-radius:6px}#detail #bwpc-panel-stats .detailgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px}#detail #bwpc-panel-stats .detailgrid>div{background:#e8eff6;color:#183653;padding:8px;border-radius:4px;min-width:0}#detail #bwpc-panel-stats .detailgrid small,#detail #bwpc-panel-stats .notice{color:#435a72;line-height:1.5;overflow-wrap:anywhere}#detail #bwpc-panel-stats .detailgrid b{color:#102d50;font-size:16px}#detail #bwpc-panel-stats a{color:#165b99}#detail #bwpc-panel-stats .notice{display:block;margin:6px 0}";
 document.head.append(style);
}
