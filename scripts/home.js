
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
const minGP={TBL:34,SYR:27,ORL:25};
const savedSchedule=Date.parse('2026-12-18T03:50:10Z');let lastSchedule=savedSchedule;
const stamps={};
function standing(feed,c){const x=feed?.data,sol=c==='TBL'?0:x?.sol;if(!x||!['rank','gp','w','l','otl','pts'].every(k=>finite(x[k]))||!finite(sol)||x.gp<minGP[c]||x.gp!==x.w+x.l+x.otl+sol||x.pts!==2*x.w+x.otl+sol||x.rank<1||x.rank>10)return;
minGP[c]=x.gp;const row=q('bw-h-org-standing').rows[{TBL:0,SYR:1,ORL:2}[c]];row.cells[1].textContent=x.rank;row.cells[2].textContent=x.pts;
const rec=[x.w,x.l,x.otl+sol].join('–');
if(c==='TBL'){q('bw-h-summary').innerHTML='<strong>'+rec+'</strong> · '+x.rank+({1:'st',2:'nd',3:'rd'}[x.rank]||'th')+' Atlantic · '+x.pts+' pts';q('bw-h-rank').textContent='#'+x.rank;q('bw-h-points').textContent=x.pts;[x.w,x.l,x.otl,x.pts].forEach((v,i)=>q('bw-h-nhl-standing').rows[0].cells[i+1].textContent=v)}
else q('bw-h-'+c+'-record').textContent=(c==='SYR'?'AHL':'ECHL')+' · '+rec;stamps[c+' standings']=feed.updated;}
function game(g,first,isFinal){
 const extra=['OT','SO'].includes(g.result_type)?' '+g.result_type:'';
 const result=isFinal?(g.score>g.against?'W ':'L ')+g.score+'–'+g.against+extra:time(g.start)+' ET';
 const row='<span class="bw-h-date">'+date(g.start)+'</span><span class="bw-h-opponent"><small>'+(g.home?'vs':'at')+'</small>'+crest(code(g.opponent),'bw-h-mini')+esc(g.opponent)+'</span><b>'+esc(result)+'</b>';
 const cls='bw-h-game'+(first?' bw-h-next':'');
 return Number.isInteger(g.id)?'<a class="'+cls+'" href="game.html?id='+g.id+'">'+row+'</a>':'<div class="'+cls+'">'+row+'</div>';
}
function schedule(feed){if(!Array.isArray(feed?.data)||feed.data.length<70||!Number.isFinite(Date.parse(feed.updated))||Date.parse(feed.updated)<lastSchedule)return;const all=feed.data.filter(g=>g.opponent&&Number.isFinite(Date.parse(g.start))).sort((a,b)=>a.start.localeCompare(b.start));if(all.length<70)return;
const final=g=>['FINAL','OFF'].includes(g.state)&&finite(g.score)&&finite(g.against);
const today=day(new Date());const upcoming=all.filter(g=>!final(g)&&!['PPD','CNCL','LIVE','CRIT'].includes(g.state)&&g.date>=today).slice(0,8);const last=all.filter(final).at(-1);
q('bw-h-games').innerHTML=upcoming.length?upcoming.map((g,i)=>game(g,i===0,false)).join(''):'<p class="bw-h-note">No upcoming games in the published schedule.</p>';if(last)q('bw-h-last').innerHTML=game(last,false,true);
const g=BWGame.featured(all);if(g){const c=code(g.opponent),other='<div>'+crest(c,'bw-h-matchlogo')+'<strong>'+esc(c||g.opponent)+'</strong></div>',tbl='<div>'+crest('TBL','bw-h-matchlogo')+'<strong>TBL</strong></div>';q('bw-h-matchteams').innerHTML=(g.home?other:tbl)+'<span>at</span>'+(g.home?tbl:other);q('bw-h-match-label').textContent=date(g.start)+(g.home?' · Tampa, FL':' · Away');q('bw-h-matchtime').textContent=time(g.start)+' ET';q('bw-h-preview-date').textContent='Next matchup · '+date(g.start);q('bw-h-preview-head').textContent='Lightning '+(g.home?'host ':'visit ')+g.opponent;const phase=BWGame.phase(g),done=final(g),live=BWGame.live(g);
 const copy=q('bw-h-preview-copy'),link=copy.nextElementSibling;
 link.href=q('bw-h-matchteams').closest('a').href='game.html?id='+g.id;
 link.textContent=done?'Game report →':'Game Center →';
 q('bw-h-preview-date').textContent=phase+' · '+date(g.start);
 if(done||live){
   q('bw-h-matchtime').textContent=phase+' · TBL '+(g.score??'—')+'–'+(g.against??'—');
   q('bw-h-preview-head').textContent='Lightning '+(g.home?'vs. ':'at ')+g.opponent;
 }
 copy.textContent=(live?'Scores may lag. ':'')+(feed.checked?'Checked '+BoltWatchFeed.stamp(feed.checked):'Check time unavailable');}
lastSchedule=Date.parse(feed.updated);stamps['NHL schedule']=feed.updated;return last;}

let lastStandoutsGame;
async function standouts(game,players){
 if(!game||!BWGame.final(game)||!Number.isInteger(game.id)||!Array.isArray(players))return;
 const dest=q('bw-standouts'),link=q('bw-standouts-link');
 if(lastStandoutsGame!==game.id){
   lastStandoutsGame=game.id;
   q('bw-standouts-game').textContent=date(game.start)+' · '+(game.home?'vs ':'at ')+game.opponent;
   dest.innerHTML='<p class="bw-h-note">Waiting for published player game logs.</p>';
   link.href='game.html?id='+game.id;
   link.textContent='Full game report →';
 }
 const logs=await BoltWatchPerformance.snapshot();
 if(lastStandoutsGame!==game.id||!logs?.players)return;
 const best=BWGame.lines(game,logs,players).map(row=>({name:row.name,grade:BWGrades.grade(row)}))
   .filter(p=>p.grade&&p.name)
   .sort((a,b)=>b.grade.score-a.grade.score||a.name.localeCompare(b.name))
   .slice(0,3);
 if(!best.length)return;
 dest.innerHTML=best.map(({name,grade})=>'<div class="bw-h-leader"><div class="bw-h-leader-info"><strong>'+esc(name)+'</strong><small>'+esc(grade.reason)+'</small></div><b aria-label="Grade '+esc(grade.letter)+'">'+esc(grade.letter)+'</b></div>').join('');
}
// Rank from the dated NHL team snapshot, not the mutable roster or affiliate views.
let lastLeaders=Date.parse('2026-12-18T03:50:10Z');
function leaders(feed){
 const updated=Date.parse(feed?.updated),dest=q('bw-h-leaders');
 if(!dest||!Number.isFinite(updated)||updated<lastLeaders||!Array.isArray(feed.data)||feed.data.length<12)return;
 const ids=new Set(),pool=[];
 for(const p of feed.data){if(p?.pos==='G')continue;if(!p||typeof p.name!=='string'||!p.name.trim()||!['C','RW','LW','D','F'].includes(p.pos)||!Number.isInteger(p.id)||!finite(p.gp)||!finite(p.g)||!finite(p.a)||ids.has(p.id))return;ids.add(p.id);if(p.gp>0)pool.push({...p,pts:p.g+p.a});}
 if(pool.length<10)return;
 dest.innerHTML=[['Points','pts'],['Goals','g'],['Assists','a']].map(([label,k])=>{const best=Math.max(...pool.map(p=>p[k])),names=pool.filter(p=>p[k]===best).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>esc(p.name)).join(' / ');return '<div class="bw-h-leader"><div class="bw-h-leader-info"><small>'+label+(pool.filter(p=>p[k]===best).length>1?' · Tied':'')+'</small><strong>'+names+'</strong></div><b>'+best+'</b></div>'}).join('');
 injuries(feed.data);
 lastLeaders=updated;stamps['NHL player stats']=feed.updated;
 const note=q('bw-h-leaders-date');if(note)note.textContent='NHL season totals · '+BoltWatchFeed.stamp(feed.updated);
}
// Editorial priority protects the team's best-known names across positions and long absences.
// Only the four-name preview uses this order. Break remaining ties with NHL totals.
const headlinePlayers=['Nikita Kucherov','Andrei Vasilevskiy','Victor Hedman','Brayden Point','Brandon Hagel','Jake Guentzel','Anthony Cirelli'].map(injuryKey);
function injuries(players){
 const report=q('injury-report');if(!report)return;
 const stats=new Map(players.filter(p=>p?.name).map(p=>[injuryKey(p.name),p]));
 const ranked=Array.from(reportedInjuries,([key,card])=>{
  const index=headlinePlayers.indexOf(key),p=stats.get(key);
  return {...card,priority:index<0?headlinePlayers.length:index,points:finite(p?.g)&&finite(p?.a)?p.g+p.a:null,gp:p?.gp};
 }).sort((a,b)=>a.priority-b.priority||(b.points??-1)-(a.points??-1)||(b.gp??-1)-(a.gp??-1)||a.name.localeCompare(b.name));
 const rows=ranked.slice(0,4);
 q('bw-h-injlist').innerHTML=rows.map(({name,status})=>'<div>'+esc(name)+' <b'+(status==='DtD'?' class="bw-h-dtd"':'')+'>'+esc(status)+'</b></div>').join('')||'<p class="bw-h-note">No injuries listed.</p>';
 const meta=report.querySelector('.injury-meta')?.textContent?.split('·')[0]?.trim();
 const count=ranked.length>rows.length?rows.length+' of '+ranked.length+' players':ranked.length+' monitored';
 q('bw-h-injury-date').textContent=meta?count+' · '+meta:count;
}
async function sync(){if(document.documentElement.dataset.bwView!=='home')return;try{const j=await BoltWatchFeed.load();leaders(j.players);standing(j.standings,'TBL');standouts(schedule(j.schedule),j.players?.data).catch(()=>{})}catch{}try{const j=await BoltWatchAffiliates.load();for(const c of ['SYR','ORL'])standing(j.teams?.[c]?.standings,c)}catch{}const parts=Object.entries(stamps).filter(([,v])=>Number.isFinite(Date.parse(v)));if(parts.length){const el=q('bw-home-feed-date');el.textContent=parts.map(([k,v])=>k+' '+BoltWatchFeed.stamp(v)).join(' · ');el.hidden=false}}
function transactions(){const a=q('recent-moves')?.querySelector('a.source');if(!a)return;const u=a.getAttribute('href');if(!/^https:\/\//i.test(u||''))return;const d=a.querySelector('small')?.textContent.trim()||'';const copy=a.cloneNode(true);copy.querySelector('small')?.remove();const headline=copy.textContent.trim();if(!headline)return;q('bw-h-transaction-date').textContent='Transaction'+(d?' · '+d:'');q('bw-h-transaction-head').textContent=headline;q('bw-h-transaction-art').href=u;q('bw-h-transaction-link').href=u}
// A reviewed illustration belongs only to the story it was selected for.
// Without a matching URL, publication date and non-rumor tag, lead with type.
function leadPortraits(item,anchor){
 if(item.kind!=='reported'||item.date!=='2026-12-18'||item.url!=='https://www.nhl.com/news/nhl-status-report-news-and-notes-december-17-2026')return;
 const art=document.createElement('figure');
 art.className='bw-portraits';
 for(const [player,path] of [['Nikita Kucherov','77f17127ac7c4f9374fc'],['Andrei Vasilevskiy','e9659054a1537078fa8d']]){
   const img=new Image(320,320);
   img.alt=player;
   img.onerror=()=>art.remove();
   img.src='assets/player-cutouts/'+path+'.png';
   art.append(img);
 }
 const credit=document.createElement('figcaption');
 credit.textContent='NHL / Tampa Bay Lightning';
 art.append(credit);
 anchor.prepend(art);
}
const kindLabel={official:'Official',reported:'Reported',rumor:'Rumor / analysis'};
function story(item,lead){
 const a=document.createElement('a');
 a.className='bw-h-editorial-item';
 a.href=item.url;
 a.target='_blank';
 a.rel='noopener noreferrer';
 const meta=document.createElement('small'),kind=document.createElement('b');
 kind.textContent=Object.hasOwn(kindLabel,item.kind)?kindLabel[item.kind]:'Reported';
 if(item.kind==='rumor')kind.className='bw-rumor';
 meta.append(kind,' · '+date(item.date+'T12:00:00Z')+' · '+item.source);
 const title=document.createElement(lead?'h2':'h3');
 title.textContent=item.title;
 a.append(meta,title);
 if(typeof item.summary==='string'&&item.summary.trim()){
   const p=document.createElement('p');p.textContent=item.summary;a.append(p);
 }
 if(lead)leadPortraits(item,a);
 return a;
}
async function editorialNews(){
 if(document.documentElement.dataset.bwView!=='home')return;
 try{
   const j=await BoltWatchData.load('editorial-news.json',x=>x?.schema===1&&Array.isArray(x.stories));
   if(!j)return;
   const dest=q('bw-news-items'),seen=new Set(),headlines=new Set(),current=q('bw-h-transaction-link')?.href,valid=[];
   for(const item of j.stories){if(!item||typeof item.title!=='string'||!item.title.trim()||typeof item.source!=='string'||!item.source.trim()||typeof item.url!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date||'')||!Number.isFinite(Date.parse(item.date)))continue;let u;try{u=new URL(item.url);u.hash=''}catch{continue}if(u.protocol!=='https:'||u.username||u.password||u.href===current||seen.has(u.href))continue;const key=item.title.trim().toLowerCase();
     if(headlines.has(key)||item.date>day(new Date())||new Date(item.date).toISOString().slice(0,10)!==item.date||key===q('bw-h-transaction-head').textContent.trim().toLowerCase())continue;
     headlines.add(key);seen.add(u.href);valid.push({...item,url:u.href})}
   valid.sort((a,b)=>b.date.localeCompare(a.date));
   const items=valid.slice(0,6),lead=items.findIndex(x=>x.kind!=='rumor');
   // A rumor may be newest, but never present it as the lead report.
   const rail=document.createElement('div'),heading=document.createElement('h2');
   rail.className='bw-wire';
   heading.textContent='Latest news';
   rail.append(heading);
   if(items.length>1){
     const toggle=document.createElement('button');
     toggle.type='button';
     toggle.textContent='Show summaries';
     toggle.setAttribute('aria-expanded','false');
     toggle.onclick=()=>{
       const open=rail.classList.toggle('summaries');
       toggle.textContent=open?'Hide summaries':'Show summaries';
       toggle.setAttribute('aria-expanded',String(open));
     };
     rail.prepend(toggle);
   }
   const contents=[];
   if(lead>=0)contents.push(story(items.splice(lead,1)[0],true));
   for(const item of items)rail.append(story(item,false));
   if(items.length)contents.push(rail);
   if(!contents.length){
     const p=document.createElement('p');
     p.textContent='No additional reports available.';
     contents.push(p);
   }
   dest.replaceChildren(...contents);
   if(Number.isFinite(Date.parse(j.updated)))q('bw-home-news-date').textContent='News updated '+BoltWatchFeed.stamp(j.updated);
   if(j.checked&&Number.isFinite(Date.parse(j.checked))){const pill=q('bw-editorial-check');pill.textContent='News checked '+BoltWatchFeed.stamp(j.checked);pill.hidden=false}
   return;
  }catch{}
}
function playerCarousel(){
 const carousel=q('bw-player-carousel');
 if(!carousel)return;
 const controls=carousel.querySelector('.bw-h-player-controls');
 const play=controls.querySelector('.bw-h-player-play');
 const tablist=controls.querySelector('.bw-h-player-tabs');
 const tabs=Array.from(tablist.querySelectorAll('button'));
 const slides=carousel.querySelector('.bw-h-player-slides');
 const panels=tabs.map(tab=>q(tab.getAttribute('aria-controls')));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const stockHash='#bw-trending';
 let active=0,timer,touchStart,hovered=false,visible=false,paused=motion.matches,linked=false;
 const interval=20000;
 const wrap=index=>(index+tabs.length)%tabs.length;

 function scheduleRotation(){
   clearTimeout(timer);
   if(paused||linked||hovered||!visible||document.hidden||carousel.contains(document.activeElement)||
      document.documentElement.dataset.bwView!=='home')return;
   timer=setTimeout(()=>select(wrap(active+1),1),interval);
 }
 function updatePlay(){
   play.textContent=paused||linked?'Play':'Pause';
   play.setAttribute('aria-label',(paused||linked?'Play':'Pause')+' automatic card rotation');
   scheduleRotation();
 }
 function select(index,direction=0){
   const focusInPanel=panels[active].contains(document.activeElement)&&active!==index;
   slides.dataset.direction=direction<0?'back':direction>0?'forward':'';
   active=index;
   tabs.forEach((tab,i)=>{
     const selected=i===active;
     tab.tabIndex=selected?0:-1;
     tab.setAttribute('aria-selected',String(selected));
     panels[i].inert=!selected;
     panels[i].toggleAttribute('data-active',selected);
   });
   if(focusInPanel)tabs[index].focus({preventScroll:true});
   scheduleRotation();
 }
 tablist.setAttribute('role','tablist');
 tabs.forEach((tab,i)=>{
   tab.setAttribute('role','tab');
   panels[i].setAttribute('role','tabpanel');
   panels[i].setAttribute('aria-labelledby',tab.id);
   panels[i].tabIndex=0;
   tab.addEventListener('click',()=>select(i,Math.sign(i-active)));
   tab.addEventListener('keydown',event=>{
     const direction={ArrowLeft:-1,ArrowRight:1}[event.key];
     if(!direction&&event.key!=='Home'&&event.key!=='End')return;
     event.preventDefault();
     const next=direction?wrap(i+direction):event.key==='Home'?0:tabs.length-1;
     select(next,direction||Math.sign(next-active));
     tabs[next].focus();
   });
 });
 function syncHash(scroll){
   linked=location.hash===stockHash;
   if(linked){
     select(1);
     if(scroll)carousel.scrollIntoView();
   }
   updatePlay();
 }
 play.addEventListener('click',()=>{paused=!(paused||linked);linked=false;updatePlay()});
 carousel.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;scheduleRotation()}});
 carousel.addEventListener('pointerleave',()=>{hovered=false;scheduleRotation()});
 carousel.addEventListener('focusin',scheduleRotation);
 carousel.addEventListener('focusout',()=>queueMicrotask(scheduleRotation));
 slides.addEventListener('touchstart',event=>{touchStart=event.touches.length===1?event.touches[0]:null},{passive:true});
 slides.addEventListener('touchcancel',()=>{touchStart=null});
 slides.addEventListener('touchend',event=>{
   if(!touchStart)return;
   const touch=event.changedTouches[0];
   const dx=touch.clientX-touchStart.clientX,dy=touch.clientY-touchStart.clientY;
   touchStart=null;
   if(Math.abs(dx)<45||Math.abs(dx)<=Math.abs(dy)*1.5)return;
   if(event.cancelable)event.preventDefault();
   const direction=dx<0?1:-1;
   select(wrap(active+direction),direction);
 });
 document.addEventListener('visibilitychange',scheduleRotation);
 motion.addEventListener('change',()=>{paused=motion.matches;updatePlay()});
 window.addEventListener('hashchange',()=>syncHash(true));
 const observer=new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.25;scheduleRotation()},{threshold:.25});
 observer.observe(carousel);
 carousel.classList.add('bw-carousel-enhanced');
 controls.hidden=false;
 select(0);
 syncHash(location.hash===stockHash);
}
playerCarousel();
injuries(INITIAL.map(p=>({name:p.name,...p.lines.find(l=>l.league==='NHL')})));
transactions();editorialNews();if(window.BoltWatchFeed){sync();BoltWatchFeed.watch(sync);window.addEventListener('hashchange',sync);BoltWatchFeed.watch(editorialNews);window.addEventListener('hashchange',editorialNews)}
})();
