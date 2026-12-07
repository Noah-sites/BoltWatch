/* Replace original portraits only when a verified generated cutout loads. */
(() => {
  const raw = 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/';
  let manifest = null;
  const pending = new WeakMap();
  function upgrade(img) {
    if (!manifest || !img.matches('.mini-portrait img,.portrait img')) return;
    if (img.closest('.action')) { img.hidden = true; return; }
    const entry = manifest[img.getAttribute('src')] || manifest[img.dataset.fallback];
    if (!entry || pending.get(img) === entry) return;
    pending.set(img,entry);
    const test = new Image();
    test.onload = () => {
      if (!img.isConnected) return;
      img.removeAttribute('onerror');
      img.removeAttribute('hidden');
      img.style.removeProperty('display');
      img.src = test.src;
    };
    test.onerror = () => { /* Keep the original photo. */ };
    test.src = raw + entry;
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if(node.matches('img')) upgrade(node);
    node.querySelectorAll('img').forEach(upgrade);
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if(record.type === 'attributes') upgrade(record.target);
      else record.addedNodes.forEach(scan);
    }
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  (async()=>{
    const combined = {};
    for(const url of ['assets/player-cutouts/manifest.json',raw+'assets/player-cutouts/manifest.json','assets/player-headshots/manifest.json',raw+'assets/player-headshots/manifest.json']){
      try {
        const r=await fetch(url,{cache:'no-cache'});
        if(!r.ok) continue;
        const data=await r.json();
        if(!data || typeof data!=='object' || Array.isArray(data)) continue;
        Object.assign(combined,Object.fromEntries(Object.entries(data).filter(([k,v])=>typeof v==='string' && /^assets\/player-(?:cutouts|headshots)\/[a-f0-9]{20}\.png$/.test(v))));
      }catch{}
    }
    manifest=combined;
    scan(document.body);
  })();
})();
