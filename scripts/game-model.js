window.BWGame=(()=>{
 const final=g=>['FINAL','OFF'].includes(g.state)&&Number.isInteger(g.score)&&Number.isInteger(g.against)&&g.score!==g.against;
 const live=g=>['LIVE','CRIT'].includes(g.state);
 const phase=g=>final(g)?'Final':live(g)?'In progress':['FUT','PRE'].includes(g.state)?(Date.parse(g.start)>Date.now()?'Pregame':'Awaiting update'):'Schedule change';
 function featured(games,now=Date.now()){
   const last=games.filter(final).at(-1);
   return games.find(live)||(last&&now-Date.parse(last.start)<14*3600000?last:null)||games.find(g=>['FUT','PRE'].includes(g.state))||last;
 }
 function forecast(g,p){
   const matches=x=>x?.id===g.id&&g.start===x.start&&x.home===g.home&&Date.parse(x.recorded)<Date.parse(g.start)&&Number.isFinite(x.probability)&&x.probability>=0&&x.probability<=1;
   const lock=p?.archive?.[g.id],latest=p?.upcoming?.find(matches);
   return {lock:matches(lock)?lock:null,latest:phase(g)==='Pregame'?latest:null};
 }
 function attempts(g,doc){
   const meta=doc?.games?.[g.id];
   if(!final(g)||meta?.date!==g.date||meta.home!==g.home)return [];
   const rows=doc.shots.filter(r=>r[0]===g.id);
   if(rows.length!==meta.attempts)return [];
   for(const side of [true,false]){
     const goals=rows.filter(r=>r[1]===side&&r[7]==='GOAL').length;
     const score=side?g.score:g.against;
     if(goals!==score-Number(g.result_type==='SO'&&score===Math.max(g.score,g.against)))return [];
   }
   return rows;
 }
 function lines(g,logs,players){
   return players.flatMap(p=>{
     const row=logs?.players[p.id]?.games?.find(x=>x.gameId===g.id&&x.teamAbbrev==='TBL'&&x.gameDate===g.date&&x.homeRoadFlag===(g.home?'H':'R'));
     return row?[{...row,name:p.name,id:p.id,pos:p.pos}]:[];
   });
 }
 function timeline(rows){
   const goals=rows.filter(r=>r[7]==='GOAL');
   if(!goals.length||goals.some(r=>!Number.isInteger(r[12])||r[12]<(r[8]-1)*1200||r[12]>Math.min(3900,r[8]*1200)))return null;
   goals.sort((a,b)=>a[12]-b[12]);
   if(goals.some((r,i)=>i&&r[12]===goals[i-1][12]))return null;
   let own=0,other=0;
   return goals.map(r=>{
     const t=r[12]-(r[8]-1)*1200;
     r[1]?own++:other++;
     return {r,score:own+'–'+other,margin:own-other,time:'P'+r[8]+' · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
   });
 }
 return {final,live,featured,phase,forecast,attempts,lines,timeline};
})();
