/* Public same-repository snapshot, independent of GitHub Pages rebuilds. */
window.BoltWatchFeed = (() => {
  async function load(force=false) {
    const j=await BoltWatchData.load('nhl.json',j=>j?.schema===1&&j.season===20262027&&['players','standings','schedule'].some(k=>j[k]?.data&&Number.isFinite(Date.parse(j[k].updated))),{force:force===true});
    if(j)return j;
    throw new Error('Published NHL snapshot unavailable');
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
  async function load(force=false){
    const j=await BoltWatchData.load('affiliates.json',j=>j?.schema===1&&j.season===20262027&&['SYR','ORL'].some(code=>['players','standings','schedule'].some(k=>j.teams?.[code]?.[k]?.data&&Number.isFinite(Date.parse(j.teams[code][k].updated)))),{force:force===true});
    if(j)return j;
    throw new Error('Published affiliate data unavailable');
  }
  return {load};
})();

/* Collector heartbeat is distinct from the last change to a data snapshot. */
(function(){
  const keys=['players','standings','schedule'];
  const valid=t=>Number.isFinite(Date.parse(t));
  function paint(id,label,feeds,cadence){
    const footer=document.querySelector('.bw-feed-status,.bw-update-footer');
    if(!footer)return;
    let el=document.getElementById(id);
    if(!el){el=document.createElement('span');el.id=id;el.className='pill';footer.appendChild(el)}
    const missing=keys.filter(k=>!valid(feeds?.[k]?.checked));
    const failed=keys.filter(k=>feeds?.[k]?.check_status==='error');
    const times=keys.map(k=>Date.parse(feeds?.[k]?.checked)).filter(Number.isFinite);
    const old=times.length&&Date.now()-Math.min(...times)>cadence*3*60000;
    const stale=keys.filter(k=>valid(feeds?.[k]?.checked)&&Date.now()-Date.parse(feeds[k].checked)>cadence*3*60000);
    const last=times.length?BoltWatchFeed.stamp(new Date(Math.min(...times)).toISOString()):'not yet recorded';
    el.textContent=label+' last checked: '+last+(failed.length?' · issue: '+failed.join(', '):missing.length?' · incomplete heartbeat':old?' · overdue: '+stale.join(', '):'');
    el.title=keys.map(k=>k+': checked '+(valid(feeds?.[k]?.checked)?BoltWatchFeed.stamp(feeds[k].checked):'not recorded')+'; changed '+(valid(feeds?.[k]?.updated)?BoltWatchFeed.stamp(feeds[k].updated):'not recorded')).join(' | ');
  }
  async function refresh(){
    const results=await Promise.allSettled([BoltWatchFeed.load(),BoltWatchAffiliates.load()]);
    paint('bw-health-nhl','NHL',results[0].status==='fulfilled'?results[0].value:null,10);
    for(const [code,label] of [['SYR','AHL'],['ORL','ECHL']])paint('bw-health-'+code,label,results[1].status==='fulfilled'?results[1].value.teams?.[code]:null,20);
  }
  function start(){
    if(document.querySelector('.bw-update-footer')){refresh();BoltWatchFeed.watch(refresh);return}
    const details=document.createElement('details'),title=document.createElement('summary');
    details.className='bw-feed-status';title.textContent='League feed status · editorial dates shown separately';
    details.append(title);(document.querySelector('main')||document.body).append(details);
    details.ontoggle=()=>{if(details.open)refresh()};
    BoltWatchFeed.watch(()=>{if(details.open)refresh()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
