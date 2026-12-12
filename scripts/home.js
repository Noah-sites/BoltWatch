
(function(){
const q=id=>document.getElementById(id), home=q('bw-home');if(!home)return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const codes={"anaheim ducks":"ANA","boston bruins":"BOS","buffalo sabres":"BUF","calgary flames":"CGY","carolina hurricanes":"CAR","chicago blackhawks":"CHI","colorado avalanche":"COL","columbus blue jackets":"CBJ","dallas stars":"DAL","detroit red wings":"DET","edmonton oilers":"EDM","florida panthers":"FLA","los angeles kings":"LAK","minnesota wild":"MIN","montreal canadiens":"MTL","nashville predators":"NSH","new jersey devils":"NJD","new york islanders":"NYI","new york rangers":"NYR","ottawa senators":"OTT","philadelphia flyers":"PHI","pittsburgh penguins":"PIT","san jose sharks":"SJS","seattle kraken":"SEA","st. louis blues":"STL","tampa bay lightning":"TBL","toronto maple leafs":"TOR","utah mammoth":"UTA","vancouver canucks":"VAN","vegas golden knights":"VGK","washington capitals":"WSH","winnipeg jets":"WPG"};
const code=n=>codes[String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()]||'';
const crest=(c,cl)=>c?'<img class="'+cl+'" src="https://assets.nhle.com/logos/nhl/svg/'+c+'_dark.svg" alt="" onerror="this.hidden=true">':'';
const date=s=>new Date(s).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'});
const time=s=>new Date(s).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
const day=s=>new Date(s).toLocaleDateString('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const finite=n=>Number.isInteger(n)&&n>=0;
const minGP={TBL:28,SYR:22,ORL:19};
const savedSchedule=Date.parse('2026-12-06T00:00:00Z');let lastSchedule=savedSchedule;
const stamps={};
function standing(feed,c){const x=feed?.data,sol=c==='TBL'?0:x?.sol;if(!x||!['rank','gp','w','l','otl','pts'].every(k=>finite(x[k]))||!finite(sol)||x.gp<minGP[c]||x.gp!==x.w+x.l+x.otl+sol||x.pts!==2*x.w+x.otl+sol||x.rank<1||x.rank>10)return;
minGP[c]=x.gp;const row=q('bw-h-org-standing').rows[{TBL:0,SYR:1,ORL:2}[c]];row.cells[1].textContent=x.rank;row.cells[2].textContent=x.pts;
const rec=[x.w,x.l,x.otl+sol].join('–');
if(c==='TBL'){q('bw-h-summary').innerHTML='<strong>'+rec+'</strong> · '+x.rank+({1:'st',2:'nd',3:'rd'}[x.rank]||'th')+' in Atlantic Division · '+x.pts+' points';q('bw-h-rank').textContent='#'+x.rank;q('bw-h-points').textContent=x.pts;[x.w,x.l,x.otl,x.pts].forEach((v,i)=>q('bw-h-nhl-standing').rows[0].cells[i+1].textContent=v)}
else q('bw-h-'+c+'-record').textContent=(c==='SYR'?'AHL':'ECHL')+' · '+rec;stamps[c+' standings']=feed.updated;}
function game(g,first,isFinal){const c=code(g.opponent),result=isFinal?(g.score>g.against?'W ':g.result_type==='OT'?'OTL ':g.result_type==='SO'?'SOL ':'L ')+g.score+'–'+g.against:time(g.start);return '<div class="bw-h-game'+(first?' bw-h-next':'')+'"><div><div class="bw-h-opponent"><small>'+(g.home?'vs':'at')+'</small>'+crest(c,'bw-h-mini')+'<span>'+esc(g.opponent)+'</span></div><small class="bw-h-date">'+date(g.start)+'</small></div><b>'+esc(result)+(isFinal?'':'<small>ET</small>')+'</b></div>';}
function schedule(feed){if(!Array.isArray(feed?.data)||feed.data.length<70||!Number.isFinite(Date.parse(feed.updated))||Date.parse(feed.updated)<lastSchedule)return;const all=feed.data.filter(g=>g.opponent&&Number.isFinite(Date.parse(g.start))).sort((a,b)=>a.start.localeCompare(b.start));if(all.length<70)return;
const final=g=>['FINAL','OFF'].includes(g.state)&&finite(g.score)&&finite(g.against);
const today=day(new Date());const upcoming=all.filter(g=>!final(g)&&!['PPD','CNCL','LIVE','CRIT'].includes(g.state)&&g.date>=today).slice(0,8);const last=all.filter(final).at(-1);
q('bw-h-games').innerHTML=upcoming.length?upcoming.map((g,i)=>game(g,i===0,false)).join(''):'<p class="bw-h-note">No upcoming games in the published schedule.</p>';if(last)q('bw-h-last').innerHTML=game(last,false,true);
const g=BWGame.featured(all);if(g){const c=code(g.opponent),other='<div>'+crest(c,'bw-h-matchlogo')+'<strong>'+esc(c||g.opponent)+'</strong></div>',tbl='<div>'+crest('TBL','bw-h-matchlogo')+'<strong>TBL</strong></div>';q('bw-h-matchteams').innerHTML=(g.home?other:tbl)+'<span>AT</span>'+(g.home?tbl:other);q('bw-h-match-label').textContent=date(g.start)+(g.home?' · Tampa, FL':' · Away');q('bw-h-matchtime').textContent=time(g.start)+' ET';q('bw-h-preview-date').textContent='Next matchup · '+date(g.start);q('bw-h-preview-head').textContent='Lightning '+(g.home?'host ':'visit ')+g.opponent;const phase=BWGame.phase(g),done=final(g),live=BWGame.live(g);
 const copy=q('bw-h-preview-copy'),link=copy.nextElementSibling;
 link.href=q('bw-h-matchteams').closest('a').href='game.html?id='+g.id;
 link.textContent=done?'Read game report →':'Open Game Center →';
 q('bw-h-preview-date').textContent=phase+' · '+date(g.start);
 if(done||live){
   q('bw-h-matchtime').textContent=phase+' · TBL '+(g.score??'—')+'–'+(g.against??'—');
   q('bw-h-preview-head').textContent='Lightning '+(g.home?'vs. ':'at ')+g.opponent;
 }
 copy.textContent=(done?'Review the result, original forecast and available game stats. ':live?'Scores can be delayed. ':'Check the matchup and projected lineup. ')+(feed.checked?'Schedule checked '+BoltWatchFeed.stamp(feed.checked):'Check time unavailable.');}
lastSchedule=Date.parse(feed.updated);stamps['NHL schedule']=feed.updated;}
// Rank from the dated NHL team snapshot, not the mutable roster or affiliate views.
let lastLeaders=0;
function leaders(feed){
 const updated=Date.parse(feed?.updated),dest=q('bw-h-leaders');
 if(!dest||!Number.isFinite(updated)||updated<lastLeaders||!Array.isArray(feed.data)||feed.data.length<12)return;
 const ids=new Set(),pool=[];
 for(const p of feed.data){if(p?.pos==='G')continue;if(!p||typeof p.name!=='string'||!p.name.trim()||!['C','RW','LW','D','F'].includes(p.pos)||!Number.isInteger(p.id)||!finite(p.gp)||!finite(p.g)||!finite(p.a)||ids.has(p.id))return;ids.add(p.id);if(p.gp>0)pool.push({...p,pts:p.g+p.a});}
 if(pool.length<10)return;
 dest.innerHTML=[['Points','pts'],['Goals','g'],['Assists','a']].map(([label,k])=>{const best=Math.max(...pool.map(p=>p[k])),names=pool.filter(p=>p[k]===best).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>esc(p.name)).join(' / ');return '<div class="bw-h-leader"><div class="bw-h-leader-info"><small>'+label+(pool.filter(p=>p[k]===best).length>1?' · Tied':'')+'</small><strong>'+names+'</strong></div><b>'+best+'</b></div>'}).join('');
 lastLeaders=updated;stamps['NHL player stats']=feed.updated;
 const note=q('bw-h-leaders-date');if(note)note.textContent='NHL season totals · '+BoltWatchFeed.stamp(feed.updated);
}
function injuries(){const report=q('injury-report');if(!report)return;const rows=[...report.querySelectorAll('.injury-card')].slice(0,4).map(card=>{const name=card.querySelector('.injury-name')?.firstChild?.textContent?.trim(),status=card.querySelector('.injury-status')?.textContent?.trim();return name&&status?'<div>'+esc(name)+' <b'+(status==='DtD'?' class="bw-h-dtd"':'')+'>'+esc(status)+'</b></div>':''}).filter(Boolean);if(rows.length)q('bw-h-injlist').innerHTML=rows.join('');const meta=report.querySelector('.injury-meta')?.textContent?.split('·')[0]?.trim();if(meta)q('bw-h-injury-date').textContent='Availability report · '+meta;}
async function sync(){if(document.documentElement.dataset.bwView!=='home')return;try{const j=await BoltWatchFeed.load();leaders(j.players);standing(j.standings,'TBL');schedule(j.schedule)}catch{}try{const j=await BoltWatchAffiliates.load();for(const c of ['SYR','ORL'])standing(j.teams?.[c]?.standings,c)}catch{}const parts=Object.entries(stamps).filter(([,v])=>Number.isFinite(Date.parse(v)));if(parts.length){const el=q('bw-home-feed-date');el.textContent=parts.map(([k,v])=>k+' '+BoltWatchFeed.stamp(v)).join(' · ');el.hidden=false}}
function transactions(){const a=q('recent-moves')?.querySelector('a.source');if(!a)return;const u=a.getAttribute('href');if(!/^https:\/\//i.test(u||''))return;const d=a.querySelector('small')?.textContent.trim()||'';const copy=a.cloneNode(true);copy.querySelector('small')?.remove();const headline=copy.textContent.trim();if(!headline)return;q('bw-h-transaction-date').textContent='Transaction'+(d?' · '+d:'');q('bw-h-transaction-head').textContent=headline;q('bw-h-transaction-art').href=u;q('bw-h-transaction-link').href=u}
async function editorialNews(){
 if(document.documentElement.dataset.bwView!=='home')return;
 for(const url of ['https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/editorial-news.json','data/editorial-news.json']){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
  try{const response=await fetch(url,{cache:'no-store',signal:ctl.signal});if(!response.ok)continue;const j=await response.json();if(j.schema!==1||!Array.isArray(j.stories))continue;
   const dest=q('bw-news-items'),seen=new Set(),current=q('bw-h-transaction-link')?.href,valid=[];
   for(const item of j.stories){if(!item||typeof item.title!=='string'||!item.title.trim()||typeof item.source!=='string'||!item.source.trim()||typeof item.url!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date||'')||!Number.isFinite(Date.parse(item.date)))continue;let u;try{u=new URL(item.url)}catch{continue}if(u.protocol!=='https:'||u.username||u.password||u.href===current||seen.has(u.href))continue;seen.add(u.href);valid.push({...item,url:u.href})}
   valid.sort((a,b)=>b.date.localeCompare(a.date));dest.replaceChildren();if(valid.length){for(const item of valid.slice(0,6)){const a=document.createElement('a');a.className='bw-h-editorial-item';a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';const meta=document.createElement('small');meta.textContent=item.date+' · '+item.source+(item.kind==='rumor'?' · Rumor / analysis':'');const title=document.createElement('strong');title.textContent=item.title;a.append(meta,title);if(typeof item.summary==='string'&&item.summary.trim()){const p=document.createElement('p');p.textContent=item.summary;a.append(p)}dest.append(a)}}else{const p=document.createElement('p');p.className='bw-h-editorial-empty';p.textContent=j.checked?'No additional recent news.':'No recent news available.';dest.append(p)}
   if(j.checked&&Number.isFinite(Date.parse(j.checked))){const pill=q('bw-editorial-check');pill.textContent='News updated '+BoltWatchFeed.stamp(j.checked);pill.hidden=false}
   return;
  }catch{}finally{clearTimeout(timer)}
 }
}
injuries();transactions();editorialNews();if(window.BoltWatchFeed){sync();BoltWatchFeed.watch(sync);window.addEventListener('hashchange',sync);BoltWatchFeed.watch(editorialNews);window.addEventListener('hashchange',editorialNews)}
})();
