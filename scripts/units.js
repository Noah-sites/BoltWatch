(()=>{
 const box=document.getElementById('units'),out=document.getElementById('shared-ice');
 let loaded=false;
 box.ontoggle=async()=>{
   if(!box.open||loaded)return;
   loaded=true;
   const [nhl,d]=await Promise.all([BoltWatchFeed.load().catch(()=>null),BWHub.load('units',d=>d.source==='MoneyPuck.com'&&d.units?.length)]);
   if(!nhl?.players?.data||!d){out.textContent='Verified shared minutes unavailable. Reopen to retry.';loaded=false;return}
   const names=new Map(nhl.players.data.map(p=>[p.id,p.name]));
   const {table,num,stamp}=BWHub;
   function draw(){
     const rows=d.units.filter(x=>x.seconds>=60*Number(document.getElementById('unit-min').value)&&x.ids.every(i=>names.has(i)));
     const diff=x=>(x.xf-x.xa)*3600/x.seconds;
     if(document.getElementById('unit-order').value==='margin')rows.sort((a,b)=>diff(b)-diff(a));
     out.innerHTML='<p>2026–27 regular season · <a href="https://moneypuck.com/data.htm">MoneyPuck.com</a> · '+stamp(d.fetched)+'. Actual five-on-five usage. Players are listed by ID, without inferred sides. Small samples can swing sharply. Teammates and opposition affect results.</p>'+
     [3,2].map(n=>{
       const group=rows.filter(x=>x.ids.length===n);
       return '<h3>'+(n===3?'Forward trios':'Defensive pairs')+'</h3>'+(group.length?
       table(['Unit','GP','Minutes','Goals','Shot ±','xG for','xG against','xG ±/60'],group.map(x=>[x.ids.map(i=>names.get(i)).join(' / '),x.gp,num(x.seconds/60,1),x.gf+'–'+x.ga,x.sf-x.sa,num(x.xf),num(x.xa),num(diff(x))])):'<p>No units meet the selected minimum.</p>');
     }).join('');
   }
   box.onchange=draw;draw();
 };
})();
