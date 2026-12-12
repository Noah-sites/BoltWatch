/* Same-team comparison only. */
window.BWContractBench=function contractBench(contracts,nhl,analytics){
  const finite=x=>typeof x==='number'&&Number.isFinite(x);
  const group=p=>p==='D'?'D':p==='G'?'G':'F';
  const players=new Map(nhl.players.data.map(p=>[p.name,p]));
  const eligible=contracts.flatMap(c=>{
    const p=players.get(c.name),o=analytics.overalls?.[p?.id];
    if(!p||!o||o.provisional!==false||!finite(o.percentile)||o.percentile<0||o.percentile>100||!finite(o.minutes)||o.minutes<=0||!finite(p.gp)||p.gp<15||!finite(c.age)||c.age<18||!finite(c.hit)||c.hit<=0||c.fa!=='UFA'||group(c.pos)!==o.position||group(p.pos)!==o.position)return [];
    return [{...c,id:p.id,position:o.position,rank:o.percentile,usage:o.minutes/p.gp,gp:p.gp}];
  });
  return contracts.filter(c=>players.has(c.name)).map(c=>{
    const p=players.get(c.name),self=eligible.find(x=>x.name===c.name);
    const efficiency=p.pos!=='G'&&p.gp>=15&&finite(p.g)&&finite(p.a)&&finite(c.hit)&&c.hit>0?(p.g+p.a)*82/p.gp/(c.hit/1e6):null;
    if(!self)return {...c,efficiency,estimate:null,reason:'Insufficient sample, goalie or restricted contract'};
    const peers=eligible.filter(x=>x.id!==self.id&&x.position===self.position&&Math.abs(x.rank-self.rank)<=30&&Math.abs(x.age-self.age)<=8&&Math.abs(x.usage-self.usage)<=7).map(x=>{
      const distance=Math.hypot((x.rank-self.rank)/20,(x.age-self.age)/5,(x.usage-self.usage)/4);
      return {...x,distance,weight:1/(.5+distance)};
    }).sort((x,y)=>x.distance-y.distance||x.name.localeCompare(y.name)).slice(0,5);
    if(peers.length<3)return {...c,efficiency,estimate:null,reason:'Fewer than three comparable teammates'};
    const weight=peers.reduce((s,x)=>s+x.weight,0);
    const estimate=Math.round(peers.reduce((s,x)=>s+x.hit*x.weight,0)/weight/100000)*100000;
    return {...c,efficiency,estimate,surplus:estimate-c.hit,peers:peers.map(x=>({name:x.name,hit:x.hit})),low:Math.min(...peers.map(x=>x.hit)),high:Math.max(...peers.map(x=>x.hit))};
  });
};
