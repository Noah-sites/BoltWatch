
(function(){const byId=id=>document.getElementById(id);const body=byId('cap-rows');const rows=Array.from(body.rows);const today=new Date();for(const r of rows){if(!r.dataset.dob)continue;const [y,m,d]=r.dataset.dob.split('-').map(Number);const age=today.getUTCFullYear()-y-(today.getUTCMonth()+1<m||today.getUTCMonth()+1===m&&today.getUTCDate()<d?1:0);r.dataset.age=String(age);r.querySelector('.cap-age').textContent=String(age)}const controls=['cap-search','cap-group','cap-pos','cap-fa'];const headers=Array.from(document.querySelectorAll('.cap-table th[data-sort]'));let sortKey='hit',direction=-1;const textKeys=new Set(['name','pos','fa','clause']);function value(r,k){const d=r.dataset;if(k.startsWith('year'))return Number(d.expiry)>=Number(k.slice(4))?Number(d.hit):null;if(k==='pct')return Number(d.hit);if(k==='years'||k==='expiry')return Number(d.expiry);if(textKeys.has(k))return d[k]||null;return d[k]!==undefined&&d[k]!==''?Number(d[k]):null}function compare(a,b){const x=value(a,sortKey),y=value(b,sortKey);if(x==null||y==null)return x==null?(y==null?0:1):-1;return direction*(typeof x==='string'?x.localeCompare(y):x-y)}headers.forEach(h=>h.querySelector('button').addEventListener('click',()=>{const key=h.dataset.sort;if(sortKey===key)direction*=-1;else{sortKey=key;direction=textKeys.has(key)||key==='age'||key==='expiry'||key==='years'?1:-1}render()}));function render(){const q=byId('cap-search').value.toLowerCase().trim(),g=byId('cap-group').value,p=byId('cap-pos').value,f=byId('cap-fa').value;headers.forEach(h=>{const active=h.dataset.sort===sortKey;if(active)h.setAttribute('aria-sort',direction===1?'ascending':'descending');else h.removeAttribute('aria-sort')});let n=0,total=0;rows.sort((a,b)=>compare(a,b)||a.dataset.name.localeCompare(b.dataset.name)).forEach(r=>{let d=r.dataset;let ok=d.name.toLowerCase().includes(q)&&(g==='all'||d.group===g)&&(p==='all'||(p==='F'?!['D','G'].includes(d.pos):d.pos===p))&&(f==='all'||(f==='2027'?d.expiry==='2027':f==='UFA'?d.fa.startsWith('UFA'):d.fa===f));r.hidden=!ok;if(ok){n++;total+=Number(d.hit)}body.appendChild(r)});byId('cap-count').textContent=n+' listed contracts';byId('cap-total').textContent='Sum of shown AAVs: '+total.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})+' (not team cap hit)';byId('cap-empty').hidden=n!==0}controls.forEach(id=>byId(id).addEventListener(id==='cap-search'?'input':'change',render));render()})();

/* Contract comparison: calculated from existing cap rows and the published NHL/analytics feeds.
   No league-wide contract data is assumed or imputed. */
(function(){
 const contractBench=function contractBench(contracts,nhl,analytics){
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
 const byId=id=>document.getElementById(id);
 const rows=Array.from(byId('cap-rows').rows).map(r=>({name:r.dataset.name,pos:r.dataset.pos,hit:Number(r.dataset.hit),fa:r.dataset.fa,age:r.dataset.age?Number(r.dataset.age):null}));
 const box=document.createElement('details');box.className='cap-panel';
 const heading=document.createElement('summary');heading.className='cap-note';heading.style.cursor='pointer';heading.style.fontWeight='700';heading.style.padding='13px 15px';heading.textContent='Contract Value & Efficiency';box.append(heading);
 const content=document.createElement('div');box.append(content);
 const parent=byId('cap-rows').closest('section');parent.before(box);
 const note=(s)=>{const p=document.createElement('p');p.className='cap-note';p.textContent=s;content.append(p);return p};
 let busy=false,loaded=false,loaderPromise;
 function loader(){
  if(window.BoltWatchData)return Promise.resolve();
  if(!loaderPromise)loaderPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='scripts/data-loader.js';s.onload=resolve;s.onerror=()=>{s.remove();loaderPromise=null;reject(Error('Data loader unavailable'))};document.head.append(s)});
  return loaderPromise;
 }
 const money=n=>typeof n==='number'&&Number.isFinite(n)?(n<0?'−':n>0?'':'')+'$'+(Math.abs(n)/1e6).toFixed(2)+'M':'—';
 async function render(){
  if(!box.open||busy||loaded)return;busy=true;content.replaceChildren();const status=note('Loading verified cap and performance snapshots…');status.setAttribute('role','status');
  try{
   await loader();
   const [nhl,analytics]=await Promise.all([BoltWatchData.load('nhl.json',j=>j?.schema===1&&Array.isArray(j.players?.data)),BoltWatchData.load('card-percentiles.json',j=>j?.schema===1&&j.overallModel==='season-performance-v1'&&j.overalls)]);
   if(!nhl||!analytics||nhl.season!==analytics.season)throw Error('No matching current-season data');
   const values=contractBench(rows,nhl,analytics);content.replaceChildren();
   note('Internal benchmark, not a league-wide fair-market valuation. Estimates use up to five similar Tampa Bay veterans with unrestricted expiry status, matching position group, age, overall performance percentile and ice time. A minimum of three comparable players and 15 games are required. Ratings must be non-provisional. No estimate is shown without sufficient evidence.');
   note('Efficiency = projected 82-game points per $1M AAV (skaters only). It does not measure defense or total player value. Surplus is the internal benchmark minus the listed AAV; it is not actual cap savings. Existing contract snapshot dates and sources apply.');
   const scroll=document.createElement('div');scroll.className='cap-scroll';const table=document.createElement('table');table.className='cap-table cap-value-table';
   const head=table.createTHead(),h=head.insertRow(),body=table.createTBody();
   const cols=[['name','Player'],['hit','AAV'],['efficiency','82G PTS / $1M'],['estimate','Peer benchmark'],['surplus','Difference'],['peers','Comparable teammates']];
   let key='surplus',dir=-1;
   function paint(){
    body.replaceChildren();
    const sorted=values.slice().sort((a,b)=>{const x=a[key],y=b[key];if(x==null||y==null)return x==null?(y==null?a.name.localeCompare(b.name):1):-1;return dir*(typeof x==='string'?x.localeCompare(y):x-y)||a.name.localeCompare(b.name)});
    for(const v of sorted){const row=body.insertRow();const vals=[v.name,money(v.hit),v.efficiency==null?'—':v.efficiency.toFixed(1),money(v.estimate),v.estimate==null?'—':(v.surplus>0?'+':'')+money(v.surplus),v.reason||''];
      vals.forEach((s,i)=>{const td=row.insertCell();td.textContent=s;if(i===5){
       const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent=v.peers?v.peers.length+' peers':'Why unavailable';detail.append(summary);
       const list=document.createElement('div');list.className='cap-peer-list';
       if(v.peers){v.peers.forEach(p=>{const line=document.createElement('div');line.textContent=p.name+' · '+money(p.hit);list.append(line)})}else list.textContent=v.reason||'No qualifying sample';
       detail.append(list);td.replaceChildren(detail);
      }if(i===4&&v.estimate!=null)td.style.color=v.surplus>0?'#91ddbd':v.surplus<0?'#ffbeac':'var(--text)'});
    }
    for(const th of h.cells){if(th.dataset.key===key)th.setAttribute('aria-sort',dir===1?'ascending':'descending');else th.removeAttribute('aria-sort')}
   }
   for(const [k,label] of cols){const th=document.createElement('th');th.scope='col';th.dataset.key=k;h.append(th);if(k==='peers'){th.textContent=label;continue}const b=document.createElement('button');b.className='cap-sort-button';b.type='button';b.textContent=label;const arrow=document.createElement('span');arrow.className='cap-sort-arrow';arrow.setAttribute('aria-hidden','true');b.append(arrow);th.append(b);b.onclick=()=>{if(key===k)dir*=-1;else{key=k;dir=k==='name'?1:-1}paint()}}
   scroll.append(table);content.append(scroll);paint();
   note(values.filter(x=>x.estimate!=null).length+' of '+values.length+' matched NHL players have comparable samples. Performance feed: '+String(analytics.fetched||'date unavailable')+'. Recalculates on opening this section in a new page visit.');
   loaded=true;
  }catch{status.textContent='Contract comparison temporarily unavailable. Close and reopen to retry.'}finally{busy=false}
 }
 box.addEventListener('toggle',render);
})();
