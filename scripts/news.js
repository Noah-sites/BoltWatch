/* The digest uses seven Eastern calendar days, including today. The full archive
   keeps its own filters and never supplies an unconfirmed item to the digest. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const list=$('news-list'),status=$('news-status'),weekly=$('weekly');
 const buttons=Array.from(document.querySelectorAll('[data-filter]'));
 const labels={official:'Official',reported:'Reported',rumor:'Rumor / analysis'};
 let stories=[],filter='all',loaded=false;

 function kind(x){return Object.hasOwn(labels,x.kind)?x.kind:'reported'}
 function node(tag,cls,value){
   const e=document.createElement(tag);
   if(cls)e.className=cls;
   if(value)e.textContent=value;
   return e;
 }
 function sourceLink(x,cls){
   const a=node('a',cls);
   a.href=x.url;
   a.target='_blank';
   a.rel='noopener noreferrer';
   return a;
 }
 function validDate(s){
   return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 }
 function clean(rows){
   const seen=new Set(),cutoff=today();
   return rows.filter(x=>{
     if(!x||typeof x.title!=='string'||!x.title.trim()||typeof x.source!=='string'||!x.source.trim()||!validDate(x.date)||x.date>cutoff)return false;
     try{
       const u=new URL(x.url);
       u.hash='';
       if(u.protocol!=='https:'||u.username||u.password||seen.has(u.href))return false;
       seen.add(u.href);
       return true;
     }catch{return false}
   }).sort((a,b)=>b.date.localeCompare(a.date));
 }
 function today(){
   const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
   return ['year','month','day'].map(key=>parts.find(p=>p.type===key).value).join('-');
 }
 const short=date=>new Date(date).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
 function desk(x){
   const name=new URL(x.url).hostname.replace(/^www\./,'');
   if(name==='syracusecrunch.com'||name==='orlandosolarbearshockey.com'||/\b(Syracuse|Orlando)\b/i.test(x.source))return 'Affiliates';
   if(name==='nhl.com'&&x.kind==='official')return 'Official news';
   return 'Reporting';
 }
 async function results(from,to){
   const schedule=await BoltWatchFeed.load().then(x=>x.schedule).catch(()=>null);
   if(!Array.isArray(schedule?.data)||!Number.isFinite(Date.parse(schedule.updated)))return;
   const rows=node('div','weekly-results'),seen=new Set();
   for(const g of schedule.data){
     if(!g||!['OFF','FINAL'].includes(g.state)||!validDate(g.date)||g.date<from||g.date>to||
        !Number.isSafeInteger(g.id)||seen.has(g.id)||!g.opponent||g.score===g.against||
        ![g.score,g.against].every(v=>Number.isInteger(v)&&v>=0))continue;
     seen.add(g.id);
     const a=node('a');
     a.href='game.html?id='+g.id;
     a.append(node('span','',short(g.date)+' · '+(g.home?'vs. ':'at ')+g.opponent),
       node('b','',(g.score>g.against?'W ':'L ')+g.score+'–'+g.against+(['OT','SO'].includes(g.result_type)?' '+g.result_type:'')));
     rows.append(a);
   }
   if(!seen.size)return;
   rows.append(node('small','','Lightning finals · NHL schedule updated '+BoltWatchFeed.stamp(schedule.updated)));
   $('digest').prepend(rows);
 }
 function digest(){
   const to=today(),from=new Date(Date.parse(to)-6*86400000).toISOString().slice(0,10);
   const picks=new Map();
   for(const x of stories){
     if(!['official','reported'].includes(x.kind)||x.date<from||x.date>to)continue;
     const label=desk(x);
     if(!picks.has(label))picks.set(label,x);
   }
   $('week-range').textContent=short(from)+' – '+short(to)+', '+to.slice(0,4)+' ET';
   const items=node('div','weekly-picks');
   for(const [label,x] of picks){
     const a=sourceLink(x);
     a.append(node('small','',label+' · '+short(x.date)),node('strong','',x.title),node('span','',x.source+' ↗'));
     items.append(a);
   }
   if(!picks.size)items.append(node('p','','No official or reported stories in the past seven days.'));
   $('digest').replaceChildren(items);
   weekly.hidden=false;
   if(location.hash==='#weekly')weekly.open=true;
   results(from,to).catch(()=>{}); // An unavailable scoreboard must not hide the stories.
 }
 function render(){
   if(!loaded)return;
   list.replaceChildren();
   const items=stories.filter(x=>filter==='all'||kind(x)===filter);
   if(!items.length){list.append(node('p','news-empty','No stories in this category.'));return}
   for(const x of items){
     const a=sourceLink(x,'news-story'),meta=node('div','news-meta');
     meta.append(node('span','news-tag '+kind(x),labels[kind(x)]),node('span','',x.date+' · '+x.source));
     a.append(meta,node('h2','',x.title));
     if(typeof x.summary==='string'&&x.summary.trim())a.append(node('p','',x.summary));
     a.append(node('span','read','Read original story ↗'));
     list.append(a);
   }
 }
 buttons.forEach(b=>b.addEventListener('click',()=>{
   filter=b.dataset.filter;
   buttons.forEach(k=>k.setAttribute('aria-pressed',String(k===b)));
   if(filter!=='all')weekly.open=false;
   render();
 }));
 async function load(){
   try{
     const j=await BoltWatchData.load('editorial-news.json',x=>x?.schema===1&&Array.isArray(x.stories));
     if(!j)throw Error('schema');
     stories=clean(j.stories);
     loaded=true;
     const times=[['Updated',j.updated],['Last checked',j.checked]].filter(([,t])=>Number.isFinite(Date.parse(t)));
     status.textContent=[stories.length+' stories',...times.map(([label,t])=>label+' '+new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',dateStyle:'medium',timeStyle:'short'})+' ET')].join(' · ');
     render();
   }catch{
     status.textContent='News feed temporarily unavailable.';
     list.replaceChildren(node('p','news-empty','Use the source links to view the latest news.'));
     return;
   }
   digest();
 }
 load();
})();
