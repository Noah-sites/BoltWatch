(() => {
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
let doc=null,mode='offense',view='dots',zoom='full',selected=null,visible=[],busy=false;
const eventLabel=e=>({SHOT:'Saved',GOAL:'Goal',MISS:'Missed'}[e]||e);
const color=e=>({SHOT:'#2365a9',GOAL:'#087d54',MISS:'#a35b1e'}[e]||'#55697e');
const name=(id,goalie=false)=>(goalie?doc?.goalies:doc?.players)?.[id]||('Player '+id);
function opts(el,rows,first){const old=el.value;el.innerHTML='<option value="">'+esc(first)+'</option>'+rows.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');if([...el.options].some(o=>o.value===old))el.value=old}
function players(){const rows=doc.shots.filter(s=>mode==='offense'?s[1]:!s[1]);const ids=[...new Set(rows.map(s=>mode==='goalie'?s[3]:s[2]).filter(Boolean))];opts($('sm-player'),ids.map(id=>[id,name(id,mode==='goalie')]).sort((a,b)=>a[1].localeCompare(b[1])),mode==='goalie'?'All Lightning goalies':'All Lightning skaters');$('sm-player').disabled=mode==='defense';$('sm-player-label').hidden=mode==='defense';if(mode==='defense')$('sm-player').value=''}
function options(){opts($('sm-game'),Object.entries(doc.games).sort((a,b)=>b[1].date.localeCompare(a[1].date)).map(([id,g])=>[id,g.date+' · '+(g.home?'vs ':'@ ')+g.opponent]),'All recorded games');opts($('sm-strength'),[...new Set(doc.shots.map(s=>s[9]).filter(Boolean))].sort().map(x=>[x,x+' skaters']),'All situations');players()}
function filter(){const p=Number($('sm-player').value),g=Number($('sm-game').value),out=$('sm-outcome').value,st=$('sm-strength').value,per=Number($('sm-period').value);return doc.shots.filter(s=>(mode==='offense'?s[1]:!s[1])&&(mode!=='goalie'||(!s[11]&&s[3]&&s[7]!=='MISS'))&&(!p||(mode==='goalie'?s[3]:s[2])===p)&&(!g||s[0]===g)&&(!st||s[9]===st)&&(!per||s[8]===per)&&(!out||(out==='danger'?finite(s[6])&&s[6]>=.2:out==='onnet'?s[7]!=='MISS':s[7]===out)))}
const X=x=>400+x*3.84,Y=y=>170-y*3.84;
function rink(){let s='<rect x="16" y="6.8" width="768" height="326.4" rx="107.5" fill="#f5f9fc" stroke="#8299ac" stroke-width="2"/><g clip-path="url(#sm-ice)">';for(const x of [-25,25])s+='<line x1="'+X(x)+'" x2="'+X(x)+'" y1="7" y2="333" stroke="#3275bc" stroke-width="9" opacity=".72"/>';s+='<line x1="400" x2="400" y1="7" y2="333" stroke="#c65460" stroke-width="6" opacity=".7"/>';
for(const x of [-89,89]){s+='<line x1="'+X(x)+'" x2="'+X(x)+'" y1="7" y2="333" stroke="#c65460" stroke-width="2"/>';const xx=X(x),sign=x>0?1:-1;s+='<path d="M'+xx+' '+Y(6)+' A23 23 0 0 '+(sign>0?0:1)+' '+xx+' '+Y(-6)+'Z" fill="#b9d9ef" stroke="#b54b59"/><rect x="'+(sign>0?xx:xx-13)+'" y="'+Y(3)+'" width="13" height="23" rx="3" fill="none" stroke="#a74550" stroke-width="2"/>'}
for(const x of [-69,69])for(const y of [-22,22])s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="57.6" fill="none" stroke="#c65460" stroke-width="1.5" opacity=".65"/><circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4" fill="#c65460"/>';
s+='<circle cx="400" cy="170" r="57.6" fill="none" stroke="#3275bc" stroke-width="1.5"/><circle cx="400" cy="170" r="4" fill="#3275bc"/>';
for(const x of [-20,20])for(const y of [-22,22])s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="3.5" fill="#c65460"/>';
return s+'</g>'}
const ice=rink();
function plot(){
 const key=$('sm-key');
 key.replaceChildren();
 const entries=view==='heat'?[['Low',.12],['High',.9]]:[['SHOT',1],['GOAL',1],['MISS',1]];
 for(const [label,opacity] of entries){
   if(view!=='heat'&&!visible.some(r=>r[7]===label))continue;
   const entry=document.createElement('span'),mark=document.createElement('i');
   mark.setAttribute('aria-hidden','true');
   if(view==='heat')mark.className='sm-bin';
   else mark.style.background=color(label);
   mark.style.opacity=opacity;
   entry.append(mark,view==='heat'?label+' density':eventLabel(label));
   key.append(entry);
 }
 const defs='<defs><clipPath id="sm-ice"><rect x="16" y="6.8" width="768" height="326.4" rx="107.5"/></clipPath></defs>';let s='<svg viewBox="0 0 800 340" role="img" aria-label="Shot locations, attacking toward the right goal">'+defs+ice+'<g clip-path="url(#sm-ice)">';
if(view==='heat'){const bins=new Map();for(const r of visible){const x=Math.floor((r[4]+100)/8),y=Math.floor((r[5]+42.5)/8),k=x+','+y;bins.set(k,(bins.get(k)||0)+1)}const max=Math.max(1,...bins.values());for(const [k,count] of bins){const [x,y]=k.split(',').map(Number),xx=-100+x*8,yy=-42.5+(y+1)*8;s+='<rect x="'+X(xx)+'" y="'+Y(yy)+'" width="30.72" height="30.72" rx="5" fill="#125b9c" opacity="'+(.12+.78*count/max)+'"><title>'+count+' attempts in this 8-foot bin</title></rect>'}}else{const order=visible.map((r,i)=>({r,i})).sort((a,b)=>Number(a.r[7]==='GOAL')-Number(b.r[7]==='GOAL'));for(const {r,i} of order){const radius=finite(r[6])?3+8*Math.sqrt(r[6]):3;const active=selected===i;s+='<circle data-shot="'+i+'" tabindex="'+(active?0:-1)+'" cx="'+X(r[4])+'" cy="'+Y(r[5])+'" r="'+(active?radius+2:radius)+'" fill="'+color(r[7])+'" fill-opacity="'+(active?1:r[7]==='GOAL'?.95:.48)+'" stroke="'+(active?'#111827':color(r[7]))+'" stroke-width="'+(active?2:.7)+'"><title>'+esc(name(r[2])+' · '+eventLabel(r[7])+' · '+(finite(r[6])?(100*r[6]).toFixed(1)+'% xG':'xG unavailable'))+'</title></circle>'}}
$('sm-rink').innerHTML=s+'</g></svg>';setZoom(zoom);
}
function setZoom(next){zoom=next;const svg=$('sm-rink').querySelector('svg');if(svg)svg.setAttribute('viewBox',zoom==='zone'?'496 0 304 340':'0 0 800 340');document.querySelectorAll('[data-sm-zoom]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.smZoom===zoom)));$('sm-rink').classList.toggle('sm-zoom',zoom==='zone')}
function choose(i){const r=visible[i];if(!r)return;const previous=selected;selected=i;if(zoom==='zone'&&X(r[4])<496)setZoom('full');const g=doc.games[r[0]],xg=finite(r[6])?(100*r[6]).toFixed(1)+'%':'Unavailable';$('sm-detail').innerHTML='<strong>'+esc(name(r[2]))+' · '+esc(eventLabel(r[7]))+'</strong><br>'+esc(g.date+' · '+(g.home?'vs ':'@ ')+g.opponent+' · Period '+r[8]+' · '+(r[9]||'Strength unknown'))+'<br>Expected goal probability: '+xg+' · '+esc(r[10]||'Shot type unknown')+' · '+(r[11]?'Empty net':r[3]?'Goalie: '+esc(name(r[3],true)):'Goalie unavailable')+'<br><a href="https://www.nhl.com/gamecenter/'+r[0]+'" target="_blank" rel="noopener">NHL GameCenter</a>';highlight(previous,false);highlight(i,true)}
function highlight(i,active){if(i===null||!visible[i])return;const r=visible[i],c=$('sm-rink').querySelector('[data-shot="'+i+'"]');if(c){const radius=finite(r[6])?3+8*Math.sqrt(r[6]):3;c.setAttribute('r',String(radius+(active?2:0)));c.setAttribute('fill-opacity',active?'1':r[7]==='GOAL'?'.95':'.48');c.setAttribute('stroke',active?'#111827':color(r[7]));c.setAttribute('stroke-width',active?'2':'.7');c.setAttribute('tabindex',active?'0':'-1')}const row=$('sm-rows').querySelector('[data-row="'+i+'"]');if(row)row.classList.toggle('selected',active)}
function render(){if(!doc)return;visible=filter();selected=null;let goals=0,onnet=0,xg=0,known=0;for(const r of visible){goals+=Number(r[7]==='GOAL');onnet+=Number(r[7]!=='MISS');if(finite(r[6])){xg+=r[6];known++}}$('sm-count').textContent=visible.length;$('sm-goals').textContent=goals;$('sm-onnet').textContent=onnet;$('sm-xg').textContent=known===visible.length?xg.toFixed(2):'—';$('sm-detail').textContent=visible.length?'Tap a shot marker or an event below to see details.':'No attempts match these filters.';plot();const idx=visible.map((r,i)=>({r,i})).sort((a,b)=>b.r[0]-a.r[0]||Number(b.r[7]==='GOAL')-Number(a.r[7]==='GOAL'));$('sm-rows').innerHTML=idx.slice(0,200).map(({r,i})=>'<tr data-row="'+i+'"><td><button type="button" data-select-shot="'+i+'">'+esc(name(r[2]))+'</button></td><td>'+esc(doc.games[r[0]].date)+'</td><td>'+esc(eventLabel(r[7]))+'</td><td>'+esc(r[9]||'—')+'</td><td>'+(finite(r[6])?(100*r[6]).toFixed(1)+'%':'—')+'</td></tr>').join('');$('sm-table-note').textContent='Showing '+Math.min(200,visible.length)+' of '+visible.length+' filtered attempts (most recent games first).';$('sm-direction').textContent=mode==='offense'?'Lightning shots toward the right net.':mode==='defense'?'Opponent shots toward the Lightning net on the right.':'Opponent shots on goal faced by Lightning goalies; misses and empty-net attempts excluded.';$('sm-outcome').querySelector('option[value="MISS"]').disabled=mode==='goalie';$('sm-heat-note').textContent=view==='heat'?'Darker blue means more attempts per 8-foot bin. The scale resets for each selection.':'Larger dots indicate higher MoneyPuck xG. Select a dot or nearby ice for details. Zoom keeps the full sample.'}
async function refresh(){if(busy)return;busy=true;try{const next=await BoltWatchData.load('shot-maps.json',j=>j?.schema===1&&j.season===20262027&&j.source==='MoneyPuck'&&j.games&&Array.isArray(j.shots)&&j.shots.length);if(!next){$('sm-status').textContent=doc?'Refresh unavailable; showing last verified data.':'Verified shot data is not available yet.';return}if(doc&&Date.parse(next.fetched)<=Date.parse(doc.fetched)){return}doc=next;options();$('sm-results').hidden=false;$('sm-status').textContent='Verified coverage: '+Object.keys(doc.games).length+' of '+doc.completedGames+' completed games · '+doc.shots.length+' unblocked attempts · collected '+new Date(doc.fetched).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET';render()}finally{busy=false}}
$('sm-rink').addEventListener('click',e=>{
 if(view!=='dots')return;
 const c=e.target.closest('[data-shot]');if(c){choose(Number(c.dataset.shot));return}
 const svg=$('sm-rink').querySelector('svg'),matrix=svg?.getScreenCTM();if(!matrix)return;
 const p=svg.createSVGPoint();let nearest=-1,best=18;
 visible.forEach((r,i)=>{if(zoom==='zone'&&X(r[4])<496)return;p.x=X(r[4]);p.y=Y(r[5]);const pt=p.matrixTransform(matrix),dist=Math.hypot(e.clientX-pt.x,e.clientY-pt.y);if(dist<best){best=dist;nearest=i}});
 if(nearest>=0)choose(nearest);
});
document.querySelectorAll('[data-sm-zoom]').forEach(b=>b.onclick=()=>setZoom(b.dataset.smZoom));
$('sm-rink').addEventListener('keydown',e=>{const c=e.target.closest('[data-shot]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(Number(c.dataset.shot))}});
$('sm-rows').addEventListener('click',e=>{const b=e.target.closest('[data-select-shot]');if(b)choose(Number(b.dataset.selectShot))});
document.querySelectorAll('[data-sm-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.smMode;document.querySelectorAll('[data-sm-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(mode==='goalie'&&$('sm-outcome').value==='MISS')$('sm-outcome').value='';if(doc){players();render()}});
document.querySelectorAll('[data-sm-view]').forEach(b=>b.onclick=()=>{view=b.dataset.smView;document.querySelectorAll('[data-sm-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()});
for(const id of ['sm-player','sm-game','sm-strength','sm-outcome','sm-period'])$(id).onchange=render;
refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
})();