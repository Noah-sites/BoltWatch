/* Experimental game marks use only the selected game's results and fixed role priors. */
window.BWGrades=(()=>{
 const finite=Number.isFinite, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const marks=['F','D−','D','D+','C−','C','C+','B−','B','B+','A−','A','A+'];
 const mark=v=>marks[clamp(Math.round((v-42)/4),0,12)];
 const roles={F:{allPoints:35,evOff:20,evDef:20,roleTOI:15,penalties:10},
   D:{allPoints:15,evOff:15,evDef:40,roleTOI:20,penalties:10},G:{gsax60:100}};
 function season(doc,id){
   const r=doc?.overalls?.[id],pos=r?.position,w=roles[pos],m=r?.minutes;
   const sample=pos==='G'?600:300;
   const row=(pos==='G'?doc?.goalies:doc?.players)?.[id];
   if(!w||!finite(m)||m<=0||!Object.keys(w).every(k=>finite(row?.[k]?.rank)&&row[k].rank>=0&&row[k].rank<=100))return null;
   const raw=Object.keys(w).reduce((s,k)=>s+w[k]*row[k].rank/100,0);
   const adjusted=50+(raw-50)*m/(m+sample);
   const scale=[[0,70],[10,75],[25,78],[50,81],[75,85],[90,88],[95,90],[99,93],[100,95]];
   const i=scale.findIndex(([x],i)=>i&&adjusted<=x);
   const [a,b]=scale[i-1],[c,d]=scale[i];
   return {rating:Math.round(b+(adjusted-a)*(d-b)/(c-a)),m,pos};
 }
 function grade(r){
   if(r.teamAbbrev!=='TBL'||!/^\d{1,3}:[0-5]\d$/.test(r.toi)||!['G','D','C','F','LW','RW'].includes(r.pos))return null;
   const [min,sec]=r.toi.split(':').map(Number),t=min+sec/60;
   if(t<=0||t>65)return null;
   let delta,reason;
   if(r.pos==='G'){
     const n=r.shotsAgainst,a=r.goalsAgainst;
     if(!Number.isInteger(n)||n<=0||!Number.isInteger(a)||a<0||a>n)return null;
     delta=11*(.10*n-a)*n/(n+8);
     reason=(n-a)+' saves on '+n+' shots';
   }else{
     const {goals:g,assists:a,shots:s,plusMinus:pm,pim}=r;
     if(![g,a,s,pm,pim].every(Number.isInteger)||Math.min(g,a,s,pim)<0||s<g)return null;
     const d=r.pos==='D',expected=(d?1:2)*t/60;
     delta=(16*(g+a-expected)+1.6*(s-g-(d?4:6)*t/60)+(d?5:3)*clamp(pm,-3,3)-Math.min(6,pim))*t/(t+5);
     reason=(g+a)+' PTS · '+s+' shots · '+(pm>0?'+':'')+pm+' · '+pim+' PIM';
   }
   const score=clamp(Math.round(70+delta),0,100);
   return {score,letter:mark(score),reason:reason+' · '+r.toi+' TOI'};
 }
 function summary(games,pos){
   const rows=(games||[]).filter(g=>g.teamAbbrev==='TBL').slice().sort((a,b)=>a.gameDate.localeCompare(b.gameDate)).map(r=>grade({...r,pos})).filter(Boolean);
   const mean=a=>mark(a.reduce((s,g)=>s+g.score,0)/a.length);
   return rows.length?'Last '+rows.at(-1).letter+' · L'+Math.min(5,rows.length)+' '+mean(rows.slice(-5))+' · Season '+mean(rows)+' ('+rows.length+')':'';
 }
 function report(box){
   const rows=box.map(x=>[x,grade(x)]).filter(r=>r[1]).sort((a,b)=>b[1].score-a[1].score);
   if(!rows.length)return '';
   const {esc,table}=BWHub;
   return '<h2 id="postgame-grades">Postgame Grades</h2><p class="accent">'+rows.slice(0,3).map(([x,g])=>esc(x.name)+' '+g.letter).join(' · ')+'</p><p>Lightning standouts are ranked by experimental BoltScore grades. Ties share a score. <a href="predictions.html#boltscore">How to read grades</a></p>'+table(['Report card','Grade','Box score factors'],rows.map(([x,g])=>[x.name,g.letter,g.reason]));
 }
 async function mount(root,p,id){
   const [doc,logs]=await Promise.all([bwCardLeagueLoad(),BoltWatchData.load('game-logs.json',d=>d?.season===20262027&&d.players)]);
   if(!root.isConnected)return;
   const rating=season(doc,id),text=summary(logs?.players[id]?.games,p.pos);
   if(!rating&&!text)return;
   const node=document.createElement('details'),title=document.createElement('summary');
   title.textContent='BoltScore · experimental'+(text?' · '+text:'');
   node.append(title);
   const info=document.createElement('p');
   info.textContent=rating?'Season OVR sensitivity check · '+rating.rating+' after shrinking positional ranks toward average ('+rating.m+' min, '+String(doc.fetched).slice(0,10)+'). ':'Season sample unavailable. ';
   const link=document.createElement('a');link.href='predictions.html#boltscore';link.textContent='Method and limits';
   info.append(link);node.append(info);node.className='bw-grades';root.append(node);
 }
 return {season,grade,summary,report,mount};
})();
