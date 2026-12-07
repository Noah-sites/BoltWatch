let data=JSON.parse(JSON.stringify(INITIAL)),tab='All players',sort='pts',desc=true,sortActive=false,stars=new Set();try{stars=new Set(JSON.parse(localStorage.getItem('boltwatch-stars')||'[]'))}catch{};
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), isProspect=p=>!!(p.draft||p.development), isNHL=p=>p.lines.some(l=>l.league==='NHL'), pts=l=>l.g==null||l.a==null?null:l.g+l.a, fmt=x=>x==null?'—':x, rate=l=>l.gp&&pts(l)!=null?(pts(l)/l.gp).toFixed(2):'—';
// Injury labels use the same dated report shown in the sidebar; no independent status list.
function rosterInjury(name){const normName=s=>String(s).replace(/[’‘]/g,"'").trim();const labels={IR:'Injured reserve',O:'Out',DtD:'Day-to-day'};const report=$('injury-report');if(!report)return '';for(const card of report.querySelectorAll('.injury-card')){const who=card.querySelector('.injury-name'),status=card.querySelector('.injury-status')?.textContent.trim();if(who&&normName(who.firstChild?.textContent)===normName(name)&&Object.prototype.hasOwnProperty.call(labels,status)){return ' <small class="roster-injury '+status.toLowerCase()+'" title="'+labels[status]+' · see dated injury report" aria-label="'+labels[status]+'">'+status+'</small>'}}return ''}
const pmFormat=v=>Number.isInteger(v)?(v>0?'+'+v:String(v)):'—';
function livePlusMinus(x,l){if(Number.isInteger(x.pm))return x.pm;return l?.gp===x.gp&&l?.g===x.g&&l?.a===x.a&&Number.isInteger(l.pm)?l.pm:null}
const tabs=['All players','NHL','Prospects','Watchlist'];
const GROUPS={AHL:['AHL'],ECHL:['ECHL'],College:['NCAA'],Junior:['OHL','WHL','QMJHL','USHL'],Europe:['KHL','VHL','SHL','Liiga']};
const subTabs=['all','AHL','ECHL','College','Junior','Europe','Goalies'];
// NHL's rookie classifications as published by Draft Prospects Hockey, checked Dec 6, 2026.
const NHL_ROOKIES=new Set(["Sam O'Reilly","Lucas Mercuri","Dylan Duke"]);
function availableSubTabs(){return tab==='NHL'?['all','Rookies','Goalies']:subTabs}
let subTab='all';
function save(){try{localStorage.setItem('boltwatch-stars',JSON.stringify([...stars]))}catch{}}
function toggle(n){stars.has(n)?stars.delete(n):stars.add(n);save();render()}
window.addEventListener('storage',e=>{if(e.key==='boltwatch-stars'||e.key===null){try{stars=new Set(JSON.parse(localStorage.getItem('boltwatch-stars')||'[]'));render()}catch{}}});
function leagueMatch(l){return tab==='NHL'?l.league==='NHL':(GROUPS[subTab]?.includes(l.league)??true)}
// Combine traded skaters' distinct team stints within the same league; keep league splits.
function seasonLines(p,lines){
  const grouped=new Map();
  for(const l of lines){if(!grouped.has(l.league))grouped.set(l.league,[]);grouped.get(l.league).push(l)}
  return [...grouped.values()].flatMap(stints=>{
    if(stints.length===1||p.pos==='G'||new Set(stints.map(l=>l.team)).size!==stints.length)return stints;
    const sum=k=>stints.every(l=>Number.isFinite(l[k]))?stints.reduce((s,l)=>s+l[k],0):null;
    return [{...stints[0],team:stints.map(l=>l.team).join(' / '),gp:sum('gp'),g:sum('g'),a:sum('a'),pm:sum('pm'),w:null,gaa:null,sv:null,stints}];
  });
}
function rows(){const q=$('search').value.trim().toLowerCase(),pf=$('position').value;return data.flatMap(p=>{if(tab==='Prospects'&&!isProspect(p)||subTab==='Rookies'&&!NHL_ROOKIES.has(p.name)||(subTab==='Goalies')!==(p.pos==='G')||tab==='Watchlist'&&!stars.has(p.name)||pf&&(pf==='F'?['D','G'].includes(p.pos):p.pos!==pf))return [];if(q&&![p.name,p.pos,p.draft,...p.lines.flatMap(l=>[l.team,l.league])].join(' ').toLowerCase().includes(q))return [];let lines=p.lines.filter(l=>leagueMatch(l));if(tab==='Prospects'&&(subTab==='all'||subTab==='Goalies')){let minor=lines.filter(l=>l.league!=='NHL');if(minor.length)lines=minor}return seasonLines(p,lines).map(l=>({p,l}))})}
// Separate five-on-five on-ice sample; do not mix with ADV GP or individual shooting data.
function possessionRecord(p,l){return POSSESSION_SNAPSHOT[[p.name,l.league,l.team].join('|')]}
const LIVE_SUPPLEMENT={};
const LOG_SUPPLEMENT={};
SUPPLEMENT_SOURCES.officialLogs=['Official NHL game logs','https://www.nhl.com/stats/'];
function supplemental(p,l,k){const id=[p.name,l.league,l.team].join('|');return LOG_SUPPLEMENT[id]?.[k]??LIVE_SUPPLEMENT[id]?.[k]??ADVANCED_SUPPLEMENT[id]?.[k]??null}
function supplementalNote(p,l,k){const r=supplemental(p,l,k);return r?(SUPPLEMENT_SOURCES[r.source]?.[0]||r.source)+' · '+r.gp+' GP · '+r.date:''}
function advancedTitle(p,l,k){if(l.stints)return 'Combined team totals; incomplete statistics are omitted.';return supplementalNote(p,l,k)||((k==='sat'||k==='usat')&&possessionRecord(p,l)?(possessionRecord(p,l).provider||'onice')+' · five-on-five · '+possessionRecord(p,l).gp+' GP':advSource(p,l)?.join(' · ')||'Not available')}
const ADVANCED_SKATER_COLS=[['agp','ADV GP'],['toi','TOI/GP'],['ixg','ixG'],['gax','G−xG'],['sat','SAT%'],['usat','USAT%'],['sog','SOG'],['shpct','SH%'],['hits','HIT'],['blk','BLK'],['pim','PIM']];
const ADVANCED_GOALIE_COLS=[['agp','ADV GP'],['gs','GS'],['so','SO'],['xga','xGA'],['gsax','GSAx'],['hdsv','HD SV%']];
const advancedCols=goalie=>goalie?ADVANCED_GOALIE_COLS:ADVANCED_SKATER_COLS;
let advancedEnabled=false;try{advancedEnabled=localStorage.getItem('boltwatch-advanced')==='true'}catch{}
function advRecord(p,l){return ADVANCED_SNAPSHOT[[p.name,l.league,l.team].join('|')]}
function advSource(p,l){return ADVANCED_SOURCES[advRecord(p,l)?.source]||null}
function advValue(p,l,k){if(l.stints){if(k==='shpct'){const shots=advValue(p,l,'sog');return shots>0&&l.g!=null?100*l.g/shots:null}if(!['agp','sog','pim','hits','blk','ixg','xga','gax'].includes(k))return null;const values=l.stints.map(s=>advValue(p,s,k));return values.every(Number.isFinite)?values.reduce((a,b)=>a+b,0):null}if(k==='sat'||k==='usat')return possessionRecord(p,l)?.[k]??supplemental(p,l,k)?.v??null;return LOG_SUPPLEMENT[[p.name,l.league,l.team].join('|')]?.[k]?.v??advRecord(p,l)?.[k]??supplemental(p,l,k)?.v??null}
function advFormat(k,v){if(v==null)return '—';if(k==='toi')return Math.floor(v/60)+':'+String(v%60).padStart(2,'0');if(['shpct','hdsv','sat','usat'].includes(k))return v.toFixed(1)+'%';if(['gax','gsax'].includes(k))return (v>0?'+':'')+v.toFixed(2);if(['ixg','xga'].includes(k))return v.toFixed(2);return String(v)}
const POSITION_ORDER={C:0,RW:1,LW:2,F:3,D:4,G:5};
function sortval(r,key=sort){let {p,l}=r;return ({name:p.name,pos:POSITION_ORDER[p.pos]??null,league:l.league,gp:l.gp,g:l.g,a:l.a,pts:pts(l),pm:l.pm,rate:l.gp&&pts(l)!=null?pts(l)/l.gp:null,w:l.w,gaa:l.gaa,sv:l.sv})[key]??advValue(p,l,key)}
function compareValues(x,y,descending){if(x==null)return y==null?0:1;if(y==null)return -1;return(descending?-1:1)*(typeof x==='string'?x.localeCompare(y):x-y)}
function compareRows(a,b,key=sort,descending=desc){return compareValues(sortval(a,key),sortval(b,key),descending)||compareValues(sortval(a,'pts'),sortval(b,'pts'),true)||compareValues(sortval(a,'rate'),sortval(b,'rate'),true)||a.p.name.localeCompare(b.p.name)||a.l.league.localeCompare(b.l.league)||a.l.team.localeCompare(b.l.team)}
function leaderBlock(el,arr,metric){let max=Math.max(1,...arr.map(x=>metric(x)));el.innerHTML=arr.map(({p,l})=>`<div class="leader"><div><b>${esc(p.name)}${rosterInjury(p.name)}</b><small>${esc(l.league)} · ${esc(l.team)}</small></div><b class="pts">${metric({p,l})}</b></div><div class="bar"><i style="width:${metric({p,l})/max*100}%"></i></div>`).join('')}
function setViewSort(){const goalie=subTab==='Goalies';const allowed=['name','pos','league','gp',...(goalie?['w','gaa','sv']:['g','a','pts','rate','pm']),...(advancedEnabled?advancedCols(goalie).map(([k])=>k):[])];if(!sortActive||!allowed.includes(sort)){sort=goalie?'sv':'pts';desc=true;sortActive=false}}
function choose(t){if(!tabs.includes(t))return;tab=t;subTab='all';setViewSort();render()}
function chooseSub(t){if(!availableSubTabs().includes(t))return;subTab=t;if(t==='Goalies')$('position').value='';setViewSort();render()}
const SORT_LABELS={"name": "Player name", "pos": "Position", "league": "League", "gp": "Games played", "g": "Goals", "a": "Assists", "pts": "Points", "rate": "Points per game", "pm": "Plus/minus", "w": "Wins", "gaa": "Goals against average", "sv": "Save percentage",agp:"Advanced stats games played",toi:"Average time on ice per game",ixg:"Individual expected goals",gax:"Goals scored above expected (goals minus individual expected goals)",sat:"Shot attempts percentage (5-on-5)",usat:"Unblocked shot attempts percentage (5-on-5)",sog:"Shots on goal",shpct:"Shooting percentage",hits:"Hits",blk:"Blocked shots",pim:"Penalty minutes",gs:"Games started",so:"Shutouts",xga:"Expected goals against",gsax:"Goals saved above expected",hdsv:"High-danger save percentage (provider-defined high-danger shots)"};

// Phase 1: shared player portraits and leader cards. Existing data and refresh logic are unchanged.
const SAVED_NHL_PHOTO_IDS={"Ryan McDonagh":8474151,"John Carlson":8474590,"Victor Hedman":8475167,"Nikita Kucherov":8476453,"Yanni Gourde":8476826,"Zemgus Girgensons":8476878,"Andrei Vasilevskiy":8476883,"Scott Sabourin":8477149,"Jake Guentzel":8477404,"Brayden Point":8478010,"Erik Cernak":8478416,"Jansen Harkins":8478424,"Anthony Cirelli":8478519,"Brandon Hagel":8479542,"Jeffrey Viel":8479705,"Charle-Edouard D'Astous":8480426,"Pontus Holmberg":8480995,"Jakob Pelletier":8481592,"Ilya Mikheyev":8481624,"Max Crozier":8481719,"Nick Abruzzese":8481720,"Gage Goncalves":8482201,"Lucas Mercuri":8482518,"J.J. Moser":8482655,"Dylan Duke":8482663,"Emil Lilleberg":8482929,"Conor Geekie":8483447,"Dennis Hildeby":8483710,"Dominic James":8483752,"Sam O'Reilly":8484770};
function currentNhlPhoto(id){return ['https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/assets/player-headshots/nhl-20262027-'+Number(id)+'.png?v=b06a62237e47','https://www.nhl.com/player/'+Number(id),'NHL · Tampa Bay 2026–27','nhl']}
function affiliatePortrait(p){for(const [code,lg] of [['SYR','ahl'],['ORL','echl']]){const id=p.affiliateIds?.[code];if(Number.isInteger(id)&&id>0){return ['https://assets.leaguestat.com/'+lg+'/240x240/'+id+'.jpg',lg==='ahl'?'https://theahl.com/stats/player/'+id:'https://echl.com/stats/players',lg.toUpperCase()+' · league roster portrait','portrait','https://assets.leaguestat.com/'+lg+'/60x60/'+id+'.jpg']}}return null}
function playerPhoto(p){const known=SAVED_NHL_PHOTO_IDS[p.name];const id=known||(p.lines?.some(l=>l.league==='NHL')&&Number(p.id)>=8000000?Number(p.id):null);if(id)return currentNhlPhoto(id);const mapped=typeof PLAYER_PHOTOS!=='undefined'?PLAYER_PHOTOS[p.name]:null;if(mapped&&/^https:\/\/assets\.nhle\.com\/mugs\/nhl\/20262027\/TBL\/\d+\.png$/.test(mapped[0]))return currentNhlPhoto(mapped[0].match(/(\d+)\.png$/)[1]);return mapped&&['portrait','nhl'].includes(mapped[3])?mapped:affiliatePortrait(p)}
function miniPortrait(p){const photo=playerPhoto(p),initials=p.name.split(/\s+/).map(s=>s[0]).slice(0,2).join('');return '<span class="mini-portrait '+(photo?esc(photo[3]):'')+'"><span aria-hidden="true">'+esc(initials)+'</span>'+(photo?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="'+esc(photo[0])+'" data-fallback="'+esc(photo[4]||'')+'" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\'}else{this.hidden=true}">':'')+'</span>'}
function renderStatLeaders(r){const el=$('stat-leaders');if(!el)return;let pool=r, label=tab==='NHL'?'Tampa Bay':subTab==='all'?tab:subTab;const leagues=new Set(r.map(x=>x.l.league));if(leagues.size>1){const nhl=r.filter(x=>x.l.league==='NHL');if(nhl.length){pool=nhl;label='Tampa Bay · NHL'}else{el.innerHTML='<div class="leader-heading"><h2>Statistical leaders</h2><small>Select a single league to compare players.</small></div>';return}}const goalie=subTab==='Goalies';const specs=goalie?[['Wins','w',true],['Save percentage','sv',true],['Goals against average','gaa',false],['Games played','gp',true]]:[['Points','pts',true],['Goals','g',true],['Assists','a',true],['Games played','gp',true]];const cards=specs.map(([title,key,descending])=>{const best=pool.filter(x=>Number.isFinite(sortval(x,key))&&(!['sv','gaa'].includes(key)||x.l.gp>=3)).sort((a,b)=>compareRows(a,b,key,descending))[0];if(!best)return '<div class="stat-leader"><small>'+title+'</small><div class="leader-identity"><div><span>No available data</span><strong>—</strong></div></div></div>';let v=sortval(best,key);v=key==='sv'?(v*100).toFixed(1)+'%':key==='gaa'?v.toFixed(2):v;return '<button type="button" class="stat-leader" data-player="'+esc(best.p.name)+'"><small>'+title+'</small><div class="leader-identity">'+miniPortrait(best.p)+'<div><span>'+esc(best.p.name)+rosterInjury(best.p.name)+'</span><strong>'+v+'</strong></div></div></button>'}).join('');el.innerHTML='<div class="leader-heading"><h2>'+esc(label)+' · Leaders</h2><small>'+(goalie?'SV% / GAA: min. 3 GP':'Current filtered view')+'</small></div><div class="leader-cards">'+cards+'</div>'}

function render(){let r=rows();r.sort((a,b)=>compareRows(a,b));renderStatLeaders(r);$('tabs').innerHTML=tabs.map(t=>`<button class="tab ${tab===t?'active':''}" data-tab="${t}">${t==='All players'?'All':t}${t==='Watchlist'?` <span class="watchlist-count" aria-label="${stars.size} saved ${stars.size===1?'player':'players'}">${stars.size}</span>`:''}</button>`).join('');$('subtabs').hidden=false;$('position').hidden=subTab==='Goalies';$('position').disabled=subTab==='Goalies';$('subtabs').innerHTML=availableSubTabs().map(t=>`<button type="button" class="tab ${subTab===t?'active':''}" data-sub="${t}">${t==='all'?(tab==='NHL'?'Skaters':'All skaters'):t}</button>`).join('');let cols=[['name','Player'],['pos','POS'],['league','League'],['gp','GP'],['g','G'],['a','A'],['pts','PTS'],['rate','P/GP'],['pm','+/-'],['w','W'],['gaa','GAA'],['sv','SV%']];cols=cols.filter(([k])=>!(subTab==='Goalies'?['g','a','pts','rate','pm']:['w','gaa','sv']).includes(k));if(advancedEnabled)cols.push(...advancedCols(subTab==='Goalies'));$('advanced-note').hidden=!advancedEnabled;$('advanced-toggle').checked=advancedEnabled;$('thead').closest('.scroll').classList.toggle('advanced-wide',advancedEnabled);document.querySelector('main').classList.toggle('advanced-layout',advancedEnabled);$('thead').innerHTML='<tr>'+cols.map(([k,v])=>`<th scope="col" data-sort="${k}" aria-sort="${sort===k?(desc?'descending':'ascending'):'none'}"><button type="button" class="sort-button ${sort===k?'active':''}" title="${k==='pos'?'Position order: C, RW, LW, F, D, G. ':''}Sort ${SORT_LABELS[k]} ${sort===k?(desc?'ascending':'descending'):(['name','pos','league'].includes(k)?'ascending':'descending')}">${v}<span class="sort-arrow" aria-hidden="true">${sort===k?(desc?'↓':'↑'):''}</span></button></th>`).join('')+'</tr>';$('hint').textContent=`${new Set(r.map(x=>x.p.name)).size} players · ${r.length} season stat lines · Tap a column to sort; tap again to reverse. Select a player to view their profile.`;$('tbody').innerHTML=r.length?r.map(({p,l})=>{let values={name:`<div class="player-identity">${miniPortrait(p)}<button class="name" data-player="${esc(p.name)}">${esc(p.name)}${rosterInjury(p.name)}</button><button class="star ${stars.has(p.name)?'on':''}" data-star="${esc(p.name)}" type="button" title="${stars.has(p.name)?'Remove from watchlist':'Add to watchlist'}" aria-label="${stars.has(p.name)?'Remove':'Add'} ${esc(p.name)} ${stars.has(p.name)?'from':'to'} watchlist" aria-pressed="${stars.has(p.name)}">${stars.has(p.name)?'★':'☆'}</button></div><div class="team">${esc(l.team)}${p.affiliate?' · affiliate only':''}</div>`,pos:esc(p.pos),league:`<span class="tag">${esc(l.league)}</span>`,gp:fmt(l.gp),g:fmt(l.g),a:fmt(l.a),pts:`<span class="pts">${fmt(pts(l))}</span>`,rate:rate(l),pm:pmFormat(l.pm),w:fmt(l.w),gaa:l.gaa==null?'—':l.gaa.toFixed(2),sv:l.sv==null?'—':(l.sv*100).toFixed(1)+'%'};return '<tr>'+cols.map(([k])=>`<td class="${sort===k?'sorted-col':''}"${Object.prototype.hasOwnProperty.call(values,k)?'':` title="${esc(advancedTitle(p,l,k))}"`}>${Object.prototype.hasOwnProperty.call(values,k)?values[k]:advFormat(k,advValue(p,l,k))}</td>`).join('')+'</tr>'}).join(''):`<tr><td colspan="${cols.length}" class="empty">No matching players.</td></tr>`;let all=data.flatMap(p=>seasonLines(p,p.lines).map(l=>({p,l})));leaderBlock($('leaders'),all.filter(({l})=>l.league==='NHL'&&pts(l)!=null).sort((a,b)=>compareRows(a,b,'pts',true)).slice(0,5),x=>pts(x.l));leaderBlock($('prospects'),all.filter(({p,l})=>isProspect(p)&&l.league!=='NHL'&&pts(l)!=null&&l.gp>=8).sort((a,b)=>compareRows(a,b,'rate',true)).slice(0,5),x=>Number(rate(x.l)));}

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
  for(const url of ['data/card-percentiles.json','https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/card-percentiles.json']){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
   try{const res=await fetch(url,{cache:'no-store',signal:ctrl.signal});if(!res.ok)continue;const j=await res.json();if(j.schema===1&&j.season===20262027&&j.source==='MoneyPuck'&&j.players&&Object.keys(j.players).length>=200&&Number.isFinite(Date.parse(j.fetched))){bwCardLeagueData={doc:j,loaded:Date.now()};return j}}catch{}finally{clearTimeout(timer)}
  }
  return bwCardLeagueData?.doc||null;
 })();
 try{return await bwCardLeaguePending}finally{bwCardLeaguePending=null}
}

let bwCardDeploymentData=null,bwCardDeploymentPending=null;
function bwCardDeploymentLoad(){
 if(bwCardDeploymentData&&Date.now()-bwCardDeploymentData.loaded<300000)return Promise.resolve(bwCardDeploymentData.doc);
 if(bwCardDeploymentPending)return bwCardDeploymentPending;
 bwCardDeploymentPending=(async()=>{
  for(const url of ['data/card-deployment.json','https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/card-deployment.json']){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
   try{const res=await fetch(url,{cache:'no-store',signal:ctrl.signal});if(!res.ok)continue;const j=await res.json();if(j.schema===1&&j.season===20262027&&j.source==='onice.dev'&&j.players&&Object.keys(j.players).length>=200&&Number.isFinite(Date.parse(j.fetched))){bwCardDeploymentData={doc:j,loaded:Date.now()};return j}}catch{}finally{clearTimeout(timer)}
  }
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
  for(const url of ['data/card-edge.json','https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/card-edge.json']){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
   try{const r=await fetch(url,{cache:'no-store',signal:ctrl.signal});if(!r.ok)continue;const j=await r.json();if(j.schema===1&&j.season===20262027&&j.source==='NHL EDGE'&&j.players&&Number.isFinite(Date.parse(j.fetched))){bwCardEdgeCache={doc:j,loaded:Date.now()};return j}}catch{}finally{clearTimeout(timer)}
  }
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


/* BoltWatch OVR: current-season performance model, not an EA rating or percentile. */
function bwCardOverall(p,l,doc){
 if(l?.league!=='NHL'||p.pos==='G'||doc?.source!=='MoneyPuck'||doc.season!==20262027)return null;
 const row=doc.players?.[Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0)];
 const weights=p.pos==='D'?{evOff:20,evDef:40,goals:8,assists:17,finishing:5,microXGoals:5,penalties:5}:{evOff:30,evDef:15,goals:18,assists:25,finishing:7,microXGoals:5};
 let sum=0,total=0;for(const [k,w] of Object.entries(weights)){if(!bwCardValidRank(row?.[k]))return null;sum+=w*row[k].rank;total+=w}
 return Math.round(60+39*Math.pow(sum/total/100,.7));
}
function bwCardOverallMarkup(p,l,doc){
 const ovr=bwCardOverall(p,l,doc);
 if(l?.league!=='NHL'||p.pos==='G')return '<div class="bwpc-no-rating"></div>';
 const tip=ovr===null?'Overall rating requires 200 minutes at five-on-five and a complete league comparison.':'BoltWatch OVR: 60–99 current-season model, weighted positional MoneyPuck percentiles; not an official EA rating. On-ice rates include teammate effects.';
 return '<div class="bwpc-rating bwpc-ovr '+(ovr===null?'neutral':ovr>=90?'elite':ovr>=80?'high':'middle')+'" title="'+esc(tip)+'"><small>OVR</small><strong>'+(ovr===null?'—':ovr)+'</strong><span>BOLT RATING</span></div>';
}
function bwCardHydrateOverall(d,p,l){
 if(l?.league!=='NHL'||p.pos==='G')return;
 const root=d.querySelector('.bwpc-ovr');if(!root)return;
 bwCardLeagueLoad().then(doc=>{if(root.isConnected&&doc)root.outerHTML=bwCardOverallMarkup(p,l,doc)}).catch(()=>{});
}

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
 document.head.append(style);
}
function bwCardHistory(root,p){
 if(!root)return;
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0),goalie=p.pos==='G';
 const unavailable=async()=>{
  if(!root.isConnected)return;
  const line=bwCardLine(p),source=line?SOURCES[line.source]||line.source:'';
  const link=id>=8000000?' · <a href="https://www.nhl.com/player/'+id+'" target="_blank" rel="noopener">NHL career stats</a>':'';
  const summary=line?'<table class="bwpc-history-table"><tbody>'+(goalie?[['Games played',line.gp],['Save %',bwCardNumber('sv',line.sv)],['Wins',line.w],['GAA',bwCardNumber('gaa',line.gaa)]]:[['Games played',line.gp],['Points',pts(line)],['Goals',line.g],['Assists',line.a]]).map(([k,v])=>'<tr><th scope="row">'+esc(k)+'</th><td>'+esc(fmt(v))+'</td></tr>').join('')+'</tbody></table>':'';
  root.innerHTML='<h3>Season summary</h3><p class="bwpc-caption">'+esc(line?.league||'')+' · Current season · Career statistics unavailable'+link+'</p>'+summary+'<p class="bwpc-caption">'+esc(source)+'</p>';
  if(!window.BoltWatchPerformance||!Number.isInteger(id)||id<8000000||!p.lines.some(l=>l.league==='NHL'))return;
  try{
   const snap=await window.BoltWatchPerformance.snapshot();
   if(!root.isConnected)return;
   const entry=snap?.players?.[id];
   const games=(Array.isArray(entry?.games)?entry.games:[]).filter(g=>typeof g.gameDate==='string'&&Number.isInteger(g.gameId)).sort((a,b)=>a.gameDate.localeCompare(b.gameDate)||a.gameId-b.gameId).slice(-10);
   if(!games.length)return;
   const values=games.map(g=>goalie?(Number.isFinite(g.savePctg)?g.savePctg*100:null):(Number.isFinite(g.goals)&&Number.isFinite(g.assists)?g.goals+g.assists:null));
   if(!values.some(Number.isFinite))return;
   const hi=goalie?100:Math.max(1,...values.filter(Number.isFinite)),width=258/games.length,yy=v=>120-v/hi*92;
   const bars=values.map((v,i)=>Number.isFinite(v)?'<rect x="'+(37+i*width+width*.15)+'" y="'+yy(v)+'" width="'+width*.7+'" height="'+Math.max(1,120-yy(v))+'" rx="2" fill="#1760a9"><title>'+esc(games[i].gameDate+' · '+(goalie?v.toFixed(1)+'%':v+' points'))+'</title></rect>':'').join('');
   root.innerHTML='<h3>Recent form</h3><p class="bwpc-caption">'+(goalie?'Save percentage':'Points per game')+' · Last '+games.length+' NHL games</p><svg class="bwpc-history-svg" viewBox="0 0 320 148" role="img" aria-label="Recent game performance">'+[0,.5,1].map(f=>'<line x1="37" x2="295" y1="'+yy(hi*f)+'" y2="'+yy(hi*f)+'" stroke="#dce4ed"/><text x="32" y="'+(yy(hi*f)+3)+'" text-anchor="end" font-size="9" fill="#52657a">'+(goalie?Math.round(hi*f)+'%':Number((hi*f).toFixed(1)))+'</text>').join('')+bars+'<text x="37" y="137" font-size="9" fill="#52657a">Older</text><text x="295" y="137" text-anchor="end" font-size="9" fill="#52657a">Latest</text></svg><p class="bwpc-caption">Official NHL game logs · Career statistics unavailable'+link+'</p>'+summary;
  }catch{}
 };
 if(!Number.isInteger(id)||id<8000000||!p.lines.some(l=>l.league==='NHL')){unavailable();return}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 fetch('https://api-web.nhle.com/v1/player/'+id+'/landing',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(j=>{
  if(!root.isConnected)return;
  const seasons=new Map();
  for(const s of Array.isArray(j.seasonTotals)?j.seasonTotals:[]){
   if(s.leagueAbbrev!=='NHL'||s.gameTypeId!==2||!Number.isInteger(s.season)||!Number.isInteger(s.gamesPlayed)||s.gamesPlayed<=0)continue;
   const group=seasons.get(s.season)||[];group.push(s);seasons.set(s.season,group);
  }
  const values=[...seasons].sort((a,b)=>a[0]-b[0]).flatMap(([season,group])=>{
   // Do not average multiple goalie stints or double count totals.
   const total=group.find(s=>!s.teamName||/total|teams/i.test(s.teamName?.default||'')),g=total?[total]:group;
   if(goalie&&g.length!==1)return [];
   const gp=g.reduce((n,s)=>n+s.gamesPlayed,0),sum=k=>g.every(s=>Number.isFinite(s[k]))?g.reduce((n,s)=>n+s[k],0):null;
   const points=sum('points'),goals=sum('goals'),sv=g[0].savePctg;
   const v=goalie?(Number.isFinite(sv)?sv*100:null):(points===null?null:points/gp),v2=goalie?null:goals===null?null:goals/gp;
   return Number.isFinite(v)?[{label:String(season).slice(2,4)+'–'+String(season).slice(6,8),gp,v,v2}]:[];
  }).slice(-5);
  if(!values.length){unavailable();return}
  const hi=goalie?100:Math.max(1,Math.ceil(Math.max(...values.map(x=>x.v))*2)/2),xx=i=>values.length===1?166:37+i*258/(values.length-1),yy=v=>124-v/hi*99;
  const path=k=>values.map((x,i)=>Number.isFinite(x[k])?xx(i)+','+yy(x[k]):null).every(Boolean)?'<polyline points="'+values.map((x,i)=>xx(i)+','+yy(x[k])).join(' ')+'" fill="none" stroke="'+(k==='v'?'#1760a9':'#559c98')+'" stroke-width="2.8"/>':'';
  root.innerHTML='<h3>Season trends</h3><p class="bwpc-caption">'+(goalie?'NHL save percentage':'NHL points and goals per game')+' · up to 5 regular seasons</p><svg class="bwpc-history-svg" viewBox="0 0 320 154" role="img" aria-label="Season performance trend">'+[0,0.25,0.5,0.75,1].map(f=>'<line x1="37" x2="295" y1="'+yy(hi*f)+'" y2="'+yy(hi*f)+'" stroke="#dce4ed"/><text x="32" y="'+(yy(hi*f)+3)+'" text-anchor="end" font-size="9" fill="#52657a">'+(goalie?Math.round(hi*f)+'%':(hi*f).toFixed(2))+'</text>').join('')+path('v')+(!goalie?path('v2'):'')+values.map((x,i)=>'<circle cx="'+xx(i)+'" cy="'+yy(x.v)+'" r="3" fill="#1760a9"/>'+(!goalie&&Number.isFinite(x.v2)?'<circle cx="'+xx(i)+'" cy="'+yy(x.v2)+'" r="3" fill="#559c98"/>':'')+'<text x="'+xx(i)+'" y="143" text-anchor="middle" font-size="9" fill="#52657a">'+esc(x.label)+'</text>').join('')+'</svg><table class="bwpc-history-table"><thead><tr><th>Season</th><th>GP</th><th>'+(goalie?'SV%':'P/GP')+'</th>'+(!goalie?'<th>G/GP</th>':'')+'</tr></thead><tbody>'+values.map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+x.gp+'</td><td>'+x.v.toFixed(goalie?1:2)+(goalie?'%':'')+'</td>'+(!goalie?'<td>'+(Number.isFinite(x.v2)?x.v2.toFixed(2):'—')+'</td>':'')+'</tr>').join('')+'</tbody></table><p class="bwpc-caption">Blue: '+(goalie?'SV%':'P/GP · Teal: G/GP')+' · <a href="https://www.nhl.com/player/'+id+'" target="_blank" rel="noopener">Official NHL</a>. Current season may be partial.</p>';
 }).catch(unavailable).finally(()=>clearTimeout(timer));
}


/* Tabbed player profile: keep original chart and stat nodes, mount charts only on demand. */

let bwCareerCache=null,bwCareerPending=null;
function bwCareerLoad(){
 if(bwCareerCache&&Date.now()-bwCareerCache.time<300000)return Promise.resolve(bwCareerCache.data);
 if(bwCareerPending)return bwCareerPending;
 bwCareerPending=(async()=>{
  for(const url of ['data/player-careers.json','https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/player-careers.json']){
   const c=new AbortController(),timer=setTimeout(()=>c.abort(),5000);
   try{const r=await fetch(url,{cache:'no-store',signal:c.signal});if(!r.ok)continue;const j=await r.json();if(j.schema===1&&j.season===20262027&&j.players&&typeof j.players==='object'){bwCareerCache={data:j,time:Date.now()};return j}}catch{}finally{clearTimeout(timer)}
  }return bwCareerCache?.data||null;
 })().finally(()=>{bwCareerPending=null});return bwCareerPending;
}
function bwCareerRows(p,entry,type){
 const rows=(entry?.rows||[]).filter(r=>r.type===type&&Number.isInteger(r.season)&&Number.isInteger(r.gamesPlayed)&&r.league).map(r=>({...r}));
 if(type===2){
  const leagues=new Set(rows.filter(r=>r.season===20262027).map(r=>r.league.toUpperCase()));
  for(const l of p.lines||[]){
   if(leagues.has(String(l.league).toUpperCase())||!Number.isInteger(l.gp))continue;
   rows.push({season:20262027,type:2,league:l.league,team:l.team,gamesPlayed:l.gp,goals:l.g,assists:l.a,points:Number.isFinite(l.g)&&Number.isFinite(l.a)?l.g+l.a:null,plusMinus:l.pm,wins:l.w,goalsAgainstAvg:l.gaa,savePctg:l.sv,source:'BoltWatch'});
  }
 }
 return rows.sort((a,b)=>b.season-a.season||String(a.league).localeCompare(String(b.league))||String(a.team).localeCompare(String(b.team)));
}
function bwCareerSeason(v){return String(v).slice(0,4)+'–'+String(v).slice(-2)}
function bwCareerValue(r,k){
 const v=r?.[k];
 if(k==='points'&&!Number.isFinite(v)&&Number.isFinite(r?.goals)&&Number.isFinite(r?.assists))return String(r.goals+r.assists);
 if(k==='ppg')return Number.isFinite(r?.gamesPlayed)&&r.gamesPlayed>0&&Number.isFinite(r?.points)?(r.points/r.gamesPlayed).toFixed(2):'—';
 if(!Number.isFinite(v))return '—';
 if(k==='savePctg')return v>=0&&v<=1?(100*v).toFixed(1)+'%':'—';
 if(k==='goalsAgainstAvg')return v.toFixed(2);
 if(k==='plusMinus')return v>0?'+'+v:String(v);
 return String(v);
}
function bwCareerTable(rows,goalie,totals){
 const cols=goalie?[['GP','gamesPlayed'],['GS','gamesStarted'],['W','wins'],['L','losses'],['OTL','otLosses'],['GAA','goalsAgainstAvg'],['SV%','savePctg'],['SO','shutouts']]:[['GP','gamesPlayed'],['G','goals'],['A','assists'],['PTS','points'],['P/GP','ppg'],['+/-','plusMinus'],['PIM','pim'],['PPG','powerPlayGoals']];
 if(!rows.length)return '<p class="bwcareer-empty">No '+(goalie?'goaltending':'player')+' statistics available for this selection.</p>';
 const group=new Map();
 for(const r of rows){const k=r.league;if(!group.has(k))group.set(k,[]);group.get(k).push(r)}
 const sumKeys=goalie?['gamesPlayed','gamesStarted','wins','losses','otLosses','shutouts']:['gamesPlayed','goals','assists','points','plusMinus','pim','powerPlayGoals'];
 const totalsFor=rs=>{
  const seasons=new Map();
  for(const r of rs){const group=seasons.get(r.season)||[];group.push(r);seasons.set(r.season,group)}
  const use=[];
  for(const g of seasons.values()){
   const total=g.filter(r=>!r.team||/^(?:tot(?:al)?|all teams|\d+ teams|\d+tm)$/i.test(r.team));
   if(total.length===1&&g.length>1)use.push(total[0]);else if(total.length>1||new Set(g.map(r=>r.team)).size!==g.length)return null;else use.push(...g);
  }
  const t={};for(const k of sumKeys)if(use.every(r=>Number.isFinite(r[k])))t[k]=use.reduce((n,r)=>n+r[k],0);
  if(goalie&&use.every(r=>Number.isFinite(r.shotsAgainst)&&Number.isFinite(r.saves))){const sa=use.reduce((n,r)=>n+r.shotsAgainst,0);if(sa>0)t.savePctg=use.reduce((n,r)=>n+r.saves,0)/sa}
  return t;
 };
 const cells=r=>cols.map(([label,key])=>'<td'+(key==='points'||key==='savePctg'?' class="bwcareer-key"':'')+'>'+esc(bwCareerValue(r,key))+'</td>').join('');
 const leagueRows=[...group].sort((a,b)=>a[0]==='NHL'?-1:b[0]==='NHL'?1:a[0].localeCompare(b[0])).map(([league,rs])=>{
  const official=league==='NHL'&&totals&&Number.isFinite(totals.gamesPlayed),v=official?totals:totalsFor(rs);
  return v&&Number.isFinite(v.gamesPlayed)?'<tr><th scope="row" colspan="3">'+esc(league)+(official?' career':' listed totals')+'</th>'+cells(v)+'</tr>':'';
 }).join('');
 return '<div class="bwcareer-scroll"><table class="bwcareer-table"><thead><tr><th scope="col">Season</th><th scope="col">Team</th><th scope="col">League</th>'+cols.map(([label])=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr'+(r.season===20262027?' class="bwcareer-current"':'')+'><td>'+bwCareerSeason(r.season)+'</td><td>'+esc(r.team||'Total')+'</td><td>'+esc(r.league)+'</td>'+cells(r)+'</tr>').join('')+'</tbody>'+(leagueRows?'<tfoot>'+leagueRows+'</tfoot>':'')+'</table></div>';
}
function bwCareerMount(root,p){
 if(!root)return;
 root.innerHTML='<div class="bwcareer-title"><h3>Career statistics</h3><div class="bwcareer-switch" role="group" aria-label="Season type"><button type="button" data-career-type="2" aria-pressed="true">Regular season</button><button type="button" data-career-type="3" aria-pressed="false">Playoffs</button></div></div><div class="bwcareer-content"><p class="bwcareer-empty">Loading career statistics…</p></div><p class="bwcareer-source"></p>';
 let type=2,entry=null,loading=true;
 const paint=()=>{
  if(!root.isConnected)return;
  const rows=bwCareerRows(p,entry,type);
  root.querySelector('.bwcareer-content').innerHTML=bwCareerTable(rows,p.pos==='G',entry?.nhlTotals?.[type===2?'regularSeason':'playoffs']);
  root.querySelector('.bwcareer-source').innerHTML=(entry?'Source: <a href="https://www.nhl.com/player/'+Number(entry.id)+'" target="_blank" rel="noopener">NHL player statistics</a> · Updated '+esc(String(entry.updated||'').slice(0,10))+(rows.some(r=>r.source==='BoltWatch')?' · Current-season affiliate statistics: BoltWatch':'')+'. Historical league coverage varies.':'Current-season statistics only. Career history not available.')+' · Missing statistics: —.';
  for(const b of root.querySelectorAll('[data-career-type]'))b.setAttribute('aria-pressed',String(Number(b.dataset.careerType)===type));
 };
 root.querySelector('.bwcareer-switch').addEventListener('click',e=>{const b=e.target.closest('[data-career-type]');if(!b)return;type=Number(b.dataset.careerType);if(!loading)paint();else for(const x of root.querySelectorAll('[data-career-type]'))x.setAttribute('aria-pressed',String(x===b))});
 bwCareerLoad().then(j=>{entry=j?.players?.[p.name]||null;loading=false;paint()}).catch(()=>{loading=false;paint()});
}

function bwCardTabSpecs(p,l){return [['overview','Overview'],...(bwCardMicroEligible(p,l)?[['micro','Microstats']]:[]),...(l?.league==='NHL'?[['trends','Trends']]:[]),['stats','Stats'],['career','Career Stats']]}
function bwCardTabs(d,p,l){
 const card=d.querySelector('.bwpc'),body=card.querySelector('.bwpc-body'),history=body.querySelector('#bwpc-history'),micro=card.querySelector('#bwpc-micro'),chart=d.querySelector('#player-performance'),foot=card.querySelector('.bwpc-foot');
 const specs=bwCardTabSpecs(p,l),nav=document.createElement('div');nav.className='bwpc-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Player profile sections');
 const panels={};for(const [key,label] of specs){
  const b=document.createElement('button');b.type='button';b.id='bwpc-tab-'+key;b.dataset.cardTab=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','bwpc-panel-'+key);b.textContent=label;nav.append(b);
  const panel=document.createElement('section');panel.className='bwpc-panel';panel.id='bwpc-panel-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);panel.hidden=true;panels[key]=panel;
 }
 card.insertBefore(nav,body);for(const [key] of specs)card.insertBefore(panels[key],foot);
 panels.overview.append(body);
 const fallback=document.createElement('p');fallback.className='bwpc-overview-fallback';fallback.textContent=l?.league==='NHL'?'Performance percentiles are shown when a sufficient sample is available.':'See Stats for season totals and available advanced metrics.';panels.overview.append(fallback);
 if(panels.micro&&micro){
  panels.micro.append(micro);
  const paint=()=>{if(panels.micro.isConnected)panels.micro.innerHTML=bwCardMicroMarkup(p,l,bwCardMicroCombined(p,l,bwCardLeagueData?.doc,bwCardEdgeCache?.doc))};
  bwCardLeagueLoad().then(paint).catch(()=>{});bwCardEdgeLoad().then(paint).catch(()=>{});
 }
 if(panels.trends){if(chart)panels.trends.append(chart);if(history)panels.trends.append(history)}else{chart?.remove();history?.remove()}
 for(const node of [...d.children])if(node!==card)panels.stats.append(node);
 let trendsLoaded=false,careerLoaded=false;
 const activate=key=>{
  if(!panels[key])return;
  for(const [k] of specs){panels[k].hidden=k!==key;const b=nav.querySelector('[data-card-tab="'+k+'"]');b.setAttribute('aria-selected',String(k===key));b.tabIndex=k===key?0:-1}
  if(key==='trends'&&!trendsLoaded){trendsLoaded=true;if(history)bwCardHistory(history,p);if(chart&&window.BoltWatchPerformance)BoltWatchPerformance.mount(chart,p,Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0));else chart?.remove()}
  if(key==='career'&&!careerLoaded){careerLoaded=true;bwCareerMount(panels.career,p)}
  d.scrollTop=0;
 };
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-card-tab]');if(b)activate(b.dataset.cardTab)});
 nav.addEventListener('keydown',e=>{const b=e.target.closest('[data-card-tab]');if(!b)return;const i=specs.findIndex(([k])=>k===b.dataset.cardTab);let next;if(e.key==='ArrowRight')next=(i+1)%specs.length;else if(e.key==='ArrowLeft')next=(i+specs.length-1)%specs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=specs.length-1;else return;e.preventDefault();activate(specs[next][0]);nav.querySelector('[data-card-tab="'+specs[next][0]+'"]').focus()});
 activate(l?.league==='NHL'?'overview':'stats');
}

function show(n){let p=data.find(p=>p.name===n);if(!p)return;let d=$('detail');bwCardStyles();d.classList.add('bwpc-dialog');const chosen=bwCardLine(p);d.innerHTML=`${bwCardMarkup(p,chosen)}<p class="sub">${esc(p.draft|| (p.development?'Development watch':p.affiliate?'Affiliate coverage':'Organization player'))}</p><section id="player-performance" class="perf-panel" aria-label="Game-by-game performance"></section>${p.note?`<p class="notice">${esc(p.note)}</p>`:''}${p.lines.map(l=>`<div class="linecard"><b>${esc(l.team)} · ${esc(l.league)}</b><div class="detailgrid">${(p.pos==='G'?[['GP',l.gp],['W',l.w],['GAA',l.gaa],['SV%',l.sv==null?null:(l.sv*100).toFixed(1)+'%']]:[['GP',l.gp],['G',l.g],['A',l.a],['PTS',pts(l)],['P/GP',rate(l)],['+/-',pmFormat(l.pm)]]).map(([k,v])=>`<div><small>${k}</small><b>${fmt(v)}</b></div>`).join('')}</div><small class="notice">${esc(SOURCES[l.source]||l.source)}</small>${advancedCols(p.pos==='G').some(([k])=>advValue(p,l,k)!=null)?`<div class="linecard"><b class="advanced-stat-title">Advanced stats</b><div class="detailgrid">${advancedCols(p.pos==='G').map(([k,label])=>`<div><small title="${esc(SORT_LABELS[k])}">${label}</small><b title="${esc(advancedTitle(p,l,k))}">${advFormat(k,advValue(p,l,k))}</b></div>`).join('')}</div><small class="notice">${advSource(p,l)?`<a href="${esc(advSource(p,l)[1])}" rel="noopener" target="_blank">${esc(advSource(p,l)[0])}</a> · ${esc(advSource(p,l)[2])}; separate sample.` :''}</small>${advancedCols(p.pos==='G').filter(([k])=>(advRecord(p,l)?.[k]==null||LOG_SUPPLEMENT[[p.name,l.league,l.team].join('|')]?.[k])&&supplemental(p,l,k)).map(([k,label])=>`<small class="notice possession-source">${esc(label)}: <a href="${esc(SUPPLEMENT_SOURCES[supplemental(p,l,k).source][1])}" target="_blank" rel="noopener">${esc(supplementalNote(p,l,k))}</a></small>`).join('')}${possessionRecord(p,l)?`<small class="notice possession-source"><a href="${POSSESSION_SOURCE.url}" target="_blank" rel="noopener">${POSSESSION_SOURCE.name}</a> · ${POSSESSION_SOURCE.date} · 5-on-5 · SAT/USAT sample: ${possessionRecord(p,l).gp} GP.</small>`:''}</div>`:''}</div>`).join('')}<div class="topline"><a class="btn" href="https://www.eliteprospects.com/search/player?q=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Search player profile</a>${p.id?`<a class="btn" href="https://www.nhl.com/player/${p.id}" target="_blank" rel="noopener">NHL profile</a>`:''}</div>`;if(!d.open)d.showModal();$('close').onclick=()=>d.close();const star=d.querySelector('.bwpc-star');star.onclick=()=>{toggle(p.name);const saved=stars.has(p.name);star.textContent=saved?'★':'☆';star.classList.toggle('on',saved);star.setAttribute('aria-pressed',String(saved));star.setAttribute('aria-label',(saved?'Remove from':'Add to')+' watchlist')};bwCardTabs(d,p,chosen);bwCardHydrateOverall(d,p,chosen);if(p.pos!=='G')bwCardHydrateHockey($('bwpc-profile'),p,chosen)}
$('advanced-toggle').checked=advancedEnabled;$('advanced-toggle').addEventListener('change',()=>{advancedEnabled=$('advanced-toggle').checked;try{localStorage.setItem('boltwatch-advanced',String(advancedEnabled))}catch{}setViewSort();render()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('settings-menu').open){$('settings-menu').open=false;$('settings-menu').querySelector('summary').focus()}});document.addEventListener('click',e=>{if(!$('settings-menu').contains(e.target))$('settings-menu').open=false;let b=e.target.closest('[data-tab],[data-sub],[data-sort],[data-star],[data-player]');if(!b)return;if(b.dataset.tab)choose(b.dataset.tab);if(b.dataset.sub)chooseSub(b.dataset.sub);if(b.dataset.sort){if(sort===b.dataset.sort){desc=!desc;sortActive=true}else{sort=b.dataset.sort;desc=!['name','pos','league'].includes(sort);sortActive=true}render();document.querySelector('#thead [data-sort="'+sort+'"] button')?.focus({preventScroll:true})}if(b.dataset.star)toggle(b.dataset.star);if(b.dataset.player)show(b.dataset.player)});for(let k of ['search','position'])$(k).addEventListener(k==='search'?'input':'change',()=>{render()});$('clear').onclick=()=>{$('search').value='';$('position').value='';sortActive=false;choose('All players')};
$('csv').onclick=()=>{const goalie=subTab==='Goalies';const extra=advancedEnabled?advancedCols(goalie):[];const fields=['Player','Position','League','Team','GP',...(goalie?['W','GAA','SV%']:['G','A','PTS','P/GP','+/-']),...extra.map(([,label])=>label),...(advancedEnabled?['Advanced source','Advanced sample date / check','SAT/USAT source','SAT/USAT sample GP','SAT/USAT through','Supplemental metric sources']:[]),'Draft','Source'];let values=rows().sort((a,b)=>compareRows(a,b)).map(({p,l})=>[p.name,p.pos,l.league,l.team,l.gp,...(goalie?[l.w,l.gaa,l.sv==null?null:l.sv*100]:[l.g,l.a,pts(l),rate(l),Number.isInteger(l.pm)?l.pm:null]),...extra.map(([k])=>advValue(p,l,k)==null?'':advFormat(k,advValue(p,l,k))),...(advancedEnabled?[...(advSource(p,l)?[advSource(p,l)[0],advSource(p,l)[2]]:['','']),...(possessionRecord(p,l)?[possessionRecord(p,l).provider||POSSESSION_SOURCE.name,possessionRecord(p,l).gp,POSSESSION_SOURCE.date]:['','','']),extra.filter(([k])=>(advRecord(p,l)?.[k]==null||LOG_SUPPLEMENT[[p.name,l.league,l.team].join('|')]?.[k])&&supplemental(p,l,k)).map(([k,label])=>label+': '+supplementalNote(p,l,k)).join('; ')]:[]),p.draft,SOURCES[l.source]]);let csv=[fields,...values].map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='boltwatch.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
const aliases={'maxwellcrozier':'maxcrozier','emilmartinsenlilleberg':'emillilleberg','jeffviel':'jeffreyviel','janismosermoser':'jjmoser','janisjeromemoser':'jjmoser','janismoser':'jjmoser'};
async function loadPublishedNHL(manual=false){const b=$('refresh');if(manual){b.disabled=true;b.textContent='Refreshing…'}try{const j=await BoltWatchFeed.load(),feed=j.players;if(!Array.isArray(feed?.data)||feed.data.length<12)throw Error('Player feed unavailable');const next=JSON.parse(JSON.stringify(data));let updated=0,skipped=0;for(const x of feed.data){if(!x.name||!Number.isInteger(x.gp)||x.gp<0||x.gp>84||!['C','RW','LW','D','G','F'].includes(x.pos))continue;const key=aliases[norm(x.name)]||norm(x.name);let p=next.find(y=>y.id===x.id||norm(y.name)===key);let l=p?.lines.find(y=>y.league==='NHL'&&y.team==='Tampa Bay Lightning');if(l?.gp!=null&&x.gp<l.gp){skipped++;continue}if(x.pos==='G'?(!Number.isInteger(x.w)||x.w<0||x.w>x.gp):(!Number.isInteger(x.g)||!Number.isInteger(x.a)||x.g<0||x.a<0))continue;if(!p){p={name:x.name,pos:x.pos,lines:[]};next.push(p)}if(p.id!==x.id){p.id=x.id;updated++}const line={league:'NHL',team:'Tampa Bay Lightning',gp:x.gp,g:x.pos==='G'?null:x.g,a:x.pos==='G'?null:x.a,pm:x.pos==='G'?null:livePlusMinus(x,l),w:x.w??null,gaa:x.gaa??null,sv:x.sv??null,source:'live'};if(!l){p.lines.push(line);updated++}else if(JSON.stringify(l)!==JSON.stringify(line)){Object.assign(l,line);updated++}}data=next;$('status').textContent='NHL data updated '+BoltWatchFeed.stamp(feed.updated)+(skipped?' · some statistics pending':'')+'';if(updated)render();refreshOfficialLogs()}catch(e){if(manual)$('status').textContent='Showing last available NHL statistics'}finally{if(manual){b.disabled=false;b.textContent='Refresh NHL stats'}}}

let affiliateLoading=false;
async function loadPublishedAffiliates(){
  if(affiliateLoading||!window.BoltWatchAffiliates)return;
  affiliateLoading=true;
  try{
    const j=await BoltWatchAffiliates.load(), next=JSON.parse(JSON.stringify(data)), stamps=[];
    let changed=false;
    for(const [code,lg,team] of [['SYR','AHL','Syracuse Crunch'],['ORL','ECHL','Orlando Solar Bears']]){
      const feed=j.teams?.[code]?.players;
      if(!Array.isArray(feed?.data)||feed.data.length<13)continue;
      let skipped=0;
      for(const x of feed.data){
        if(typeof x.name!=='string'||!x.name.trim()||!Number.isInteger(x.id)||!Number.isInteger(x.gp)||x.gp<0||x.gp>84||!['C','LW','RW','D','G','F'].includes(x.pos))continue;
        if(x.pos==='G'?(!Number.isInteger(x.w)||x.w<0||x.w>x.gp||x.sv!=null&&(!Number.isFinite(x.sv)||x.sv<0||x.sv>1)):(!Number.isInteger(x.g)||!Number.isInteger(x.a)||x.g<0||x.a<0))continue;
        const key=aliases[norm(x.name)]||norm(x.name);
        let p=next.find(y=>y.affiliateIds?.[code]===x.id)||next.find(y=>norm(y.name)===key);
        if(p&&(p.pos==='G')!==(x.pos==='G'))continue;
        let l=p?.lines.find(y=>y.league===lg&&y.team===team);
        if(l?.gp!=null&&x.gp<l.gp){skipped++;continue}
        if(!p){p={name:x.name,pos:x.pos,age:null,affiliate:true,lines:[]};next.push(p);changed=true}
        p.affiliateIds={...p.affiliateIds,[code]:x.id};
        const skey=[p.name,lg,team].join('|'), vals=x.pos==='G'?{agp:x.gp,so:x.so}:{agp:x.gp,sog:x.sog,shpct:x.shpct,pim:x.pim};
        const extra=LIVE_SUPPLEMENT[skey]??={};for(const [k,v] of Object.entries(vals)){if(Number.isFinite(v)&&advRecord(p,{league:lg,team})?.[k]==null){const rec={v,gp:x.gp,source:code==='SYR'?'ahl':'echl',date:'Published '+feed.updated};if(JSON.stringify(extra[k])!==JSON.stringify(rec)){extra[k]=rec;changed=true}}}
        const line={league:lg,team,gp:x.gp,g:x.pos==='G'?null:x.g,a:x.pos==='G'?null:x.a,pm:x.pos==='G'?null:livePlusMinus(x,l),w:x.w??null,gaa:x.gaa??null,sv:x.sv??null,source:'affiliateLive'};
        if(!l){p.lines.push(line);changed=true}
        else if(Object.keys(line).some(k=>l[k]!==line[k])){Object.assign(l,line);changed=true}
      }
      stamps.push(lg+' '+BoltWatchFeed.stamp(feed.updated)+(skipped?' (some statistics pending)':''));
    }
    if(stamps.length){data=next;const el=$('affiliate-status');el.hidden=false;el.textContent='Affiliate data updated · '+stamps.join(' · ');if(changed)render()}
  }catch{}finally{affiliateLoading=false}
}
async function refreshOfficialLogs(){
 if(!window.BoltWatchPerformance?.snapshot)return;
 try{const snapshot=await BoltWatchPerformance.snapshot();if(!snapshot?.players)return;let changed=false;
 for(const p of data){const id=p.id||SAVED_NHL_PHOTO_IDS[p.name];const e=snapshot.players[id];for(const l of p.lines){if(l.league!=='NHL'||l.team!=='Tampa Bay Lightning')continue;
 const key=[p.name,l.league,l.team].join('|'),values=BoltWatchPerformance.seasonMetrics(e,l,p.pos==='G'),next={};
 for(const [k,v] of Object.entries(values))next[k]={v,gp:l.gp,source:'officialLogs',date:'Game logs through '+(e.games.filter(g=>g.teamAbbrev==='TBL').map(g=>g.gameDate).sort().at(-1)||'latest available statistics')};
 if(JSON.stringify(LOG_SUPPLEMENT[key]||{})!==JSON.stringify(next)){LOG_SUPPLEMENT[key]=next;changed=true}
 }}if(changed)render()}catch{}
}
$('refresh').onclick=()=>loadPublishedNHL(true);render();document.documentElement.classList.add("js-ready");if(window.BoltWatchFeed){loadPublishedNHL();BoltWatchFeed.watch(loadPublishedNHL);loadPublishedAffiliates();BoltWatchFeed.watch(loadPublishedAffiliates);refreshOfficialLogs();BoltWatchFeed.watch(refreshOfficialLogs)}
