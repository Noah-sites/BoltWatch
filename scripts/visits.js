/* Optional local diagnostics. Never store URLs, user IDs, search terms, names or network identifiers. */
(()=>{
 const key='boltwatch-reading-v1',control=document.getElementById('reading'),status=document.getElementById('usage');
 const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
 let model=read(),start=0;
 function write(){
   try{localStorage.setItem(key,JSON.stringify(model));return true}catch{return false}
 }
 function paint(){
   if(!control)return;
   control.textContent=model?'Clear and disable local counts':'Enable local counts';
   status.textContent=model?model.days+' active day'+(model.days===1?'':'s')+' · '+Object.entries(model.pages).sort((a,b)=>b[1].views-a[1].views).map(([k,p])=>k+' '+p.views+' views / '+Math.round(p.seconds)+'s').join(' · '):'Local counts are off.';
 }
 function enter(){
   if(!model||document.hidden)return;
   const today=new Date().toDateString(),name=(location.pathname.split('/').pop()||'index.html').replace('.html','');
   if(!/^[a-z-]+$/.test(name))return;
   if(model.date!==today){model.date=today;model.days++}
   const p=model.pages[name]??={views:0,seconds:0};p.views++;start=performance.now();write();
 }
 function pause(){
   if(!model||!start||!read())return;
   const name=(location.pathname.split('/').pop()||'index.html').replace('.html','');
   if(model.pages[name])model.pages[name].seconds+=(performance.now()-start)/1000;
   start=0;write();
 }
 if(control)control.onclick=()=>{
   if(model){model=null;try{localStorage.removeItem(key)}catch{}}
   else{model={days:0,pages:{}};if(!write()){model=null;status.textContent='Storage is unavailable.';return}enter()}
   paint();
 };
 window.addEventListener('storage',ev=>{if(ev.key===key){model=read();paint()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(model)start=performance.now()});
 window.addEventListener('pagehide',pause);
 enter();paint();
})();
