/* Public same-repository snapshot, independent of GitHub Pages rebuilds. */
window.BoltWatchFeed = (() => {
  const remote = 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/nhl.json';
  let pending = null;
  async function load() {
    if (pending) return pending;
    pending = (async () => {
      for (const url of [remote, 'data/nhl.json']) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 10000);
          let response;
          try { response = await fetch(url, {cache:'no-store',signal:controller.signal}); }
          finally { clearTimeout(timeout); }
          if (!response.ok) continue;
          const j = await response.json();
          if (j.schema === 1 && j.season === 20262027 &&
            ['players','standings','schedule'].some(k => j[k]?.data && Number.isFinite(Date.parse(j[k].updated)))) return j;
        } catch {}
      }
      throw new Error('Published NHL snapshot unavailable');
    })();
    try { return await pending; } finally { pending = null; }
  }
  const stamp = t => new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET';
  function watch(fn) {
    setInterval(() => { if (!document.hidden) fn(); }, 5*60*1000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn()});
  }
  return {load,stamp,watch};
})();

/* Independent affiliate snapshot; either league may update without the other. */
window.BoltWatchAffiliates = (() => {
  const remote='https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/affiliates.json';
  let pending=null;
  async function load(){
    if(pending)return pending;
    pending=(async()=>{
      for(const url of [remote,'data/affiliates.json']){
        const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),10000);
        try{
          const r=await fetch(url,{cache:'no-store',signal:ctl.signal});
          if(!r.ok)continue;
          const j=await r.json();
          if(j.schema===1&&j.season===20262027&&['SYR','ORL'].some(code=>['players','standings','schedule'].some(k=>j.teams?.[code]?.[k]?.data&&Number.isFinite(Date.parse(j.teams[code][k].updated)))))return j;
        }catch{}finally{clearTimeout(timeout)}
      }
      throw Error('Published affiliate data unavailable');
    })();
    try{return await pending}finally{pending=null}
  }
  return {load};
})();
