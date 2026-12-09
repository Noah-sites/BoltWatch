/* Future draft pick inventory and lazy draft archive. */
(function(){
 const root=document.getElementById('draft-capital'),out=document.getElementById('draft-content');if(!root||!out)return;
 const capital=function capital(rows){const weights=[0,100,40,20,10,5,3,2];return years(rows).map(year=>{const items=rows.filter(x=>x.year===year),held=items.filter(x=>x.status==="held"),possible=items.filter(x=>x.status==="conditional"||x.status==="unconfirmed");return {year,held:held.length,possible:possible.length,score:held.reduce((s,x)=>s+weights[x.round],0),upper:held.concat(possible).reduce((s,x)=>s+weights[x.round],0)}})};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const status={held:'Held',outgoing:'Traded / committed',conditional:'Conditional',unconfirmed:'Unconfirmed'};
 const valid=j=>j?.schema===1&&Array.isArray(j.picks)&&j.picks.every(p=>Number.isInteger(p.year)&&p.round>=1&&p.round<=7&&status[p.status]&&typeof p.origin==='string'&&typeof p.destination==='string')&&Array.isArray(j.sources);
 const table=(head,rows)=>'<div class="draft-scroll"><table class="draft-table"><thead><tr>'+head.map(v=>'<th scope="col">'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';

 const rounds=['1st','2nd','3rd','4th','5th','6th','7th'];
 const years=rows=>[...new Set(rows.map(p=>p.year))].sort((a,b)=>a-b);
 const logo=team=>/^[A-Z]{3}$/.test(team)?'<img class="draft-logo" src="https://assets.nhle.com/logos/nhl/svg/'+esc(team)+'_dark.svg" alt="" width="25" height="25" loading="lazy" onerror="this.hidden=true">':'';
 const sourceLinks=j=>j.sources.filter(s=>Array.isArray(s)&&/^https:\/\//.test(s[1])).map(s=>'<a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>').join(' · ');
 function board(rows){
  const groups=new Map();rows.forEach((p,i)=>{const k=p.year+':'+p.round;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)});
  const chip=i=>{const p=rows[i],traded=p.status==='outgoing',team=traded?p.destination:p.origin,label=traded?p.origin+' → '+p.destination:p.origin;
   return '<button type="button" class="draft-pick '+esc(p.status)+'" data-draft-pick="'+i+'" aria-pressed="false" aria-label="'+esc(p.year+' '+rounds[p.round-1]+' round '+label+' · '+status[p.status])+'" aria-controls="draft-pick-detail">'+logo(team)+'<span>'+esc(label)+'</span></button>'};
  return '<div class="draft-board-scroll" tabindex="0" role="region" aria-label="Future draft picks by year and round"><table class="draft-board"><thead><tr><th scope="col">Year</th>'+rounds.map(r=>'<th scope="col">'+r+'</th>').join('')+'</tr></thead><tbody>'+years(rows).map(y=>'<tr><th scope="row">'+y+'</th>'+rounds.map((_,i)=>'<td><div class="draft-stack">'+((groups.get(y+':'+(i+1))||[]).map(chip).join('')||'<span class="draft-empty">—</span>')+'</div></td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="draft-legend">'+Object.entries(status).map(([k,v])=>'<span class="'+k+'"><i aria-hidden="true"></i>'+esc(v)+'</span>').join('')+'</div><div id="draft-pick-detail" class="draft-pick-detail" aria-live="polite">Select a pick to view ownership and trade conditions.</div>';
 }
 function bindBoard(j){
  const detail=out.querySelector('#draft-pick-detail');
  out.querySelector('.draft-board').addEventListener('click',e=>{
   const btn=e.target.closest('button[data-draft-pick]');if(!btn)return;const p=j.picks[Number(btn.dataset.draftPick)];if(!p)return;
   out.querySelectorAll('[data-draft-pick][aria-pressed="true"]').forEach(x=>x.setAttribute('aria-pressed','false'));btn.setAttribute('aria-pressed','true');
   detail.innerHTML='<strong>'+esc(p.year+' · '+rounds[p.round-1]+' round')+'</strong><span class="draft-detail-status">'+esc(status[p.status])+'</span><p>Original owner: '+esc(p.origin)+' · Listed destination: '+esc(p.destination)+'</p><p>'+esc(p.condition||'No additional conditions recorded.')+'</p><p>Sources: '+sourceLinks(j)+'</p>';
  });
 }
 let busy=false,loaded=false;
 async function history(target){
  const fallback=await BoltWatchData.load('draft-history.json',j=>j?.schema===1&&Array.isArray(j.picks)&&j.picks.every(p=>Array.isArray(p)&&p.length===4),{localFirst:true});
  let rows=fallback?.picks||[],full=false;
  function paint(){
   if(!rows.length){target.textContent='Draft records unavailable.';return}
   const years=[...new Set(rows.map(p=>p[0]))].sort((a,b)=>b-a);
   target.innerHTML='<label>Draft year <select id="draft-year">'+years.map(y=>'<option>'+y+'</option>').join('')+'</select></label><div id="draft-year-table"></div><p>'+ (full?'NHL Records API · regular entry draft selections':'Verified 2026 class only; older records are not yet cached.')+' · <a href="https://records.nhl.com/draft/draft-picks?team=TBL&amp;year=all">Official full draft archive</a></p>';
   const s=target.querySelector('select'),t=target.querySelector('#draft-year-table'),draw=()=>{t.innerHTML=table(['Round','Overall','Player'],rows.filter(p=>p[0]===Number(s.value)).sort((a,b)=>a[2]-b[2]).map(p=>p.slice(1)))};s.onchange=draw;draw();
  }
  paint();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const r=await fetch('https://records.nhl.com/site/api/draft/byTeam/14',{signal:controller.signal});if(!r.ok)throw Error('Unavailable');const doc=await r.json();
   const raw=Array.isArray(doc)?doc:doc.data;if(!Array.isArray(raw))throw Error('Invalid history');
   const validRows=raw.filter(p=>p.draftedByTeamId===14&&p.supplementalDraft!==true&&p.supplementalDraft!=='Y'&&p.removedOutright!==true&&p.removedOutright!=='Y').map(p=>[p.draftYear,p.roundNumber,p.overallPickNumber,p.playerName||[p.firstName,p.lastName].filter(Boolean).join(' ')]);
   if(validRows.length<200||!validRows.every(p=>Number.isInteger(p[0])&&p[0]>=1992&&Number.isInteger(p[1])&&p[1]>0&&Number.isInteger(p[2])&&p[2]>0&&typeof p[3]==='string'&&p[3].trim())||!validRows.some(p=>p[0]===1992))throw Error('Incomplete history');
   const merged=new Map(rows.map(p=>[p[0]+':'+p[2],p]));validRows.forEach(p=>merged.set(p[0]+':'+p[2],p));rows=[...merged.values()];full=true;paint();
  }catch{}finally{clearTimeout(timer)}
 }
 async function load(){
  if(!root.open||busy||loaded)return;busy=true;out.textContent='Loading draft capital…';
  try{
   const j=await BoltWatchData.load('draft-capital.json',valid,{localFirst:true});if(!j)throw Error('Draft snapshot unavailable');
   const totals=capital(j.picks);
   out.innerHTML='<h2 class="draft-board-heading">Future Draft Picks</h2><p>Ownership reviewed '+esc(j.checked)+' · Draft positions are not yet assigned.</p>'+board(j.picks)+'<div class="draft-cards">'+totals.map(t=>'<div><strong>'+t.year+'</strong><b>'+t.held+'</b><span>Confirmed picks</span><span>'+t.possible+' contingent / unconfirmed</span><span class="draft-index">Capital index <strong>'+t.score+(t.upper!==t.score?'–'+t.upper:'')+'</strong></span></div>').join('')+'</div><p>Illustrative round-based capital index: rounds 1–7 = 100, 40, 20, 10, 5, 3, 2. Not a market value or player projection. Upper bound includes all uncertain rights; it is not an expected value.</p><p>Sources: '+sourceLinks(j)+'</p><details id="draft-history"><summary>Historical draft results</summary><div>Open to load official draft records.</div></details>';
   bindBoard(j);
   const hist=out.querySelector('#draft-history');let requested=false;hist.addEventListener('toggle',()=>{if(hist.open&&!requested){requested=true;history(hist.querySelector('div'))}});
   loaded=true;
  }catch{out.textContent='Draft capital unavailable. Close and reopen to retry.'}finally{busy=false}
 }
 root.addEventListener('toggle',load);if(root.open)load();
})();
