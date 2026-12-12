(()=>{
 const {$,esc:e,load,options,table,render}=BWHub;
 const {replay,contract,totals}=BWGM;
 const money=v=>Number.isFinite(v)?v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}):'—';
 const storage='boltwatch-gm-v1',msg=s=>$('message').textContent=s;
 let base,state,actions=[],saved=[],signature,values=[],selected='',slot='';
 const control=(name,title,items)=>'<label>'+title+'<select id="'+name+'">'+options(items)+'</select></label>';
 const field=(id,label,attrs='')=>'<label>'+label+'<br><input id="'+id+'" maxlength="70" '+attrs+'></label>';
 const button=(id,label)=>'<button type="button" id="'+id+'">'+label+'</button>';
 function draw(){
   state=replay(base,actions);
   const {rows,picks,notes}=state,active=rows.filter(p=>p.active),sum=totals(rows,2027),room=base.ceiling-sum;
   const ordered=rows.slice().sort((a,b)=>Number(b.active)-Number(a.active)||a.name.localeCompare(b.name));
   const choices=ordered.map(x=>[x.name,(x.active?'NHL · ':'Other · ')+x.name]);
   const needs=[['F',12],['D',6],['G',2]].map(([pos,n])=>{
     const count=active.filter(x=>pos==='F'?!['G','D'].includes(x.pos):x.pos===pos).length;
     return pos+' '+count+' / '+n+(count<n?' · need '+(n-count):'');
   });
   render('<div class="tools">'+field('name','Scenario name','placeholder="New scenario"')+button('save','Save locally')+
     control('slot','Saved scenarios',[['','Select a scenario'],...saved.map((s,i)=>[i,s.name])])+button('restore','Load')+button('undo','Undo')+button('reset','Start over')+'</div><p>Saving again under the same name replaces that local scenario.</p>'+
     '<p class="lead">'+money(Math.abs(room))+(room<0?' over ceiling':' below ceiling')+'</p><p>'+active.length+' active · '+money(sum)+' active AAV · '+money(sum-totals(base.rows,2027))+' change. Ceiling '+money(base.ceiling)+'.</p>'+
     '<p class="accent">Illustrative lineup targets · '+needs.join(' &nbsp; ')+'</p>'+
     '<details><summary>What this calculation includes</summary><p>Full annual values of active rows only. Demotion removes the entire amount. These figures are independent of official projected space. No LTIR, waivers, cap accrual, buried charges, retention, bonuses, buyouts, movement-clause enforcement, roster limits, conditional pick resolution, trade legality or other-team validation. Future columns hold current assignments fixed. No future ceiling assumed.</p></details>'+
     '<h2>Roster moves</h2><div class="tools">'+control('player','Selected contract',choices)+button('toggle','Change assignment')+'</div><p id="peer"></p>'+
     '<div class="tools">'+field('hit','Annual dollars','type="number" inputmode="numeric" min="1" step="1"')+field('term','Seasons','type="number" min="1" max="8" value="1"')+button('extend','Extend selected')+'</div>'+
     '<p>Extensions begin after expiry. New and incoming contracts begin in 2026–27. Use the annual dollars and seasons above for all three actions.</p>'+
     '<div class="tools">'+field('incoming','New or incoming player')+control('pos','Position',['C','LW','RW','D','G','F'].map(x=>[x,x]))+button('sign','Sign player')+'</div>'+
     '<details id="trade-panel"><summary>Simulate trade</summary><div class="tools">'+field('partner','Partner')+control('send','Send player',[['','No player'],...choices])+
     control('pick','Send pick',[['','No pick'],...picks.map(p=>[p,p])])+field('receive','Incoming hypothetical pick')+button('trade','Apply trade')+'</div><p>Incoming player is taken from the field above. Leave blank for a pick-only return. Only unconditional held picks are available initially.</p></details>'+
     '<h2>Commitments</h2>'+table(['Season ending','Active AAV','All listed AAV','Active deals'],Array.from({length:Math.max(5,...rows.map(x=>(x.extension?.end||x.expiry)-2026))},(_,i)=>[2027+i,money(totals(rows,2027+i)),money(totals(rows,2027+i,false)),active.filter(x=>contract(x,2027+i)>0).length]))+
     '<h3>Draft assets</h3><p>'+e(base.pickDate?'Checked '+base.pickDate:'Draft data unavailable')+' · '+picks.map(e).join(' · ')+'</p><a href="draft-capital.html">Conditions and full ledger</a>'+
     '<h2>Scenario ledger</h2>'+(notes.length?'<ol>'+notes.map(x=>'<li>'+e(x)+'</li>').join('')+'</ol>':'<p>No simulated moves yet.</p>')+
     table(['Player','Group','Pos','AAV','Through','Extension','Clause'],ordered.map(x=>[x.name,x.active?'NHL':'Other',x.pos,money(x.hit),x.expiry,x.extension?money(x.extension.hit)+' to '+x.extension.end:null,x.clause||'Unknown']))+
     '<p><a href="cap.html">Published cap and contract values</a> · <a href="history.html?view=depth">Organizational depth</a></p>');
   $('name').value=slot;
   if(rows.some(x=>x.name===selected))$('player').value=selected;
   function peer(){
     selected=$('player').value;
     const p=rows.find(x=>x.name===selected),v=values.find(x=>x.name===selected&&!p?.custom);
     $('toggle').textContent=p?.active?'Demote':'Promote';
     $('peer').textContent=p?money(p.hit)+' through '+p.expiry+' · '+(p.clause||'Clause unknown')+' · '+(v?.estimate?'Original teammate benchmark '+money(v.estimate)+' · difference '+money(v.surplus)+' · '+v.peers.map(x=>x.name).join(', '):v?.reason||'No verified comparisons'):'No contract selected.';
   }
   $('player').onchange=peer;peer();
   for(const kind of ['toggle','extend','trade','sign'])$(kind).onclick=()=>{
     const action={kind,player:kind==='trade'?$('send').value:selected,hit:+$('hit').value,term:+$('term').value,
       incoming:$('incoming').value.trim(),pos:$('pos').value,partner:$('partner').value.trim(),pick:$('pick').value,receive:$('receive').value.trim()};
     try{
       const next=[...actions,action];replay(base,next);actions=next;slot=$('name').value;
       if(['sign','trade'].includes(kind)&&action.incoming)selected=action.incoming;
       draw();msg(state.notes.at(-1)+' · hypothetical');
     }catch(err){msg(err.message)}
   };
   $('undo').disabled=!actions.length;
   $('undo').onclick=()=>{actions=actions.slice(0,-1);draw();msg('Last move undone.')};
   $('reset').onclick=()=>{slot='';actions=[];draw();msg('Back to the dated roster. Saved scenarios retained.')};
   $('save').onclick=()=>{
     const name=$('name').value.trim();
     if(!name)return msg('Name this scenario first.');
     const next=[{name,signature,actions},...saved.filter(s=>s.name!==name)];
     try{localStorage.setItem(storage,JSON.stringify(next));saved=next;slot=name;draw();msg('Saved on this device. Saving under the same name replaces that scenario.')}
     catch{msg('Local storage unavailable or full. Changes remain in this tab.')}
   };
   $('restore').onclick=()=>{
     const s=saved[$('slot').value];if(!s)return msg('Select a saved scenario.');
     if(s.signature!==signature)return msg('Contract or pick inputs changed. Saved moves were not applied to a different roster.');
     try{replay(base,s.actions);slot=s.name;actions=s.actions;draw();msg('Loaded '+slot)}
     catch{msg('Saved moves cannot be verified.')}
   };
 }
 async function start(){
   const [cap,draft,nhl,stats]=await Promise.all([BWContracts(),load('draft-capital',d=>Array.isArray(d.picks)),BoltWatchFeed.load().catch(()=>null),load('card-percentiles',d=>d.overalls)]);
   base={...cap,pickDate:draft?.checked,picks:(draft?.picks||[]).filter(x=>x.status==='held'&&x.destination==='TBL'&&!x.condition).map(x=>x.year+' R'+x.round+' '+x.origin)};
   signature=JSON.stringify([cap.ceiling,cap.rows.map(x=>[x.name,x.hit,x.expiry,x.active]),base.picks]);
   if(nhl?.players?.data&&stats)values=BWContractBench(cap.rows,nhl,stats);
   $('source').textContent=cap.date;
   try{const data=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(data))saved=data.filter(x=>typeof x?.name==='string'&&Array.isArray(x.actions))}
   catch{msg('Local scenarios unavailable. You can still simulate in this tab.')}
   draw();
 }
 start().catch(()=>render('Verified contract inputs unavailable. No scenario was modified.'));
})();
