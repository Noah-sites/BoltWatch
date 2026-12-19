(()=>{
 const {$,esc:e,table,options,render,load,num,stamp}=BWHub;
 const {ranks,milestones,stages,cumulative}=BWHistory;
 const query=new URLSearchParams(location.search),view=$('view'),filters=$('filters');
 const year=y=>y+'–'+String(+y+1).slice(-2);
 const nhl=()=>BoltWatchFeed.load().catch(()=>null);
 const careers=()=>load('player-careers',d=>d.players);
 const archive=()=>load('franchise-history',d=>d.seasons?.length&&d.alumni);
 const roster=()=>load('roster-snapshot',d=>Array.isArray(d.players));
 const unavailable='Verified records unavailable. Try another view.';
 let ticket=0;
 function choose(label,items,start){
   const l=document.createElement('label'),s=document.createElement('select');
   l.textContent=label;s.innerHTML=options(items);l.append(s);filters.append(l);
   if(items.some(([k])=>String(k)===String(start)))s.value=start;
   return s;
 }
 function chart(a,b,label,season){
   const max=Math.max(1,...a,...b),min=Math.min(0,...a,...b),n=Math.max(a.length,b.length);
   const path=(v,color,dash='')=>'<polyline '+dash+' stroke="'+color+'" fill="none" stroke-width="3" points="'+[0,...v].map((x,i)=>(40+560*i/n)+','+(174-152*(x-min)/(max-min))).join(' ')+'"/>';
   const grid=[.25,.5,.75].map(part=>{
     const y=174-152*part;
     return '<path d="M40 '+y+'H600" stroke="var(--line)"/>';
   }).join('');
   return '<div class="season-key"><span>2026–27</span><span>'+season+'</span></div><svg class="season-chart" viewBox="0 0 620 210" role="img" aria-label="'+label+' through '+n+' games. Solid line for 2026–27, dashed for '+season+'. End values are in the table.">'+grid+'<g fill="var(--muted)" font-size="14"><text y="25">'+max+'</text><text y="174">'+min+'</text><text x="40" y="201">Start</text><text x="525" y="201">Game '+n+'</text></g><path d="M40 18V175H600" fill="none" stroke="#6583a5"/>'+path(b,'var(--bw-chart-secondary)','stroke-dasharray="7 4"')+path(a,'var(--bw-chart-primary)')+'</svg>';
 }
 async function seasons(t){
   const [d,n]=await Promise.all([archive(),nhl()]);
   if(!d||!n?.schedule)return;
   if(t!==ticket)return;
   const years=d.seasons.slice().reverse().map(s=>[s.year,year(s.year)+([2003,2019,2020].includes(s.year)?' · Cup':'')]);
   const pick=choose('Compare with',years,2020),metric=choose('Cumulative metric',[['goals','Goals scored'],['margin','Goal differential'],['wins','Wins']]);
   const current=n.schedule.data.filter(g=>['OFF','FINAL'].includes(g.state)&&Number.isInteger(g.score)&&Number.isInteger(g.against)).map(g=>[g.score,g.against]);
   let request=0;
   async function draw(){
     const seq=++request,y=+pick.value;
     const past=await load('history-'+y,d=>d.year===y&&Array.isArray(d.games));
     if(t!==ticket||seq!==request)return;
     const prior=past?.games.filter(r=>r[2]===2).map(r=>r.slice(5,7));
     if(!prior?.length||!current.length)return render(unavailable);
     const count=Math.min(prior.length,current.length);
     const line=a=>cumulative(a.slice(0,count),metric.value);
     const row=(name,list)=>{
       const sample=list.slice(0,count),gf=cumulative(sample,'goals').at(-1),ga=gf-cumulative(sample,'margin').at(-1);
       return [name,count,cumulative(sample,'wins').at(-1),gf,ga,num(gf/(gf+ga)*100,1)+'%'];
     };
     render('<h2>'+e(metric.selectedOptions[0].textContent)+' through '+count+' games</h2>'+chart(line(current),line(prior),e(metric.selectedOptions[0].textContent),year(y))+table(['Season','GP','Wins','GF','GA','Goal share'],[row('2026–27',current),row(year(y),prior)])+'<p>Goal share puts scoring in the context of both teams in these games. No league-wide era adjustment. Final scores include shootout decisions. NHL schedule checked '+stamp(n.schedule.checked)+'.</p><a href="teams.html#franchise-history">Archived rosters and season results</a>');
   }
   filters.onchange=draw;await draw();return true;
 }
 async function records(t){
   const [a,n,c]=await Promise.all([archive(),nhl(),careers()]);
   if(t!==ticket||!a||!n?.players||!n.schedule)return;
   const key=choose('Franchise leaderboard',[['pts','Points'],['g','Goals'],['a','Assists'],['gp','Games played'],['w','Goalie wins']]);
   function draw(){
     const all=ranks(a.alumni,n.players.data,key.value);
     const rows=all.filter((x,i)=>i<10||x.before&&x.before>x.now&&x.now<=50);
     render('<p><a href="#milestones">Jump to Milestone Tracker ↓</a></p><h2>Recorded leaders</h2><p>'+a.seasons.length+' of '+a.expected+' historical seasons plus this year. '+(a.seasons.length<a.expected?'Partial rankings only. Missing '+Array.from({length:34},(_,i)=>1992+i).filter(y=>y!==2004&&!a.seasons.some(s=>s.year===y)).map(year).join(', ')+'. ':'')+'<a href="https://records.nhl.com/tbl">Official franchise records</a></p><p>Top ten and climbers into or within the top 50. Movement since the end of 2025–26, with ties sharing rank. NHL totals updated '+stamp(n.players.updated)+'.</p>'+
       table(['Player','Now','Previous','Total'],rows.map(r=>[r.name,r.now,r.before,r.total]))+
       '<h2 id="milestones">Milestone Tracker</h2><p>Players within ten of a regular-season milestone. Pace dates assume every remaining scheduled game and the current Tampa rate, after at least ten appearances. Career totals have their own dates. No estimate beyond the published schedule. Goalie dates assume a start every game.</p>'+
       table(['Player','Scope','Now','Target','To go','Pace date','As of'],milestones(n,c)));
   }
   filters.onchange=draw;draw();return true;
 }
 async function players(t){
   const doc=await careers();if(t!==ticket||!doc)return;
   const names=Object.values(doc.players).filter(x=>x.position!=='G'&&stages(x).length).map(x=>[x.name,x.name]);
   const a=choose('Skater',names,'Nikita Kucherov'),b=choose('Compare',names,'Brayden Point'),mode=choose('Match by',[['stage','NHL season number'],['age','Age in starting year'],['total','Career GP (±20)']]);
   function draw(){
     const x=doc.players[a.value],y=doc.players[b.value],key=mode.value,prior=stages(y);
     const joined=stages(x).flatMap(r=>{
       if(r[key]==null)return [];
       const gap=s=>Math.abs(s[key]-r[key]);
       const s=prior.filter(s=>s[key]!=null&&gap(s)<=(key==='total'?20:0)).sort((u,v)=>gap(u)-gap(v))[0];
       return s?[[r[key],year(r.year),r.total,r.points,year(s.year),s.total,s.points]]:[];
     });
     render('<h2>'+e(a.value)+' / '+e(b.value)+'</h2><p>Cumulative regular-season NHL totals through each recorded season, including partial seasons. GP mode uses nearest season boundaries. Age uses calendar years, when birth years are verified. No scoring-era correction.</p>'+
       (joined.length?table(['Match','First season','GP','PTS','Second season','GP','PTS'],joined):'<p>No matching stages or verified birth years.</p>')+'<p>Career records checked '+stamp(x.updated)+' and '+stamp(y.updated)+'.</p>');
   }
   filters.onchange=draw;draw();return true;
 }
 function trend(p,doc){
   const r=doc?.players[p.name],list=(r?.rows||[]).filter(x=>x.type===2&&x.gamesPlayed>0).sort((a,b)=>a.season-b.season);
   const rows=list.slice(-8).map(x=>{
     const rate=x=>Number.isInteger(x?.points)&&x.gamesPlayed?x.points/x.gamesPlayed:null;
     const matches=list.filter(y=>y.league===x.league&&y.season===x.season-10001);
     const prev=matches.length===1?matches[0]:null;
     const delta=rate(prev)!=null&&rate(x)!=null&&prev.gamesPlayed>=15&&x.gamesPlayed>=15?rate(x)-rate(prev):null;
     return [year(Math.floor(x.season/10000)),x.league,x.team,x.gamesPlayed,x.points,num(rate(x)),num(delta)];
   });
   return '<h3>#'+p.rank+' · '+e(p.name)+'</h3><p>'+e(p.stage)+' · '+e(p.role)+'</p><p>'+e(p.note)+'</p>'+
     (rows.length?table(['Season','League','Team','GP','PTS','P/GP','YoY'],rows)+'<p>Career feed · '+stamp(r.updated)+'</p>':'<p>No verified development history.</p>');
 }
 async function pipeline(t){
   const [c,r]=await Promise.all([careers(),roster()]);if(t!==ticket||!r)return;
   const list=RANKINGS.map((x,i)=>[i,x.name]),a=choose('Prospect',list,query.get('a')||0),b=choose('Compare',list,query.get('b')||1);
   function draw(){
     const pair=[RANKINGS[a.value],RANKINGS[b.value]];
     const html=table(['Prospect','Age','Pos','Tier','Editorial stage'],pair.map(p=>{
       const info=r.players.find(x=>x.name===p.name);return [p.name,info?.age,info?.pos,p.tier,p.stage];
     }));
     render('<h2>The Pipeline</h2><p>Compare two prospects at the same stage or follow a player from league to league. <a href="scouting.html">BoltWatch 20</a> · <a href="history.html?view=depth">Depth by position</a></p>'+html+'<p>Readiness is a projection. Roles and competition vary by league. Year-over-year changes require 15 games in each same-league stint and one prior stint. No cross-league equivalency is assumed. Ages use the saved roster.</p>'+pair.map(x=>trend(x,c)).join('')+'<a href="scouting.html">Scouting board and sources</a>');
     BWShare($('output'),'Prospects',pair.map(x=>x.name).join(' / '),pair.flatMap(x=>['#'+x.rank+' · '+x.name+' · Tier '+x.tier,x.stage]),'Editorial scouting board · 2026–27 · stages are projections');
     const u=new URL(location.href);u.searchParams.set('a',a.value);u.searchParams.set('b',b.value);history.replaceState(null,'',u);
   }
   filters.onchange=draw;draw();return true;
 }
 async function depth(t){
   const [cap,r]=await Promise.all([BWContracts(),roster()]);if(t!==ticket||!r)return;
   const contracts=cap.rows,positions=['C','LW','RW','F','D','G'];
   const rows=positions.map(pos=>{
     const group=contracts.filter(x=>x.pos===pos),nhl=group.filter(x=>x.active);
     return [pos,nhl.length,group.length-nhl.length,nhl.filter(x=>x.age>=32).length,nhl.filter(x=>x.expiry===2027).length,nhl.filter(x=>x.expiry>=2028).length];
   });
   const board=r.players.map(x=>({...x,deal:contracts.find(p=>p.name===x.name),rank:RANKINGS.find(p=>p.name===x.name)})).filter(x=>x.rank||x.affiliate||x.deal||x.draft);
   const max=Math.max(1,...rows.map(([,a,b])=>a+b));
   const chart=rows.map(([pos,nhl,other])=>'<div class="depth-row"><b>'+e(pos)+'</b>'+
     '<span class="depth-bar" aria-hidden="true"><i style="width:'+100*nhl/max+'%"></i><i style="width:'+100*other/max+'%"></i></span>'+
     '<span>'+nhl+' NHL · '+other+' other</span></div>').join('');
   render('<h2>Depth by position</h2><p>'+e(cap.date)+' <a href="cap.html">The Cap Outlook</a> · <a href="history.html?view=pipeline">The Pipeline</a></p>'+
     '<div class="depth-figure"><div class="depth-key"><span>NHL / IR</span><span>Other signed players</span></div>'+chart+'</div>'+
     '<p>F denotes an unspecified forward. The last three columns cover the NHL group. Expiring deals can be renewed.</p>'+table(['Position','NHL group','Other signed','Age 32+','Expiring','Signed next'],rows)+
     '<h2>Development and coverage</h2><p>A signed row indicates a listed Tampa contract. A draft record alone cannot establish current rights. Affiliate coverage by itself does not indicate ownership.</p>'+
     table(['Player','Pos','Age','Contract or coverage','Expires','Scouting stage'],board.sort((a,b)=>a.pos.localeCompare(b.pos)).map(x=>[x.name,x.pos,x.age,x.deal?'Signed · '+(x.deal.active?'NHL group':'Other'):x.affiliate?'Affiliate coverage':x.draft?'Drafted · rights unverified':'Rights unverified',x.deal?.expiry,x.rank?.stage])));
   return true;
 }
 async function open(){
   const t=++ticket;filters.replaceChildren();filters.onchange=null;render('Loading selected records…');
   let ok;try{ok=await ({seasons,records,players,pipeline,depth})[view.value](t)}catch{}
   if(!ok&&ticket===t)render(unavailable);
 }
 if([...view.options].some(x=>x.value===query.get('view')))view.value=query.get('view');
 view.onchange=()=>{history.replaceState(null,'','?view='+view.value);open()};open();
})();
