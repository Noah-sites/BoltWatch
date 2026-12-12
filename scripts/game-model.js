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
 return {final,live,featured,phase,forecast,attempts,lines};
})();
