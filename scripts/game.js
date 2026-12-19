(()=>{
 const {$,esc:e,num,pct,table,load,stamp,render,options}=BWHub;
 const {phase,forecast,featured,live,final,lines,attempts}=BWGame;
 const select=$('fixture');
 let seq=0;
 const query=()=>Number(new URLSearchParams(location.search).get('id'));
 const club=g=>'Lightning '+(g.home?'vs. ':'at ')+g.opponent;
 async function editorial(file){
   try{
     const r=await fetch(file+'.html',{cache:'no-cache'});
     if(r.ok)return new DOMParser().parseFromString(await r.text(),'text/html');
   }catch{}
 }
 async function preview(g,p,latest,players){
   const op=latest?.opponent,teams=p?.scouting?.teams,a=teams?.TBL,b=teams?.[op];
   let html='<h2>Matchup</h2>';
   if(a&&b){
     const metrics=[['Goals / game',s=>num(s.gf/s.gp)],['Allowed / game',s=>num(s.ga/s.gp)],['xG margin / game',s=>num(s.xgd)],['Power play',s=>pct(s.pp)],['Penalty kill',s=>pct(s.pk)],['Last five · goal margin / game',s=>num(s.recent)]];
     html+=table(['Season','TBL',op],metrics.map(([name,fn])=>[name,fn(a),fn(b)]));
     const gap=a.gf/a.gp-b.gf/b.gp;
     html+='<p>'+(gap===0?'Even scoring rates.':e(gap>0?'Tampa Bay':g.opponent)+' scores '+num(Math.abs(gap))+' more goals per game.')+' Team snapshot '+stamp(p.scouting.updated)+'. No injury adjustment.</p>';
   }else html+='<p>Matching team comparison unavailable.</p>';
   const [line,ir]=await Promise.all(['lines','injuries'].map(editorial));
   const monitors=[...ir?.querySelectorAll('#ir-body tr')||[]].map(r=>[r.querySelector('strong')?.textContent,r.dataset.status]);
   const impact=players.filter(x=>x.pos!=='G'&&Number.isInteger(x.g)&&Number.isInteger(x.a)).sort((x,y)=>y.g+y.a-x.g-x.a);
   html+='<h3>Lightning scoring leaders</h3>'+table(['Player','GP','Points','Monitored status'],impact.slice(0,5).map(x=>[x.name,x.gp,x.g+x.a,monitors.find(r=>r[0]===x.name)?.[1]]));
   const sidelined=impact.filter(x=>monitors.some(([name,status])=>name===x.name&&['IR','O'].includes(status)));
   if(sidelined.length){
     const total=impact.reduce((sum,x)=>sum+x.g,0),absent=sidelined.reduce((sum,x)=>sum+x.g,0);
     html+='<p>Players listed out or on IR account for '+absent+' of '+total+' goals by listed Lightning skaters'+(total?' ('+pct(absent/total)+')':'')+'. This describes season scoring, not a projected loss of goals.</p>';
   }
   html+='<p>'+e(ir?.getElementById('ir-date')?.textContent||'Injury snapshot unavailable')+'. A dash indicates no matched report. Availability can change before puck drop.</p>';
   const label=line?.querySelector('.game-banner')?.textContent||'',date=new Date(g.date+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
   html+='<h3>Lineup outlook</h3>';
   if(label.includes(date+' ·')&&label.includes(g.opponent.split(' ').at(-1))){
     for(const panel of line.querySelectorAll('.line-panel')){
       const title=panel.querySelector('h2')?.textContent;
       if(!['Forward lines','Defensive pairings','Goaltenders'].includes(title))continue;
       const names=[...panel.querySelectorAll('.line-player')].map(n=>n.textContent.trim());
       html+='<p><b>'+e(title)+'</b> · '+e(panel.querySelector('small')?.textContent)+'<br>'+names.map(e).join(' · ')+'</p>';
     }
   }else html+='<p>No matching Lightning lineup or starting goalie projection.</p>';
   return html+'<p>Opponent lineup and starters unavailable. <a href="lines.html">Projected units and sources</a> · <a href="injuries.html">Injury detail</a></p>';
 }
 function shotReport(rows,doc,g){
   if(!rows.length)return '<p>Reconciled shot events and xG unavailable for this game.</p>';
   const xg=list=>list.every(r=>Number.isFinite(r[6]))?list.reduce((s,r)=>s+r[6],0):null;
   const stat=side=>{const list=rows.filter(r=>r[1]===side);return [side?'TBL':g.opponent,list.filter(r=>r[7]==='GOAL').length,list.filter(r=>r[7]!=='MISS').length,list.length,num(xg(list))]};
   let html='<h2>Shot quality</h2>'+table(['Team','Goals','On net','Unblocked','xG'],[stat(true),stat(false)]);
   const ownX=xg(rows.filter(r=>r[1])),otherX=xg(rows.filter(r=>!r[1]));
   if(ownX!==null&&otherX!==null){
     const margin=ownX-otherX,actual=stat(true)[1]-stat(false)[1];
     const signed=v=>(v>0?'+':'')+num(v);
     html+='<p>Tampa Bay finished with a '+signed(actual)+' goal margin against a '+signed(margin)+' expected margin, excluding shootout attempts.</p>';
   }
   const periods=[...new Set(rows.map(r=>r[8]))].sort();
   html+='<p>Period pressure by unblocked attempts. Blue shows Tampa Bay, gold the opponent. Shootout attempts excluded.</p>';
   for(const n of periods){
     const list=rows.filter(r=>r[8]===n),own=list.filter(r=>r[1]).length;
     html+='<b>P'+e(n)+' · '+own+'–'+(list.length-own)+'</b><div class="meter"><i style="width:'+100*own/list.length+'%"></i></div>';
   }
   html+='<svg viewBox="0 0 400 170" role="img" aria-label="Shot map. Lightning attack right. Goals have white outlines."><rect x="1" y="1" width="398" height="168" rx="48" fill="#102942" stroke="#7394bb"/><path d="M200 1V169M120 1V169M280 1V169" stroke="#446387"/><circle cx="200" cy="85" r="30" stroke="#446387" fill="none"/>';
   for(const r of rows.filter(x=>Number.isFinite(x[4])&&Number.isFinite(x[5]))){
     const d=r[1]?2:-2,goal=r[7]==='GOAL';
     html+='<circle cx="'+(200+d*r[4])+'" cy="'+(85-d*r[5])+'" r="'+(goal?5:2.7)+'" fill="'+(r[1]?'#52b5ff':'#eeab61')+'" stroke="'+(goal?'white':'none')+'"><title>'+e(doc.players?.[r[2]])+' · '+e(r[7])+' · '+num(r[6])+' xG</title></circle>';
   }
   const goals=rows.filter(r=>r[7]==='GOAL').sort((a,b)=>a[8]-b[8]);
   html+='</svg><p>Lightning attack right. White rings mark goals. <a href="https://moneypuck.com/data.htm">MoneyPuck</a> · '+stamp(doc.fetched)+'</p><h3>Scoring by period</h3>';
   const timeline=BWGame.timeline(rows);
   if(timeline){
     html+=table(['Elapsed','TBL first','Scorer','Team','xG'],timeline.map(({r,time,score})=>[time,score,doc.players?.[r[2]],r[1]?'TBL':g.opponent,num(r[6])]));
     const lead=timeline.filter((step,i)=>!i||timeline[i-1].margin===0).at(-1);
     if(g.result_type!=='SO'&&lead)html+='<p>Last go-ahead goal · '+e(lead.time)+' · '+e(doc.players?.[lead.r[2]])+' ('+e(lead.score)+').</p>';
   }else if(goals.length)html+=table(['Period','Team','Scorer','Strength','xG'],goals.map(r=>[r[8],r[1]?'TBL':g.opponent,doc.players?.[r[2]],r[9],num(r[6])]));
   const margins=periods.map(n=>[n,goals.filter(r=>r[8]===n).reduce((s,r)=>s+(r[1]?1:-1),0)]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
   if(margins[0][1])html+='<p>Largest scoring swing · '+e(margins[0][1]>0?'Tampa Bay':g.opponent)+' gained '+Math.abs(margins[0][1])+' in period '+e(margins[0][0])+'.</p>';
   return html+(timeline?'<p>Elapsed period times. Penalty events unavailable.</p>':'<p>Within-period timing and penalty events unavailable.</p>');
 }
 async function report(g,players){
   const [shots,logs]=await Promise.all([load('shot-maps',d=>d.games&&Array.isArray(d.shots)&&d.source==='MoneyPuck'),load('game-logs',d=>d.players)]);
   const box=lines(g,logs,players),skaters=box.filter(x=>x.pos!=='G').sort((x,y)=>y.points-x.points||y.shots-x.shots),goalies=box.filter(x=>x.pos==='G');
   const html=shotReport(attempts(g,shots),shots,g);
   if(!box.length)return html+'<p>Player game logs unavailable.</p>';
   const grades=window.BWGrades?.report(box)||'';
   return (grades?'<p><a href="#postgame-grades">Jump to Postgame Grades ↓</a></p>':'')+html+'<h2>Lightning game log</h2><p>Official logs matched for '+box.length+' players. Coverage may be partial.</p>'+
    table(['Skater','TOI','G','A','Shots','PIM'],skaters.map(x=>[x.name,x.toi,x.goals,x.assists,x.shots,x.pim]))+
    table(['Goalie','TOI','Shots faced','GA','SV%'],goalies.map(x=>[x.name,x.toi,x.shotsAgainst,x.goalsAgainst,pct(x.savePctg)]))+
    grades;
 }
 async function refresh(){
   const token=++seq;
   const nhl=await BoltWatchFeed.load().catch(()=>null);
   if(token!==seq)return;
   const games=nhl?.schedule?.data;
   if(!Array.isArray(games)||!games.length){$('health').textContent='Schedule refresh failed. Any earlier report remains dated.';if(!$('output').querySelector('h2'))render('No verified schedule.');return}
   const g=query()?games.find(x=>x.id===query()):featured(games);
   select.innerHTML=options(games.map(x=>[x.id,x.date+' · '+club(x)+' · '+phase(x)]));
   if(!g){select.selectedIndex=-1;render('Game unavailable. Choose a listed matchup.');return}
   select.value=String(g.id);
   const age=Date.now()-Date.parse(nhl.schedule.checked);
   $('health').textContent='NHL schedule checked '+stamp(nhl.schedule.checked)+(age>1800000||!Number.isFinite(age)||nhl.schedule.check_status!=='ok'?' · delayed or incomplete':'')+' · '+phase(g);
   const score=live(g)||final(g)?' · TBL '+(g.score??'—')+'–'+(g.against??'—'):'';
   const head='<h2 class="lead">'+e(club(g)+score)+'</h2><p>'+stamp(g.start)+' · <a href="https://www.nhl.com/gamecenter/'+Number(g.id)+'">Official play-by-play</a></p>';
   render(head+'<p>Checking available details…</p>');
   const pred=await load('predictions',d=>d.archive&&Array.isArray(d.upcoming));
   const {latest,lock}=forecast(g,pred);
   let body=final(g)?'<p>Tampa Bay '+(g.score>g.against?'won':'lost')+' by '+Math.abs(g.score-g.against)+(g.result_type==='SO'?' in a shootout':g.result_type==='OT'?' in overtime':'')+'.</p>':'';
   if(latest)body+='<p class="accent">Lightning win probability · '+pct(latest.probability)+' as of '+stamp(latest.recorded)+'</p>';
   body+='<p>'+(lock?'Locked '+stamp(lock.recorded)+' · TBL '+pct(lock.probability)+(final(g)?' · '+(lock.probability===.5?'Even forecast':(lock.probability>.5)===(g.score>g.against)?'Favorite won':'Underdog won'):''):'No matching locked forecast.')+' <a href="predictions.html">Model details</a></p>';
   const players=nhl.players?.data||[];
   if(final(g))body+=await report(g,players);
   else if(phase(g)==='Pregame')body+=await preview(g,pred,latest,players);
   else if(live(g))body+='<p>Delayed score snapshot. Clock, penalties, player stats and shot events unavailable here during play. Use the official play-by-play above.</p>';
   if(token===seq){
     render(head+body);
     if(final(g))BWShare($('output').querySelector('h2').parentNode,'Final',club(g),['TBL '+g.score+'  /  '+g.opponent+' '+g.against,g.date,lock?'Locked TBL probability '+pct(lock.probability):'No matching lock'],'NHL results · BoltWatch forecast inputs include MoneyPuck.com');
   }
 }
 select.onchange=()=>{history.pushState(null,'','?id='+select.value);refresh()};
 window.addEventListener('popstate',refresh);
 BoltWatchFeed.watch(refresh);refresh();
})();
