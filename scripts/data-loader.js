/* Central public snapshot loader. Validators remain owned by each consumer.
   Cache successful responses only; failed refreshes never overwrite good data. */
window.BoltWatchData=(()=>{
  const root='https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/';
  const cache=new Map(),pending=new Map();
  const durations={'nhl.json':15000,'affiliates.json':15000,'game-logs.json':300000,'card-percentiles.json':1800000,'card-deployment.json':1800000,'card-edge.json':1800000,'player-careers.json':1800000,'ovr-history.json':1800000,'shot-maps.json':300000,'predictions.json':300000,'roster-snapshot.json':300000,'editorial-news.json':300000};
  function merge(file,prior,doc){
    if(!prior)return doc;
    const stamp=x=>Date.parse(x?.attempted||x?.checked||x?.fetched||x?.updated);
    const newer=(a,b)=>Number.isFinite(stamp(a))&&(!Number.isFinite(stamp(b))||stamp(a)>stamp(b));
    if(prior.season!==doc.season)return doc;
    if(!['nhl.json','affiliates.json'].includes(file))return newer(prior,doc)?null:doc;
    const keep=(old,next)=>{
      const copy={...next};
      for(const k of ['players','standings','schedule']){
        if(old?.[k]&&(!next?.[k]?.data||newer(old[k],next[k])||
           Date.parse(old[k].updated)>Date.parse(next[k].updated)))copy[k]=old[k];
      }
      return copy;
    };
    if(file==='nhl.json')return keep(prior,doc);
    const teams={...doc.teams};
    for(const code of Object.keys(prior.teams||{}))teams[code]=keep(prior.teams[code],teams[code]||prior.teams[code]);
    return {...doc,teams};
  }
  async function load(file,validate,{ttl=durations[file]??300000,localFirst=false,timeout=10000,force=false}={}){
    if(!/^[a-z0-9-]+\.json$/.test(file))return null;
    const valid=j=>{try{return !!validate(j)}catch{return false}};
    const existing=cache.get(file);
    if(!force&&existing&&Date.now()-existing.at<ttl&&valid(existing.doc))return existing.doc;
    if(pending.has(file)){
      const result=await pending.get(file);
      if(result===null||valid(result))return result;
      // A different consumer may have applied a less strict validator.
      if(pending.has(file))return null;
    }
    const task=(async()=>{
      const urls=[root+file,'data/'+file];if(localFirst)urls.reverse();
      for(const url of urls){
        const c=new AbortController(),timer=setTimeout(()=>c.abort(),timeout);
        try{
          const r=await fetch(url,{cache:'no-cache',signal:c.signal});
          if(!r.ok)continue;
          const raw=await r.json();
          if(!valid(raw))continue;
          const doc=merge(file,existing?.doc,raw);
          if(!doc)continue;
          if(valid(doc)){cache.set(file,{doc,at:Date.now()});return doc}
        }catch{}finally{clearTimeout(timer)}
      }
      return null;
    })();
    pending.set(file,task);
    try{return await task}finally{if(pending.get(file)===task)pending.delete(file)}
  }
  return {load};
})();
