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
const BWPC_GOALIE_CATEGORIES=[['Save %','sv','%'],['GAA','gaa',''],['Goals saved above expected','gsax',''],['GSAx / 60','gsax60',''],['Expected GA / 60','xga60',''],['High-danger GSAx / 60','hdgsax60',''],['5v5 save %','evsv','%']];
function bwCardGoalieRow(p,l,doc){return l?.league==='NHL'?doc?.goalies?.[Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0)]:null}
function bwCardGoalieTiles(p,l,doc){
 const row=bwCardGoalieRow(p,l,doc);
 return BWPC_GOALIE_CATEGORIES.filter(([,key])=>bwCardValidRank(row?.[key])).map(([label,key,unit])=>{
 const item=row[key];return '<div class="bwpc-tile '+bwCardTone(item.rank)+'" title="'+esc(label+' · MoneyPuck · '+item.n+' NHL goalie peers · '+(key==='evsv'?'5v5, minimum 200 minutes':'all situations, minimum 300 minutes'))+'"><small>'+esc(label)+'</small><strong>'+item.rank+'%</strong><span>'+esc(item.v.toFixed(2)+unit+' · '+item.n+' peers')+'</span></div>';
 }).join('');
}
function bwCardGoalieCaption(doc){return 'NHL goalies · <a href="https://moneypuck.com/data.htm" target="_blank" rel="noopener">MoneyPuck</a> · minimum 300 minutes overall · updated '+esc(String(doc.fetched).slice(0,10))+'. Expected GA / 60 reflects workload and team defense.'}
function bwCardHasAnalytics(p,l,doc,deploy){
 if(l?.league!=='NHL')return false;
 if(p.pos==='G')return BWPC_GOALIE_CATEGORIES.filter(([,key])=>bwCardValidRank(bwCardGoalieRow(p,l,doc)?.[key])).length>=2||['sv','gaa','wRate','gsaxRate','xgaRate','hdsv'].filter(k=>bwCardPercentile(p,l,k)).length>=2;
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
 if(!root||l?.league!=='NHL')return;
 if(p.pos==='G'){bwCardLeagueLoad().then(doc=>{if(!root.isConnected||!bwCardGoalieTiles(p,l,doc))return;root.querySelector('.bwpc-grid').innerHTML=bwCardGoalieTiles(p,l,doc);root.querySelector('.bwpc-hockey-context').innerHTML=bwCardGoalieCaption(doc);root.closest('.bwpc-body').hidden=false;}).catch(()=>{});return;}
 Promise.all([bwCardLeagueLoad(),bwCardDeploymentLoad()]).then(([doc,deploy])=>{
  if(!root.isConnected||!bwCardHasAnalytics(p,l,doc,deploy))return;
  root.querySelector('.bwpc-hockey-grid').innerHTML=bwCardHockeyTiles(p,l,doc,deploy);
  root.querySelector('.bwpc-hockey-context').innerHTML=bwCardHockeyCaption(p,l,doc,deploy);
  root.closest('.bwpc-body').hidden=false;

 }).catch(()=>{});
}


/* Microstats layout: a source-aware registry, with no synthetic data. */
const BWPC_MICRO_GROUPS=[
 ['Shooting',[['goals','Goals'],['xGoals','MoneyPuck xG'],['shots','Shots on goal'],['shotsOffHDPasses','Shots off high-danger passes'],['hdShots','High-danger attempts'],['hdXG','High-danger xG'],['rebounds','Rebounds created'],['maxShotSpeed','Top shot speed']]],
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
 for(const [key,sourceKey] of Object.entries({goals:'goals',xGoals:'microXGoals',shots:'microShots',primaryAssists:'assists',hits:'microHits',hdShots:'microHDShots',hdXG:'microHDxG',rebounds:'microRebounds',secondaryAssists:'microSecondary',takeaways:'microTakeaways',giveaways:'microGiveaways'})){
  const m=row[sourceKey];if(!bwCardValidRank(m))continue;
  metrics[key]={rank:m.rank,source:'MoneyPuck.com',basis:'5v5 per 60 · '+m.v.toFixed(2)+' per 60 · '+m.n+' NHL positional peers · min. 200 min · updated '+String(doc.fetched).slice(0,10)};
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
function bwCardOverallRecord(p,l,doc){
 if(l?.league!=='NHL')return null;
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0);
 const row=doc?.overallModel==='season-performance-v1'&&doc?.overalls?.[id];
 const position=p.pos==='G'?'G':p.pos==='D'?'D':'F';
 if(row&&row.position===position&&Number.isInteger(row.rating)&&row.rating>=70&&row.rating<=95&&Number.isInteger(row.percentile)&&row.percentile>=0&&row.percentile<=100&&Number.isInteger(row.n)&&row.n>=(position==='G'?25:50)&&Number.isFinite(row.minutes)&&row.minutes>=(position==='G'?300:200)){
  return {rating:row.rating,provisional:row.provisional===true,automatic:true,percentile:row.percentile,n:row.n,minutes:row.minutes,date:String(doc.fetched||'').slice(0,10)};
 }
 if(Object.prototype.hasOwnProperty.call(BWPC_SEASON_RATINGS,p.name))return {rating:BWPC_SEASON_RATINGS[p.name],provisional:BWPC_PROVISIONAL_RATINGS.has(p.name),automatic:false,date:'2026-12-07'};
 return null;
}
function bwCardOverall(p,l,doc){return bwCardOverallRecord(p,l,doc)?.rating??null}
function bwCardOverallMarkup(p,l,doc){
 if(l?.league!=='NHL')return '<div class="bwpc-no-rating"></div>';
 const r=bwCardOverallRecord(p,l,doc),ovr=r?.rating??null;
 const tip=!r?'Not rated: insufficient qualifying NHL playing time.':r.automatic?'BoltWatch season performance model · '+r.percentile+'th positional percentile · '+r.n+' NHL peers · '+r.minutes.toFixed(1)+' '+(p.pos==='G'?'total':'5v5')+' minutes · data '+r.date+' · not an EA rating.':'Previously reviewed manual rating, '+r.date+' · automatic rating unavailable.';
 const label=!r?'UNRATED':r.provisional?'PROVISIONAL':r.automatic?'BOLT RATING':'REVIEWED';
 return '<div class="bwpc-rating bwpc-ovr '+(ovr===null?'neutral':ovr>=90?'elite':ovr>=80?'high':'middle')+'" data-rating-source="'+(!r?'none':r.automatic?'automatic':'reviewed')+'" title="'+esc(tip+(r?.provisional?' Limited sample.':''))+'"><small>OVR</small><strong>'+(ovr===null?'—':ovr)+'</strong><span>'+label+'</span></div>';
}
function bwCardHydrateOverall(d,p,l){
 if(l?.league!=='NHL')return;
 bwCardLeagueLoad().then(doc=>{
  if(!d.isConnected||d.querySelector('.bwpc-identity h2')?.firstChild?.textContent!==p.name)return;
  const node=d.querySelector('.bwpc-ovr');
  if(node)node.outerHTML=bwCardOverallMarkup(p,l,doc);
 }).catch(()=>{});
}

function bwCardMarkup(p,l){
 const goalie=p.pos==='G', useful=bwCardHasAnalytics(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc);
 const basics=goalie?[['GP',l?.gp],['W',l?.w],['GAA',bwCardNumber('gaa',l?.gaa)],['SV%',bwCardNumber('sv',l?.sv)],['GS',advValueSafe(p,l,'gs')],['SO',advValueSafe(p,l,'so')]]:[['GP',l?.gp],['G',l?.g],['A',l?.a],['PTS',l?pts(l):null],['P/GP',l?rate(l):null],['+/-',pmFormat(l?.pm)],['ATOI',l?advFormat('toi',advValue(p,l,'toi')):null]];
 const comparisons=goalie?[['Save %','sv'],['GAA','gaa'],['Wins / GP','wRate']]:[['Points / GP','ptsRate'],['Goals / GP','gRate'],['Assists / GP','aRate']];
 const advanced=goalie?[['GSAx / GP','gsaxRate'],['Expected GA / GP','xgaRate'],['High-danger SV%','hdsv']]:[['Shot attempts %','sat'],['Unblocked attempts %','usat'],['Goals above xG / GP','gaxRate'],['Expected goals / GP','ixgRate'],['Shooting %','shpct'],['Shots / GP','sogRate']];
 const boxes=p.pos!=='G'?bwCardHockeyTiles(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc):(bwCardGoalieTiles(p,l,bwCardLeagueData?.doc)||comparisons.concat(advanced).map(([label,k])=>{
  const v=bwCardMetric(p,l,k),pr=bwCardPercentile(p,l,k),sample=bwCardSample(p,l,k);
  return '<div class="bwpc-tile '+bwCardTone(pr?.rank)+'" title="'+esc((sample?sample.gp+' GP · ':'')+(pr?pr.n+' comparable tracked players':'Insufficient data'))+'"><small>'+esc(label)+'</small><strong>'+(pr?pr.rank+'%':'—')+'</strong><span>'+esc(bwCardNumber(k,v))+' · '+(pr?pr.n+' peers':'Unranked')+'</span></div>';
 }).join(''));
 const photo=playerPhoto(p);
 return '<article class="bwpc"><div class="bwpc-head">'+miniPortrait(p)+'<div class="bwpc-identity"><small>'+esc(l?.team||'Tampa Bay organization')+'</small><h2>'+esc(p.name)+rosterInjury(p.name)+'</h2><p>'+esc([p.pos,p.age?'Age '+p.age:null,l?.league].filter(Boolean).join(' · '))+'</p></div>'+bwCardOverallMarkup(p,l,bwCardLeagueData?.doc)+'<div class="bwpc-actions"><button type="button" class="bwpc-star '+(stars.has(p.name)?'on':'')+'" aria-label="'+(stars.has(p.name)?'Remove from':'Add to')+' watchlist" aria-pressed="'+stars.has(p.name)+'">'+(stars.has(p.name)?'★':'☆')+'</button><button type="button" class="btn close bwpc-close" id="close" aria-label="Close player profile" title="Close player profile">×</button></div></div><div class="bwpc-strip" style="--bwpc-count:'+basics.length+'">'+basics.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(fmt(v))+'</strong></div>').join('')+'</div><div class="bwpc-body"'+(useful?'':' hidden')+'><section id="bwpc-profile"><h3>Performance profile</h3><p class="bwpc-caption bwpc-hockey-context">'+(goalie?(bwCardGoalieTiles(p,l,bwCardLeagueData?.doc)?bwCardGoalieCaption(bwCardLeagueData.doc):'Tracked '+esc(l?.league||'league')+' goalies · min. 5 GP and 5 comparable players.'):bwCardHockeyCaption(p,l,bwCardLeagueData?.doc,bwCardDeploymentData?.doc))+'</p><div class="bwpc-grid '+(goalie?'':'bwpc-hockey-grid')+'">'+boxes+'</div><p class="bwpc-caption">'+(goalie?'Blue = higher percentile; red = lower percentile.':bwCardHockeyNote())+'</p></section><section id="bwpc-history"><h3>Season trends</h3><p class="bwpc-caption">Loading career statistics…</p></section></div>'+bwCardMicroMarkup(p,l,bwCardMicroCombined(p,l,bwCardLeagueData?.doc,bwCardEdgeCache?.doc))+'<footer class="bwpc-foot"><strong>BOLT<span>WATCH</span></strong><small>2026–27 regular season'+(photo?' · <a href="'+esc(photo[1])+'" target="_blank" rel="noopener">Photo source</a>':'')+'</small></footer></article>';
}
function advValueSafe(p,l,k){return l?advFormat(k,advValue(p,l,k)):'—'}
// Player card styles are loaded by index.html.
function bwCardStyles(){}

