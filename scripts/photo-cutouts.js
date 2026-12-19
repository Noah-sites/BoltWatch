/* Load validated portraits and recover from cached failures without using old-team photos. */
(() => {
  const raw = 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/';
  const published = 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/b06a62237e4703cb7c97e64139a439925cbd226b/';
  const rev = 'cleanup3';
  let manifest = null;
  const pending = new WeakMap();
  const valid = /^assets\/player-(?:cutouts|headshots)\/[a-f0-9]{20}\.(?:png|webp)$|^assets\/player-headshots\/nhl-20262027-\d+\.png$/;
  function upgrade(img) {
    if (!manifest || !img.matches('.mini-portrait img,.portrait img')) return;
    if (img.closest('.action')) { img.hidden = true; return; }
    const original = img.getAttribute('src') || '';
    const nhlId = original.match(/\/nhl-20262027-(\d+)\.png(?:\?|$)/)?.[1];
    const official = nhlId ? 'https://assets.nhle.com/mugs/nhl/20262027/TBL/'+nhlId+'.png' : null;
    const entry = official ? manifest[official] : manifest[original] || manifest[img.dataset.fallback];
    if (!entry || !valid.test(entry) || pending.get(img) === entry) return;
    pending.set(img, entry);
    const urls = [entry+'?v='+rev, raw+entry+'?v='+rev, ...(nhlId?[published+entry]:[])];
    function attempt(i) {
      if (i >= urls.length || !img.isConnected) return;
      const url = urls[i];
      if (img.src === new URL(url,document.baseURI).href && img.complete && img.naturalWidth && !img.hidden) return;
      const test = new Image();
      test.onload = () => {
        if (!img.isConnected || pending.get(img) !== entry) return;
        img.removeAttribute('onerror');
        img.onload = () => { img.hidden = false; img.style.removeProperty('display'); };
        img.onerror = () => { img.hidden = true; attempt(i+1); };
        img.src = test.src;
        if (img.complete && img.naturalWidth) img.onload();
      };
      test.onerror = () => attempt(i+1);
      test.src = url;
    }
    attempt(0);
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.matches('img')) upgrade(node);
    node.querySelectorAll('img').forEach(upgrade);
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') upgrade(record.target);
      else record.addedNodes.forEach(scan);
    }
  });
  // Home and Roster share a document. Home uses its own reviewed lead image.
  // Start observing when a portrait-consuming view is first opened.
  function start(){
    if(document.documentElement.dataset.bwView==='home')return;
    window.removeEventListener('hashchange',start);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
    loadManifests();
  }
  async function loadManifests(){
    const manifestRev = Date.now().toString(36);
    // Display bundled portraits before asking for newer entries. Load both
    // manifests together and keep the headshot override order deterministic.
    for (const base of ['',raw]) {
      const maps = await Promise.all(['player-cutouts','player-headshots'].map(async folder=>{
        try {
          const r = await fetch(base+'assets/'+folder+'/manifest.json?v='+manifestRev,{cache:'no-cache'});
          if (!r.ok) return {};
          const data = await r.json();
          if (data && typeof data==='object' && !Array.isArray(data))
            return Object.fromEntries(Object.entries(data).filter(([k,v])=>typeof v==='string' && valid.test(v)));
        } catch {}
        return {};
      }));
      manifest = Object.assign(manifest || {},...maps);
      scan(document.body);
    }
  }
  window.addEventListener('hashchange',start);
  start();
})();