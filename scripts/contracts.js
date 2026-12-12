/* Read the same reviewed contract rows as the salary cap screen. */
window.BWContracts=async()=>{
 const r=await fetch('cap.html',{cache:'no-cache'});
 if(!r.ok)throw Error('Cannot load contracts');
 const doc=new DOMParser().parseFromString(await r.text(),'text/html');
 const rows=[...doc.querySelectorAll('#cap-rows tr')].map(({dataset:d})=>({
   name:d.name,pos:d.pos,hit:Number(d.hit),expiry:Number(d.expiry),age:d.age?Number(d.age):null,
   active:d.group==='NHL',fa:d.fa,clause:d.clause||null
 }));
 const limit=doc.querySelector('.cap-card strong')?.textContent.match(/^\$([\d.]+)M$/);
 const ceiling=Number(limit?.[1])*1e6;
 if(!Number.isSafeInteger(ceiling)||ceiling<=0||rows.length<20||new Set(rows.map(x=>x.name)).size!==rows.length||
    rows.some(x=>!x.name||!x.pos||!Number.isInteger(x.hit)||x.hit<=0||!Number.isInteger(x.expiry)||x.expiry<2027))throw Error('Incomplete contracts');
 return {rows,ceiling,date:doc.querySelector('.cap-intro p')?.textContent};
};
