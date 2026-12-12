window.BWHistory=(()=>{
 function cumulative(games,key){
   let value=0;
   return games.map(([a,b])=>value+=key==='wins'?Number(a>b):key==='margin'?a-b:a);
 }
 function ranks(rows,active,key){
   const pool=new Map(rows.filter(p=>key==="gp"||(key==="w")===(p.pos==="G")).map(p=>[p.id,{name:p.name,old:key==='pts'?p.g+p.a:p[key]}]));
   const rank=(v,field)=>1+[...pool.values()].filter(x=>x[field]>v).length;
   for(const p of pool.values())p.total=p.old;
   for(const p of active){
     if(key==='w'&&p.pos!=='G'||['pts','g','a'].includes(key)&&p.pos==='G')continue;
     const value=key==='pts'?p.g+p.a:p[key];if(!Number.isInteger(value))continue;
     const row=pool.get(p.id)||{name:p.name,old:0};
     row.total=row.old+value;pool.set(p.id,row);
   }
   return [...pool.values()].filter(r=>r.total>0).sort((a,b)=>b.total-a.total).map(r=>({...r,now:rank(r.total,'total'),before:r.old?rank(r.old,'old'):null}));
 }
 function milestones(nhl,career){
   const future=nhl.schedule.data.filter(g=>['FUT','PRE'].includes(g.state)&&Date.parse(g.start)>Date.now());
   const rows=[];
   for(const p of nhl.players.data){
     const c=career?.players?.[p.name],totals=c?.id===p.id?c.nhlTotals?.regularSeason:null;
     for(const [metric,pace,all,seasonStep,careerStep] of [
       ['GP',p.gp,totals?.gamesPlayed,20,100],...(p.pos==='G'?[['W',p.w,totals?.wins,10,50]]:
       [['G',p.g,totals?.goals,10,50],['PTS',p.g+p.a,totals?.points,25,100]])]){
       for(const [scope,v,step] of [['TBL',pace,seasonStep],['Career',all,careerStep]]){
         if(!Number.isInteger(v)||!Number.isInteger(pace)||pace<=0||!p.gp)continue;
         const target=(Math.floor(v/step)+1)*step,gap=target-v;
         if(gap>10)continue;
         const games=Math.ceil(gap*p.gp/pace);
         rows.push([p.name,scope+' '+metric,v,target,gap,p.gp>=10?future[games-1]?.date:null,scope==='Career'?c.updated?.slice(0,10):nhl.players.updated.slice(0,10)]);
       }
     }
   }
   return rows.sort((a,b)=>a[4]-b[4]);
 }
 function stages(player){
   const years=new Map();
   for(const r of player.rows.filter(r=>r.league==='NHL'&&r.type===2&&r.gamesPlayed>0)){
     const year=Math.floor(r.season/10000),prev=years.get(year)||{year,gp:0,pts:0};
     prev.gp+=r.gamesPlayed;
     prev.pts=Number.isInteger(r.points)&&prev.pts!==null?prev.pts+r.points:null;
     years.set(year,prev);
   }
   let gp=0,pts=0;
   return [...years.values()].sort((a,b)=>a.year-b.year).map((r,i)=>{
     gp+=r.gp;pts=pts===null||r.pts===null?null:pts+r.pts;
     return {...r,age:player.birthYear?r.year-player.birthYear:null,stage:i+1,total:gp,points:pts};
   });
 }
 return {cumulative,ranks,milestones,stages};
})();
