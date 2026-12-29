/* BoltWatch rolling form and recorded OVR history. All statistics use published data. */
window.BoltWatchTrends=(()=>{
 const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),finite=x=>typeof x==='number'&&Number.isFinite(x);
 const sum=(rows,k)=>rows.length&&rows.every(g=>finite(g[k]))?rows.reduce((s,g)=>s+g[k],0):null;
 const toi=g=>typeof g.toi==='string'&&/^\d+:\d{2}$/.test(g.toi)?Number(g.toi.split(':')[0])+Number(g.toi.split(':')[1])/60:null;
 const rate=(rows,key)=>{
   if(!rows.length)return null;
   if(key==='sv'){const sa=sum(rows,'shotsAgainst'),ga=sum(rows,'goalsAgainst');return finite(sa)&&finite(ga)&&sa>0&&ga>=0&&ga<=sa?100*(sa-ga)/sa:null}
   if(key==='gaa'){const ga=sum(rows,'goalsAgainst'),ts=rows.map(toi);return finite(ga)&&ts.every(finite)&&ts.reduce((s,v)=>s+v,0)>0?60*ga/ts.reduce((s,v)=>s+v,0):null}
   if(key==='points'){const g=sum(rows,'goals'),a=sum(rows,'assists');return finite(g)&&finite(a)?(g+a)/rows.length:null}
   if(key==='saves'){const sa=sum(rows,'shotsAgainst'),ga=sum(rows,'goalsAgainst');return finite(sa)&&finite(ga)&&sa>=ga?(sa-ga)/rows.length:null}
   const v=sum(rows,key);return finite(v)?v/rows.length:null;
 };
 const dates=entry=>{const seen=new Set();return (Array.isArray(entry?.games)?entry.games:[]).filter(g=>g&&Number.isInteger(g.gameId)&&typeof g.gameDate==='string'&&g.teamAbbrev==='TBL'&&!seen.has(g.gameId)&&(seen.add(g.gameId),true)).sort((a,b)=>a.gameDate.localeCompare(b.gameDate)||a.gameId-b.gameId)};

 // NHL logs record appearances, including games interrupted by injury. Retain these
 // player ID / game ID pairs after a return. Never infer injury from low minutes.
 const injuryGames=new Set([
  '8477404/2026020623', // Guentzel https://www.nhl.com/lightning/news/the-backcheck-early-deficit-ends-with-bolts-loss-in-raleigh-dec-28-2026
  '8480426/2026020623', // D’Astous https://www.nhl.com/lightning/news/the-backcheck-early-deficit-ends-with-bolts-loss-in-raleigh-dec-28-2026
  '8482929/2026020024', // Lilleberg https://www.dailyfaceoff.com/players/news/emil-lilleberg/37940
  '8475167/2026020167', // Hedman https://www.nhl.com/news/tampa-bay-lightning-utah-mammoth-game-preview-october-24-2026
  '8476878/2026020177', // Girgensons https://www.cbssports.com/fantasy/hockey/news/lightnings-zemgus-girgensons-hurt-in-saturdays-game/
  '8478010/2026020280', // Point https://www.cbssports.com/fantasy/hockey/news/lightnings-brayden-point-wont-return-to-sundays-game/
  '8478416/2026020293', // Cernak https://www.dailyfaceoff.com/news/tampa-bay-lightning-anthony-cirelli-erik-cernak-out-columbus-blue-jackets-nhl
  '8478519/2026020293', // Cirelli https://thehockeynews.com/nhl/tampa-bay-lightning/latest-news/lightning-without-cirelli-cernak-and-gourde-against-blue-jackets
  '8483447/2026020316', // Geekie https://sports.yahoo.com/videos/lightning-injury-conor-geekie-ahead-005910079.html
  '8476878/2026020334', // Girgensons https://www.dailyfaceoff.com/news/tampa-bay-lightning-zemgus-girgensons-leaves-game-nhl-injury-news
  '8480995/2026020388', // Holmberg https://www.dailyfaceoff.com/news/tampa-bay-lightning-pontus-holmberg-out-month-lower-body-injury-nhl
  '8475167/2026020404', // Hedman https://www.nhl.com/lightning/news/tampa-bay-lightning-florida-panthers-game-preview-november-28-2026
  '8476453/2026020416', // Kucherov https://www.sportsnet.ca/nhl/article/lightnings-kucherov-leaves-vs-panthers-with-apparent-injury/
  '8484770/2026020445', // O’Reilly https://www.nhl.com/news/tampa-bay-lightning-montreal-canadiens-game-recap-december-2-2026
  '8482929/2026020469', // Lilleberg https://www.nhl.com/news/tampa-bay-lightning-ottawa-senators-game-recap-december-5-2026-x2831
  '8476883/2026020540', // Vasilevskiy https://www.nhl.com/lightning/news/topic/the-backcheck/the-backcheck-early-deficit-ends-with-lightning-loss-in-pittsburgh-dec-15-2026
 ]);
 const stockGames=(id,rows)=>rows.filter(g=>toi(g)!==0&&!injuryGames.has(id+'/'+g.gameId));

 function stockScore(recent,prior,pos){
  if(!Array.isArray(recent)||!Array.isArray(prior)||recent.length<5||recent.length!==prior.length)return null;
  const avg=(rows,k)=>rows.every(g=>typeof g[k]==="number"&&Number.isFinite(g[k]))?rows.reduce((s,g)=>s+g[k],0)/rows.length:null;
  const sv=rows=>{const sa=avg(rows,"shotsAgainst"),ga=avg(rows,"goalsAgainst");return sa!==null&&ga!==null&&sa>0&&ga>=0&&ga<=sa?(sa-ga)/sa:null};
  const gaa=rows=>{const ga=avg(rows,"goalsAgainst"),ts=rows.map(g=>typeof g.toi==="string"&&/^\d+:[0-5]\d$/.test(g.toi)?Number(g.toi.split(":")[0])+Number(g.toi.split(":")[1])/60:null);return ga!==null&&ts.every(t=>t!==null)&&ts.reduce((s,t)=>s+t,0)>0?60*ga*rows.length/ts.reduce((s,t)=>s+t,0):null};
  const defs=pos==="G"?[[sv,.025,.8,1],[gaa,1,.2,-1]]:pos==="D"?[["goals",.35,.20,1],["assists",.5,.35,1],["shots",1.5,.30,1],["plusMinus",1,.15,1]]:[["goals",.5,.35,1],["assists",.5,.35,1],["shots",1.5,.20,1],["plusMinus",1,.10,1]];
  let total=0;
  for(const [key,scale,weight,sign] of defs){const get=typeof key==="function"?key:rows=>avg(rows,key);const x=get(recent),y=get(prior);if(x===null||y===null||!Number.isFinite(x)||!Number.isFinite(y))return null;total+=weight*Math.tanh(sign*(x-y)/scale);}
  return Math.round((50+50*total)*10)/10;
}
 function stockSeries(rows,pos,win){
  return rows.map((g,i)=>({v:i+1>=2*win?stockScore(rows.slice(i+1-win,i+1),rows.slice(i+1-2*win,i+1-win),pos):null}));
}
 function stockMarkup(rows,pos,win,paused){
  const values=stockSeries(rows,pos,win),last=values.at(-1)?.v,prev=values.at(-2)?.v;
  const change=finite(last)&&finite(prev)?last-prev:null;
  const label=pos==='G'?'Save percentage 80%, goals-against rate 20%':pos==='D'?'Goals 20%, assists 35%, shots 30%, plus/minus 15%':'Goals 35%, assists 35%, shots 20%, plus/minus 10%';
  const status=paused?'<p class="bwt-note">Stock Watch paused while on the injury report.'+(rows.length?' Last eligible game was '+esc(dateLabel(rows.at(-1).gameDate))+'.':'')+'</p>':'';
  return '<h3>Stock Watch</h3>'+status+'<p class="bwt-note">Last '+win+' games vs the preceding '+win+'. Games missed or left due to injury don’t count. 50 = neutral. Above 50 indicates improving form.</p><div class="bwt-kpis"><div><small>FORM INDEX</small><strong>'+ (finite(last)?last.toFixed(1):'—')+'</strong></div><div><small>LAST GAME CHANGE</small><strong class="'+(change>0?'bwt-up':change<0?'bwt-down':'')+'">'+(finite(change)?signed(change):'—')+'</strong></div><div><small>WINDOW</small><strong>'+win+'</strong></div></div><div class="bwt-chart">'+(values.some(x=>finite(x.v))?chart(values,{labels:rows.map(g=>dateLabel(g.gameDate)),baseline:50,lower:0,upper:100}):'<p class="bwt-note">A minimum of '+(2*win)+' appearances with complete required statistics is needed.</p>')+'</div><p class="bwt-note">'+label+'. Plus/minus is team-influenced, not an isolated defensive measure. Model v1 uses published Tampa Bay logs.</p>';
 }
 const defs={skaters:[['points','Points / GP'],['goals','Goals / GP'],['assists','Assists / GP'],['shots','Shots / GP']],goalies:[['sv','Save %'],['gaa','GAA'],['saves','Saves / GP'],['shotsAgainst','Shots against / GP']]};
 const fmt=(v,key)=>finite(v)?v.toFixed(key==='sv'?1:2)+(key==='sv'?'%':''):'—', signed=v=>(v>0?'+':'')+v.toFixed(2);
 const dateLabel=d=>{const t=new Date(d+'T12:00:00Z');return finite(+t)?t.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):d};
 const valid=j=>j?.schema===1&&j.season===20262027;
 let historyCache=null;
 async function loadHistory(){
  const j=await BoltWatchData.load('ovr-history.json',j=>valid(j)&&j.model==='season-performance-v1'&&Array.isArray(j.days),{timeout:9000});
  if(j)historyCache=j;
  return historyCache;
 }
 // Use actual date coordinates for rating history, equal game spacing for rolling averages.
 function chart(values,{labels=[],bars=null,baseline=null,history=false,unit='',lower=null,upper=null}={}){
  const compact=history&&values.filter(x=>finite(x?.v)).length<5,W=400,H=compact?108:190,L=43,R=12,T=14,B=30,all=values.map(x=>x?.v).filter(finite).concat((bars||[]).filter(finite),finite(baseline)?[baseline]:[]);
  if(!all.length)return '<p class="bwt-note">No complete statistical sample for this selection.</p>';
  let lo=lower??Math.min(0,...all),hi=upper??Math.max(1,...all);
  if(history){lo=Math.max(65,Math.min(...all)-2);hi=Math.min(100,Math.max(...all)+2)}
  if(hi<=lo)hi=lo+1;
  const y=v=>T+(hi-v)/(hi-lo)*(H-T-B),n=values.length,x=i=>L+(W-L-R)*(n<=1?.5:i/(n-1));
  let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(history?'Recorded overall history':'Rolling average chart')+'">';
  const tickCount=compact?2:4;for(let i=0;i<=tickCount;i++){const v=lo+(hi-lo)*i/tickCount,yy=y(v);s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'" stroke="#35506b" stroke-opacity=".65"/><text x="'+(L-5)+'" y="'+(yy+3)+'" text-anchor="end" font-size="13" fill="#adbed3">'+esc(v.toFixed(history?0:1)+unit)+'</text>'}
  if(bars)bars.forEach((v,i)=>{if(finite(v)){const base=y(lo),yy=y(v);s+='<rect x="'+(x(i)-Math.min(5,140/n))+'" y="'+Math.min(yy,base)+'" width="'+Math.min(10,280/n)+'" height="'+Math.abs(base-yy)+'" fill="#7299bf" opacity=".32"/>'}});
  if(finite(baseline))s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(baseline)+'" y2="'+y(baseline)+'" stroke="#aab8c6" stroke-dasharray="5 4"/>';
  let seg=[];const flush=()=>{if(seg.length>=2)s+='<polyline points="'+(history?seg.flatMap((point,i)=>i?[point.split(',')[0]+','+seg[i-1].split(',')[1],point]:[point]).join(' '):seg.join(' '))+'" fill="none" stroke="#70b9ff" stroke-width="2.5" stroke-linejoin="round"/>';seg=[]};
  values.forEach((v,i)=>{if(!finite(v?.v)){flush();return}seg.push(x(i)+','+y(v.v))});flush();
  values.forEach((v,i)=>{if(finite(v?.v)){s+='<circle cx="'+x(i)+'" cy="'+y(v.v)+'" r="'+(history?3:2)+'" fill="#70b9ff"><title>'+esc((labels[i]||'Game '+(i+1))+': '+v.v.toFixed(history?0:2)+unit)+'</title></circle>'}});
  [...new Set([0,Math.floor((n-1)/2),n-1])].filter(i=>i>=0).forEach(i=>{s+='<text x="'+x(i)+'" y="'+(H-10)+'" text-anchor="'+(n===1?'middle':i===0?'start':i===n-1?'end':'middle')+'" font-size="13" fill="#adbed3">'+esc(labels[i]||String(i+1))+'</text>'});
  return s+'</svg>';
 }
 function rolling(root,p,id){
  root.innerHTML='<h3>Rolling averages</h3><p class="bwt-note">Loading verified Tampa Bay game logs…</p>';
  const goalie=p.pos==='G',options=defs[goalie?'goalies':'skaters'];let key=options[0][0],win=5,rows=[];
  function paint(){if(!root.isConnected)return;const recent=rows.length>=win?rate(rows.slice(-win),key):null,season=rate(rows,key),diff=finite(recent)&&finite(season)?recent-season:null;const values=rows.map((_,i)=>({v:i+1>=win?rate(rows.slice(i+1-win,i+1),key):null}));const bars=rows.map(g=>rate([g],key));const bounds=key==='sv'?{lower:0,upper:100}:{};const label=options.find(o=>o[0]===key)[1];
   root.innerHTML='<div class="bwt-head"><h3>Rolling averages</h3><select aria-label="Rolling window" class="bwt-window">'+[5,10,20].map(n=>'<option value="'+n+'"'+(n===win?' selected':'')+'>'+n+' games</option>').join('')+'</select></div><div class="bwt-metrics" role="group" aria-label="Rolling statistic">'+options.map(([k,l])=>'<button type="button" data-bwt-metric="'+k+'" aria-pressed="'+(k===key)+'">'+esc(l)+'</button>').join('')+'</div><div class="bwt-kpis"><div><small>LAST '+win+'</small><strong>'+fmt(recent,key)+'</strong></div><div><small>SEASON</small><strong>'+fmt(season,key)+'</strong></div><div><small>DIFFERENCE</small><strong class="'+(finite(diff)&&diff!==0?((key==='gaa'?-diff:diff)>0?'bwt-up':'bwt-down'):'')+'">'+(finite(diff)?signed(diff)+(key==='sv'?' pp':''):'—')+'</strong></div></div><div class="bwt-chart">'+chart(values,{labels:rows.map(g=>dateLabel(g.gameDate)),bars,baseline:season,unit:key==='sv'?'%':'',...bounds})+'</div><div class="bwt-legend">Blue line: rolling '+esc(label)+' · bars: individual games · dashed: season average</div><p class="bwt-note">'+rows.length+' Tampa Bay appearances in published logs. Full windows only.'+(rows.length<win?' Not enough games for this window.':'')+(key==='sv'?' Save percentage is weighted by shots faced.':key==='gaa'?' GAA is weighted by time on ice.':'')+'</p>';
   root.querySelector('.bwt-window').onchange=e=>{win=Number(e.target.value);paint()};root.querySelectorAll('[data-bwt-metric]').forEach(b=>b.onclick=()=>{key=b.dataset.bwtMetric;paint()});
  }
  BoltWatchPerformance.snapshot().then(j=>{if(!root.isConnected)return;rows=dates(j?.players?.[id]);if(rows.length)paint();else root.querySelector('.bwt-note').textContent='No published Tampa Bay game logs.'}).catch(()=>{if(root.isConnected)root.querySelector('.bwt-note').textContent='Game logs unavailable.'});
 }
 function stock(root,p,id){
  root.innerHTML='<h3>Stock Watch</h3><p class="bwt-note">Loading game logs…</p>';
  let win=5;
  BoltWatchPerformance.snapshot().then(j=>{
   if(!root.isConnected)return;
   const rows=stockGames(id,dates(j?.players?.[id]));
   const paused=reportedInjuries.has(injuryKey(p.name));
   function paint(){root.innerHTML='<label class="bwt-picker">Window <select aria-label="Stock Watch window">'+[5,10,20].map(n=>'<option value="'+n+'"'+(n===win?' selected':'')+'>'+n+' games</option>').join('')+'</select></label>'+stockMarkup(rows,p.pos,win,paused);root.querySelector('select').onchange=e=>{win=Number(e.target.value);paint()}}
   paint();
  }).catch(()=>{if(root.isConnected)root.querySelector('.bwt-note').textContent='Game logs unavailable.'});
 }
 function ratingHistory(root,p,id){
  root.innerHTML='<h3>Overall rating history</h3><p class="bwt-note">Loading recorded daily ratings…</p>';let days=[],win=30;
  function paint(){if(!root.isConnected)return;const last=days.at(-1)?.date;if(!last)return;const cutoff=new Date(last+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-win+1);const dayMap=new Map(days.map(d=>[d.date,d]));const observed=days.filter(d=>d.date>=cutoff.toISOString().slice(0,10));const vals=[];if(observed.length){const d=new Date(observed[0].date+'T12:00:00Z');while(d.toISOString().slice(0,10)<=last&&vals.length<=366){const day=d.toISOString().slice(0,10),v=dayMap.get(day)?.ratings?.[id];vals.push({date:day,v:Number.isInteger(v)&&v>=70&&v<=95?v:null});d.setUTCDate(d.getUTCDate()+1)}}const available=vals.filter(x=>finite(x.v)),first=available[0],end=available.at(-1),change=available.length>=2?end.v-first.v:null;
   root.innerHTML='<div class="bwt-head"><h3>Overall rating history</h3><select class="bwt-history-window" aria-label="Rating history range">'+[7,30,90,366].map(n=>'<option value="'+n+'"'+(n===win?' selected':'')+'>'+(n===366?'Season':n+' days')+'</option>').join('')+'</select></div><div class="bwt-kpis"><div><small>LAST RECORDED OVR</small><strong>'+(end?.v??'—')+'</strong></div><div><small>CHANGE</small><strong class="'+(change>0?'bwt-up':change<0?'bwt-down':'')+'">'+(change===null?'—':(change>0?'+':'')+change)+'</strong></div><div><small>OBSERVED DAYS</small><strong>'+available.length+'</strong></div></div><div class="bwt-chart">'+(available.length>1?chart(vals,{labels:vals.map(x=>dateLabel(x.date)),history:true}):'<p class="bwt-note">'+(available.length?'One recorded observation · '+dateLabel(end.date):'No automatic ratings recorded for this player in this period.')+'</p>')+'</div><p class="bwt-note">'+(available.length<2?'Rating history begins with actual archived snapshots; changes require at least two recorded days. ':'')+'Daily Eastern-time snapshots of the same BoltWatch model. Missing dates are gaps, not interpolated ratings.</p>';
   root.querySelector('.bwt-history-window').onchange=e=>{win=Number(e.target.value);paint()};
  }
  loadHistory().then(j=>{if(!root.isConnected)return;days=(j?.days||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&finite(Date.parse(d.date))&&d.ratings).sort((a,b)=>a.date.localeCompare(b.date));if(days.length)paint();else root.querySelector('.bwt-note').textContent='No archived automatic ratings yet.'}).catch(()=>{if(root.isConnected)root.querySelector('.bwt-note').textContent='Rating history unavailable.'});
 }
 let homeBusy=false,homeMode='skaters',homeWin=5,homeMetric='production',homeData=null;
 function homePaint(){
  const root=$('bw-trending');if(!root||!homeData)return;
  const [nhl,logs]=homeData,goalie=homeMode==='goalies',key=goalie?'sv':'points',form=homeMetric==='form';
  const candidates=(nhl.players?.data||[]).filter(p=>goalie?p.pos==='G':p.pos!=='G').flatMap(p=>{
   if(reportedInjuries.has(injuryKey(p.name)))return [];
   // Validate official totals before removing interrupted games from both windows and the season rate.
   const all=dates(logs.players?.[p.id]);
   if(all.length!==p.gp||(!goalie&&(sum(all,'goals')!==p.g||sum(all,'assists')!==p.a)))return [];
   const rows=stockGames(p.id,all);
   if(rows.length<homeWin*2)return [];
   const series=form?stockSeries(rows,p.pos,homeWin).slice(-10).map(x=>x.v):rows.slice(-10).map(g=>rate([g],key));
   const base=form?50:rate(rows,key),last=form?series.at(-1):rate(rows.slice(-homeWin),key);
   return finite(base)&&finite(last)?[{name:p.name,base,last,delta:last-base,series}]:[];
  }).sort((a,b)=>b.delta-a.delta||a.name.localeCompare(b.name));
  const limit=goalie?2:3,hot=candidates.filter(p=>p.delta>0).slice(0,limit),cold=candidates.filter(p=>p.delta<0).slice(-limit).reverse(),flat=candidates.filter(p=>p.delta===0).slice(0,limit);
  function spark(values){
   const valid=values.filter(finite);if(valid.length<2)return '';
   const min=form?0:Math.min(...valid),max=form?100:Math.max(min+1,...valid),n=values.length;
   const pts=values.map((v,i)=>finite(v)?(2+i*56/Math.max(1,n-1))+','+(21-(v-min)/(max-min)*18):null);
   const segments=pts.join(';').split(/;{2,}/).map(x=>x.split(';').filter(Boolean)).filter(x=>x.length>=2);
   return '<svg class="bwt-spark" viewBox="0 0 60 24" aria-hidden="true">'+segments.map(x=>'<polyline points="'+x.join(' ')+'" fill="none" stroke="currentColor" stroke-width="1.6"/>').join('')+'</svg>';
  }
  const row=p=>'<div class="bwt-home-row"><div><strong>'+esc(p.name)+'</strong><small>'+(form?'Form index '+p.last.toFixed(1):fmt(p.last,key)+' recent · '+fmt(p.base,key)+' season')+'</small></div><span class="bwt-spark-wrap">'+spark(p.series)+'</span><b class="'+(p.delta>0?'bwt-up':p.delta<0?'bwt-down':'')+'">'+signed(p.delta)+(!form&&goalie?' pp':'')+'</b></div>';
  const open=root.querySelector('.bwt-home-details')?.open;
  const focused=root.contains(document.activeElement)?document.activeElement.id:'';
  const preview=[[hot[0],'Rising'],[cold[0],'Cooling'],[!hot.length&&!cold.length?flat[0]:null,'Steady']]
   .filter(([p])=>p)
   .map(([p,label])=>'<div class="bw-h-leader"><div class="bw-h-leader-info"><small>'+label+'</small><strong>'+esc(p.name)+'</strong></div><b class="'+(p.delta>0?'bwt-up':p.delta<0?'bwt-down':'')+'">'+signed(p.delta)+(!form&&goalie?' pp':'')+'</b></div>').join('');
  const metric=form?'Form index change':goalie?'Save percentage vs season':'Points per game vs season';
  root.innerHTML='<p class="bw-h-note">Last '+homeWin+' games played · '+metric+'</p>'+
   (preview||'<p class="bw-h-note">No eligible players have enough matching games for this window.</p>')+
   '<details class="bwt-home-details"'+(open?' open':'')+'><summary id="bwt-home-details-label">Trends and filters</summary>'+
   '<div class="bwt-home-controls"><select aria-label="Trend metric" id="bwt-home-metric"><option value="production">Production</option><option value="form">Form index</option></select><select aria-label="Trend player type" id="bwt-home-mode"><option value="skaters">Skaters</option><option value="goalies">Goalies</option></select><select aria-label="Trend window" id="bwt-home-win"><option value="5">Last 5</option><option value="10">Last 10</option></select></div><p class="bwt-note">'+(form?'Form index vs preceding window · 50 = neutral':(goalie?'Save percentage (percentage-point change)':'Points per game (absolute change)')+' vs season average')+'.</p>'+
   (hot.length?'<h4>Rising</h4>'+hot.map(row).join(''):'')+(cold.length?'<h4>Cooling</h4>'+cold.map(row).join(''):'')+(flat.length&&!hot.length&&!cold.length?'<h4>Steady</h4>'+flat.map(row).join(''):'')+
   '<p class="bwt-note">'+candidates.length+(candidates.length===1?' qualifying NHL player':' qualifying NHL players')+' · minimum '+homeWin*2+' games. Players on the injury report are paused. Games missed or left due to injury don’t count.</p></details>';
  for(const [id,value,set] of [['bwt-home-metric',homeMetric,v=>homeMetric=v],['bwt-home-mode',homeMode,v=>homeMode=v],['bwt-home-win',String(homeWin),v=>homeWin=Number(v)]]){const control=$(id);control.value=value;control.onchange=e=>{set(e.target.value);homePaint()}}
  if(focused)$(focused)?.focus({preventScroll:true});
 }
 async function home(){const root=$('bw-trending');if(!root||document.documentElement.dataset.bwView!=='home'||homeBusy)return;homeBusy=true;try{const [n,l]=await Promise.all([BoltWatchFeed.load(),BoltWatchPerformance.snapshot()]);if(n&&l){homeData=[n,l];homePaint()}else if(!homeData)root.textContent='Trend data unavailable.'}catch{if(!homeData)root.textContent='Trend data unavailable.'}finally{homeBusy=false}}
 function start(){home();if(window.BoltWatchFeed)BoltWatchFeed.watch(home);window.addEventListener('hashchange',home)}
 return {rolling,stock,ratingHistory,start,rate,dates};
})();
BoltWatchTrends.start();
