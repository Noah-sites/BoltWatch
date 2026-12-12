const buttons=[...document.querySelectorAll('[data-filter]')],venue=document.getElementById('venue'),rows=()=>[...document.querySelectorAll('#schedule-body tr')];let team='all';function apply(){let count=0;for(const r of rows()){r.hidden=(team!=='all'&&r.dataset.team!==team)||(venue.value!=='all'&&r.dataset.venue!==venue.value);if(!r.hidden)count++}for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.filter===team));document.getElementById('game-count').textContent=count+' games'}for(const b of buttons)b.addEventListener('click',()=>{team=b.dataset.filter;apply()});venue.addEventListener('change',apply);document.getElementById('filters').hidden=false;apply();

const eastDate = d => new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const eastTime = d => new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
const prettyDate = d => d.toLocaleDateString('en-US',{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric'});
const prettyTime = d => d.toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
const shortDate = d => d.toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'});
const finite = x => Number.isInteger(x)&&x>=0;
const affiliateLogoSources={"SYR":"https://r2.thesportsdb.com/images/media/team/badge/q9xy2a1582218468.png","ORL":"https://assets.leaguestat.com/echl/logos/61.png"};
const scheduleLogos={"TBL":"https://assets.nhle.com/logos/nhl/svg/TBL_dark.svg","SYR":"assets/team-logos/SYR.png","ORL":"assets/team-logos/ORL.png"};
// NHL opponent crests are presentation-only; team names remain visible on image failure.
const nhlOpponentCodes={"anaheim ducks":"ANA","boston bruins":"BOS","buffalo sabres":"BUF","calgary flames":"CGY","carolina hurricanes":"CAR","chicago blackhawks":"CHI","colorado avalanche":"COL","columbus blue jackets":"CBJ","dallas stars":"DAL","detroit red wings":"DET","edmonton oilers":"EDM","florida panthers":"FLA","los angeles kings":"LAK","minnesota wild":"MIN","montreal canadiens":"MTL","nashville predators":"NSH","new jersey devils":"NJD","new york islanders":"NYI","new york rangers":"NYR","ottawa senators":"OTT","philadelphia flyers":"PHI","pittsburgh penguins":"PIT","san jose sharks":"SJS","seattle kraken":"SEA","st. louis blues":"STL","tampa bay lightning":"TBL","toronto maple leafs":"TOR","utah mammoth":"UTA","vancouver canucks":"VAN","vegas golden knights":"VGK","washington capitals":"WSH","winnipeg jets":"WPG"};
function nhlOpponentLogo(name){const key=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();const code=nhlOpponentCodes[key];return code?'https://assets.nhle.com/logos/nhl/svg/'+code+'_dark.svg':null}
const clubs={TBL:{league:'NHL',row:0,min:70},SYR:{league:'AHL',row:1,min:65},ORL:{league:'ECHL',row:2,min:65}};
const lastStandingGP=Object.fromEntries(Object.entries(clubs).map(([code,c])=>[code,Number(document.querySelectorAll('#standings-body tr')[c.row].cells[2].textContent)||0]));
const lastScheduleUpdate={};
function paintStandings(feed,code='TBL'){
  const x=feed?.data,club=clubs[code],sol=code==='TBL'?0:x?.sol;
  if(!x||!['rank','gp','w','l','otl','pts','gf','ga'].every(k=>finite(x[k]))||!finite(sol)||x.gp<lastStandingGP[code]||x.gp!==x.w+x.l+x.otl+sol||x.pts!==2*x.w+x.otl+sol||x.rank<1||x.rank>10)return false;
  const row=document.querySelectorAll('#standings-body tr')[club.row],cells=row.cells,card=document.querySelector('.team-card.'+code.toLowerCase());
  cells[0].querySelector('small').textContent=club.league+' · '+x.division;
  const vals=[x.rank,x.gp,x.w,x.l,x.otl,code==='TBL'?'N/A':sol,x.pts,x.gp?(100*x.pts/(2*x.gp)).toFixed(1)+'%':'—',x.gf,x.ga,(x.gf>x.ga?'+':'')+(x.gf-x.ga)];
  vals.forEach((v,i)=>cells[i+1].textContent=v);
  card.querySelector('.league').textContent=club.league+' · '+x.division;
  const metrics=card.querySelectorAll('.team-metrics strong');
  metrics[0].textContent='#'+x.rank;metrics[1].textContent=x.pts;metrics[2].textContent=[x.w,x.l,x.otl+sol].join('-');
  lastStandingGP[code]=x.gp;return true;
}
function paintSchedule(feed,code='TBL'){
  const club=clubs[code];
  if(!Array.isArray(feed?.data)||feed.data.length<club.min||Date.parse(feed.updated)<(lastScheduleUpdate[code]||0))return false;
  const all=feed.data.filter(g=>g.opponent&&Number.isFinite(Date.parse(g.start))).sort((a,b)=>a.start.localeCompare(b.start));
  if(all.length<club.min)return false;
  const final=g=>['FINAL','OFF'].includes(g.state)&&finite(g.score)&&finite(g.against);
  const live=g=>['LIVE','CRIT'].includes(g.state);
  const today=eastDate(new Date()), end=eastDate(new Date(Date.now()+30*864e5));
  const recent=all.filter(final).slice(-3);
  const next=all.filter(g=>!final(g)&&!live(g)&&g.date>=today).slice(0,1)[0];
  const selected=all.filter(g=>recent.includes(g)||live(g)||(!final(g)&&g.date>=today&&g.date<=end));
  const body=document.querySelector('#schedule-body');
  body.querySelectorAll('tr[data-team="'+code+'"]').forEach(r=>r.remove());
  for(const g of selected){
    const d=new Date(g.start), r=document.createElement('tr');
    r.dataset.team=code;r.dataset.venue=g.home?'H':'A';r.dataset.sort=eastDate(d)+'T'+eastTime(d);
    r.dataset.status=final(g)?'final':live(g)?'live':'upcoming';
    if(code==='TBL'&&Number.isInteger(g.id)&&['FUT','PRE'].includes(g.state)&&Date.parse(g.start)>Date.now())r.dataset.scout=String(g.id);
    const score=finite(g.score)&&finite(g.against)?g.score+'–'+g.against:'';
    const resultLabel=g=>g.score>g.against?'W ':g.result_type==='OT'?'OTL ':g.result_type==='SO'?'SOL ':'L ';
    const status=final(g)?resultLabel(g)+score+(g.score>g.against&&['OT','SO'].includes(g.result_type)?' '+g.result_type:''):live(g)?('Live '+score).trim():g.state==='PPD'?'Postponed':'Scheduled';
    const values=[prettyDate(d),code,(g.home?'vs ':'at ')+g.opponent,prettyTime(d),g.home?'Home':'Away',status];
    for(const [i,v] of values.entries()){const c=r.insertCell();c.textContent=v;if(i===1){const span=document.createElement('span');span.className='team-tag '+code.toLowerCase();span.textContent=v;const wrap=document.createElement('span');wrap.className='schedule-team';const img=document.createElement('img');img.className='schedule-team-logo';img.src=scheduleLogos[code];img.alt='';img.width=24;img.height=24;img.loading='lazy';img.decoding='async';img.onerror=()=>{if(affiliateLogoSources[code]&&!img.dataset.retried){img.dataset.retried='1';img.src=affiliateLogoSources[code]}else{img.hidden=true}};wrap.append(img,span);c.replaceChildren(wrap)}if(i===2&&code==='TBL'){const src=nhlOpponentLogo(g.opponent);if(src){const wrap=document.createElement('span');wrap.className='schedule-opponent';const loc=document.createElement('span');loc.className='location';loc.textContent=g.home?'vs':'at';const img=document.createElement('img');img.className='schedule-opponent-logo';img.alt='';img.width=24;img.height=24;img.loading='lazy';img.decoding='async';img.onerror=()=>{img.hidden=true};img.src=src;const label=document.createElement('span');label.textContent=g.opponent;wrap.append(loc,img,label);c.replaceChildren(wrap)}}if(i===5)c.className=live(g)?'pending':'muted'}
    if(r.dataset.scout){const button=document.createElement('button');button.type='button';button.className='scout-open';button.dataset.scoutGame=r.dataset.scout;button.textContent='Scout matchup';r.cells[5].append(' ',button)}
    if(code==='TBL'&&Number.isInteger(g.id)){
      const a=document.createElement('a');a.href='game.html?id='+g.id;a.textContent=final(g)?'Report':'Game Center';r.cells[5].append(' · ',a);
    }
    body.appendChild(r);
  }
  [...body.rows].sort((a,b)=>(a.dataset.sort||'').localeCompare(b.dataset.sort||'')).forEach(r=>body.appendChild(r));
  const details=document.querySelectorAll('.team-card.'+code.toLowerCase()+' .team-detail b'), last=recent.at(-1);
  if(last)details[0].textContent=shortDate(new Date(last.start))+' · '+(last.score>last.against?'W ':last.result_type==='OT'?'OTL ':last.result_type==='SO'?'SOL ':'L ')+last.score+'–'+last.against+' '+(last.home?'vs ':'at ')+last.opponent;
  if(next)details[1].textContent=shortDate(new Date(next.start))+' · '+(next.home?'vs ':'at ')+next.opponent+' · '+prettyTime(new Date(next.start))+' ET';
  document.getElementById('schedule-info').textContent='Recent results and the next 30 days. All times Eastern.';
  lastScheduleUpdate[code]=Date.parse(feed.updated);apply();return true;
}
async function syncNHL(){
  try{
    const j=await BoltWatchFeed.load();
    const status=[];
    if(paintStandings(j.standings))status.push('Standings '+BoltWatchFeed.stamp(j.standings.updated));
    if(paintSchedule(j.schedule))status.push('Schedule/scores '+BoltWatchFeed.stamp(j.schedule.updated));
    if(status.length){const el=document.getElementById('nhl-feed-date');el.textContent='NHL data updated · '+status.join(' · ');el.hidden=false;}
  }catch{}
}

async function syncAffiliates(){
  if(!window.BoltWatchAffiliates)return;
  try{
    const j=await BoltWatchAffiliates.load(),status=[];
    for(const code of ['SYR','ORL']){
      const t=j.teams?.[code],parts=[];
      if(paintStandings(t?.standings,code))parts.push('standings '+BoltWatchFeed.stamp(t.standings.updated));
      if(paintSchedule(t?.schedule,code))parts.push('schedule '+BoltWatchFeed.stamp(t.schedule.updated));
      if(parts.length)status.push(clubs[code].league+' '+parts.join(', '));
    }
    if(status.length){const el=document.getElementById('affiliate-feed-date');el.textContent='Affiliate data updated · '+status.join(' · ');el.hidden=false}
  }catch{}
}
if(window.BoltWatchFeed){syncNHL();BoltWatchFeed.watch(syncNHL);syncAffiliates();BoltWatchFeed.watch(syncAffiliates)}
