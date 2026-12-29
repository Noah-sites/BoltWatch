function bwCardTabSpecs(p,l){return [['overview','Overview'],...(bwCardMicroEligible(p,l)?[['micro','Microstats']]:[]),...(l?.league==='NHL'?[['trends','Trends']]:[]),['stats','Stats'],['career','Career Stats']]}
function bwCardTabs(d,p,l){
 const card=d.querySelector('.bwpc'),body=card.querySelector('.bwpc-body'),history=body.querySelector('#bwpc-history'),micro=card.querySelector('#bwpc-micro'),chart=d.querySelector('#player-performance'),foot=card.querySelector('.bwpc-foot');
 const specs=bwCardTabSpecs(p,l),nav=document.createElement('div');nav.className='bwpc-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Player profile sections');
 const panels={};for(const [key,label] of specs){
  const b=document.createElement('button');b.type='button';b.id='bwpc-tab-'+key;b.dataset.cardTab=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','bwpc-panel-'+key);b.textContent=label;nav.append(b);
  const panel=document.createElement('section');panel.className='bwpc-panel';panel.id='bwpc-panel-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);panel.hidden=true;panels[key]=panel;
 }
 card.insertBefore(nav,body);for(const [key] of specs)card.insertBefore(panels[key],foot);
 panels.overview.append(body);
 if(l?.league==='NHL'&&Number.isInteger(l.gp)){
   const stats=p.pos==='G'?['Wins '+fmt(l.w)+'  /  SV% '+(Number.isFinite(l.sv)?(l.sv*100).toFixed(1)+'%':'—')]:[fmt(l.g)+' goals  /  '+fmt(l.a)+' assists  /  '+fmt(pts(l))+' points'];
   BWShare(panels.overview,'Player snapshot',p.name,[p.pos+'  /  '+l.team+'  /  '+l.gp+' GP',...stats],'NHL regular season 2026–27 · snapshot at export '+new Date().toISOString().slice(0,10));
 }
 if(l?.league==='NHL')window.BWGrades?.mount(panels.overview,p,Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0));
 const fallback=document.createElement('p');fallback.className='bwpc-overview-fallback';fallback.textContent=l?.league==='NHL'?'The available sample is too small for a percentile comparison.':'See Stats for season totals and available advanced metrics.';panels.overview.append(fallback);
 if(l?.league==='NHL'){
   const links=document.createElement('div');
   links.className='bwpc-links';
   const addLink=(label,href)=>{
     const a=document.createElement('a');
     a.textContent=label;a.href=href;links.append(a);
   };
   if(rosterInjury(p.name))addLink('Injury report','injuries.html');
   addLink('Compare players','compare.html');
   addLink('Contracts','cap.html');
   panels.overview.append(links);
 }
 if(panels.micro&&micro){
  panels.micro.append(micro);
  const paint=()=>{if(panels.micro.isConnected)panels.micro.innerHTML=bwCardMicroMarkup(p,l,bwCardMicroCombined(p,l,bwCardLeagueData?.doc,bwCardEdgeCache?.doc))};
  bwCardLeagueLoad().then(paint).catch(()=>{});bwCardEdgeLoad().then(paint).catch(()=>{});
 }
 let openTrend=null;
 if(panels.trends){
  const controls=document.createElement('label');controls.className='bwt-picker';controls.textContent='Chart ';
  const select=document.createElement('select');select.id='bw-trend-select';controls.append(select);panels.trends.append(controls);
  const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0),items=[];
  const add=(key,label,node,mount)=>{node.hidden=true;panels.trends.append(node);items.push({key,node,mount,loaded:false});const option=document.createElement('option');option.value=key;option.textContent=label;select.append(option)};
  const section=id=>{const el=document.createElement('section');el.id=id;el.className='bwt-panel';return el};
  if(chart)add('game','Game performance',chart,()=>window.BoltWatchPerformance?.mount(chart,p,id));
  const rolling=section('bw-rolling'),stock=section('bw-stock'),ratings=section('bw-rating-history');
  add('rolling','Rolling averages',rolling,()=>window.BoltWatchTrends?.rolling(rolling,p,id));
  add('stock','Stock Watch',stock,()=>window.BoltWatchTrends?.stock(stock,p,id));
  add('ratings','Overall history',ratings,()=>window.BoltWatchTrends?.ratingHistory(ratings,p,id));
  if(history)add('history','Season summary',history,()=>bwCardHistory(history,p));
  openTrend=()=>{for(const item of items){const active=item.key===select.value;item.node.hidden=!active;if(active&&!item.loaded){item.loaded=true;item.mount()}}};
  select.onchange=openTrend;
 }else{chart?.remove();history?.remove()}
 for(const node of [...d.children])if(node!==card)panels.stats.append(node);
 let trendsLoaded=false,careerLoaded=false;
 const activate=key=>{
  if(!panels[key])return;
  for(const [k] of specs){panels[k].hidden=k!==key;const b=nav.querySelector('[data-card-tab="'+k+'"]');b.setAttribute('aria-selected',String(k===key));b.tabIndex=k===key?0:-1}
  if(key==='trends'&&!trendsLoaded){trendsLoaded=true;openTrend?.()}
  if(key==='career'&&!careerLoaded){careerLoaded=true;bwCareerMount(panels.career,p)}
  d.scrollTop=0;
 };
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-card-tab]');if(b)activate(b.dataset.cardTab)});
 nav.addEventListener('keydown',e=>{const b=e.target.closest('[data-card-tab]');if(!b)return;const i=specs.findIndex(([k])=>k===b.dataset.cardTab);let next;if(e.key==='ArrowRight')next=(i+1)%specs.length;else if(e.key==='ArrowLeft')next=(i+specs.length-1)%specs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=specs.length-1;else return;e.preventDefault();activate(specs[next][0]);nav.querySelector('[data-card-tab="'+specs[next][0]+'"]').focus()});
 activate(l?.league==='NHL'?'overview':'stats');
}

function show(n){let p=data.find(p=>p.name===n);if(!p)return;let d=$('detail');d.classList.add('bwpc-dialog');d.setAttribute('aria-labelledby','profile-player');const chosen=bwCardLine(p);d.innerHTML=`${bwCardMarkup(p,chosen)}<p class="sub">${esc(p.draft|| (p.development?'Development watch':p.affiliate?'Affiliate coverage':'Organization player'))}</p><section id="player-performance" class="perf-panel" aria-label="Game-by-game performance"></section>${p.note?`<p class="notice">${esc(p.note)}</p>`:''}${p.lines.map(l=>`<div class="linecard"><b>${esc(l.team)} · ${esc(l.league)}</b><div class="detailgrid">${(p.pos==='G'?[['GP',l.gp],['W',l.w],['GAA',l.gaa],['SV%',l.sv==null?null:(l.sv*100).toFixed(1)+'%']]:[['GP',l.gp],['G',l.g],['A',l.a],['PTS',pts(l)],['P/GP',rate(l)],['+/-',pmFormat(l.pm)]]).map(([k,v])=>`<div><small>${k}</small><b>${fmt(v)}</b></div>`).join('')}</div><small class="notice">${l.sourceUrl?`<a href="${esc(l.sourceUrl)}" target="_blank" rel="noopener">${esc(SOURCES[l.source]||l.source)}</a>`:esc(SOURCES[l.source]||l.source)}</small>${advancedCols(p.pos==='G').some(([k])=>advValue(p,l,k)!=null)?`<div class="linecard"><b class="advanced-stat-title">Advanced stats</b><div class="detailgrid">${advancedCols(p.pos==='G').map(([k,label])=>`<div><small title="${esc(SORT_LABELS[k])}">${label}</small><b title="${esc(advancedTitle(p,l,k))}">${advFormat(k,advValue(p,l,k))}</b></div>`).join('')}</div><small class="notice">${advSource(p,l)?`<a href="${esc(advSource(p,l)[1])}" rel="noopener" target="_blank">${esc(advSource(p,l)[0])}</a> · ${esc(advSource(p,l)[2])}; separate sample.` :''}</small>${advancedCols(p.pos==='G').filter(([k])=>(advRecord(p,l)?.[k]==null||LOG_SUPPLEMENT[[p.name,l.league,l.team].join('|')]?.[k])&&supplemental(p,l,k)).map(([k,label])=>`<small class="notice possession-source">${esc(label)}: <a href="${esc(SUPPLEMENT_SOURCES[supplemental(p,l,k).source][1])}" target="_blank" rel="noopener">${esc(supplementalNote(p,l,k))}</a></small>`).join('')}${possessionRecord(p,l)?`<small class="notice possession-source"><a href="${POSSESSION_SOURCE.url}" target="_blank" rel="noopener">${POSSESSION_SOURCE.name}</a> · ${POSSESSION_SOURCE.date} · 5-on-5 · SAT/USAT sample: ${possessionRecord(p,l).gp} GP.</small>`:''}</div>`:''}</div>`).join('')}<div class="topline"><a class="btn" href="https://www.eliteprospects.com/search/player?q=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Search player profile</a>${p.id?`<a class="btn" href="https://www.nhl.com/player/${p.id}" target="_blank" rel="noopener">NHL profile</a>`:''}</div>`;if(!d.open)d.showModal();$('close').onclick=()=>d.close();const star=d.querySelector('.bwpc-star');star.onclick=()=>{toggle(p.name);const saved=stars.has(p.name);star.textContent=saved?'★':'☆';star.classList.toggle('on',saved);star.setAttribute('aria-pressed',String(saved));star.setAttribute('aria-label',(saved?'Remove from':'Add to')+' watchlist')};bwCardTabs(d,p,chosen);bwCardHydrateOverall(d,p,chosen);bwCardHydrateHockey($('bwpc-profile'),p,chosen)}
