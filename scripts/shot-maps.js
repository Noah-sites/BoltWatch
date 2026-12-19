(() => {
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
let doc=null,mode='offense',view='heat',zoom='zone',selected=null,visible=[],busy=false;
const eventLabel=e=>({SHOT:'Saved',GOAL:'Goal',MISS:'Missed'}[e]||e);
const color=e=>({SHOT:'#2365a9',GOAL:'#087d54',MISS:'#a35b1e'}[e]||'#55697e');
const name=(id,goalie=false)=>(goalie?doc?.goalies:doc?.players)?.[id]||('Player '+id);
function opts(el,rows,first){const old=el.value;el.innerHTML='<option value="">'+esc(first)+'</option>'+rows.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');if([...el.options].some(o=>o.value===old))el.value=old}
function players(){const rows=doc.shots.filter(s=>mode==='offense'?s[1]:!s[1]);const ids=[...new Set(rows.map(s=>mode==='goalie'?s[3]:s[2]).filter(Boolean))];opts($('sm-player'),ids.map(id=>[id,name(id,mode==='goalie')]).sort((a,b)=>a[1].localeCompare(b[1])),mode==='goalie'?'All Lightning goalies':'All Lightning skaters');$('sm-player').disabled=mode==='defense';$('sm-player-label').hidden=mode==='defense';if(mode==='defense')$('sm-player').value=''}
function options(){opts($('sm-game'),Object.entries(doc.games).sort((a,b)=>b[1].date.localeCompare(a[1].date)).map(([id,g])=>[id,g.date+' · '+(g.home?'vs ':'@ ')+g.opponent]),'All recorded games');opts($('sm-strength'),[...new Set(doc.shots.map(s=>s[9]).filter(Boolean))].sort().map(x=>[x,x+' skaters']),'All situations');players()}
function filter(){const p=Number($('sm-player').value),g=Number($('sm-game').value),out=$('sm-outcome').value,st=$('sm-strength').value,per=Number($('sm-period').value);return doc.shots.filter(s=>(mode==='offense'?s[1]:!s[1])&&(mode!=='goalie'||(!s[11]&&s[3]&&s[7]!=='MISS'))&&(!p||(mode==='goalie'?s[3]:s[2])===p)&&(!g||s[0]===g)&&(!st||s[9]===st)&&(!per||s[8]===per)&&(!out||(out==='danger'?finite(s[6])&&s[6]>=.2:out==='onnet'?s[7]!=='MISS':s[7]===out)))}
const X=x=>400+x*3.84,Y=y=>170-y*3.84;
function rink(dots){let s='<rect x="16" y="6.8" width="768" height="326.4" rx="107.5" fill="'+(dots?'#f5f9fc':'none')+'" stroke="#8299ac" stroke-width="2"/><g opacity="'+(dots?1:.66)+'" clip-path="url(#sm-ice)">';for(const x of [-25,25])s+='<line x1="'+X(x)+'" x2="'+X(x)+'" y1="7" y2="333" stroke="#3275bc" stroke-width="9" opacity=".72"/>';s+='<line x1="400" x2="400" y1="7" y2="333" stroke="#c65460" stroke-width="6" opacity=".7"/>';
for(const x of [-89,89]){s+='<line x1="'+X(x)+'" x2="'+X(x)+'" y1="7" y2="333" stroke="#c65460" stroke-width="2"/>';const xx=X(x),sign=x>0?1:-1;s+='<path d="M'+xx+' '+Y(6)+' A23 23 0 0 '+(sign>0?0:1)+' '+xx+' '+Y(-6)+'Z" fill="#b9d9ef" stroke="#b54b59"/><rect x="'+(sign>0?xx:xx-13)+'" y="'+Y(3)+'" width="13" height="23" rx="3" fill="none" stroke="#a74550" stroke-width="2"/>'}
for(const x of [-69,69])for(const y of [-22,22])s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="57.6" fill="none" stroke="#c65460" stroke-width="1.5" opacity=".65"/><circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4" fill="#c65460"/>';
s+='<circle cx="400" cy="170" r="57.6" fill="none" stroke="#3275bc" stroke-width="1.5"/><circle cx="400" cy="170" r="4" fill="#3275bc"/>';
for(const x of [-20,20])for(const y of [-22,22])s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="3.5" fill="#c65460"/>';
return s+'</g>'}
const canvas=$('sm-density'),surface=$('sm-surface'),slider=$('sm-radius');
const titles={heat:'Shot density',xg:'Expected goal density',dots:'Shot locations'};
const zoomChoice={density:'zone',dots:'full'};
const family=()=>view==='dots'?'dots':'density';
const fmt=n=>n.toLocaleString('en-US');
const hasXg=r=>finite(r[6])&&r[6]>=0;
let frame=0;
function paintDensity(){
  frame=0;
  if(view==='dots')return;
  BWShotDensity.paint(canvas,visible,view==='xg',Number(slider.value));
}
slider.addEventListener('input',()=>{
  const feet=Number(slider.value).toFixed(1);
  $('sm-radius-value').textContent=feet+' ft';
  slider.setAttribute('aria-valuetext',feet+' feet');
  if(!frame)frame=requestAnimationFrame(paintDensity);
});
function legend(){
  const key=$('sm-key');
  key.replaceChildren();
  if(view==='dots'){
    for(const label of ['SHOT','GOAL','MISS']){
      if(!visible.some(r=>r[7]===label))continue;
      const entry=document.createElement('span'),mark=document.createElement('i');
      mark.setAttribute('aria-hidden','true');
      mark.style.background=color(label);
      entry.append(mark,eventLabel(label));
      key.append(entry);
    }
    $('sm-heat-note').textContent='Larger dots indicate a higher chance of scoring.';
    return;
  }
  const ramp=document.createElement('span');
  ramp.className='sm-ramp';
  ramp.style.background=BWShotDensity.gradient;
  ramp.setAttribute('aria-hidden','true');
  key.append('Low',ramp,'High');
  const known=visible.filter(hasXg).length;
  let note=view==='xg'?'Shots contribute their expected goal value.':'Each shot attempt counts equally.';
  note+=' Red marks the highest density in this selection.';
  if(view==='xg'&&known<visible.length)note+=' xG available for '+fmt(known)+' of '+fmt(visible.length)+' attempts.';
  $('sm-heat-note').textContent=note;
}
function plot(){
  const dots=view==='dots';
  canvas.hidden=dots;
  $('sm-smoothing').hidden=dots;
  $('sm-heading').textContent=titles[view];
  legend();
  surface.querySelector('svg')?.remove();
  const defs='<defs><clipPath id="sm-ice"><rect x="16" y="6.8" width="768" height="326.4" rx="107.5"/></clipPath></defs>';
  let s='<svg role="img" aria-label="'+titles[view]+', attacking toward the right goal" aria-describedby="sm-direction sm-heat-note"'+(dots?'':' tabindex="0"')+'>'+defs+rink(dots)+'<g clip-path="url(#sm-ice)">';
  if(dots){
    const order=visible.map((r,i)=>({r,i})).sort((a,b)=>Number(a.r[7]==='GOAL')-Number(b.r[7]==='GOAL'));
    for(const {r,i} of order){
      const radius=hasXg(r)?3+8*Math.sqrt(r[6]):3;
      s+='<circle data-shot="'+i+'" tabindex="'+(i===0?0:-1)+'" cx="'+X(r[4])+'" cy="'+Y(r[5])+'" r="'+radius+'" fill="'+color(r[7])+'" fill-opacity="'+(r[7]==='GOAL'?.95:.48)+'" stroke="'+color(r[7])+'" stroke-width=".7"><title>'+esc(name(r[2])+' · '+eventLabel(r[7])+' · '+(hasXg(r)?(100*r[6]).toFixed(1)+'% xG':'xG unavailable'))+'</title></circle>';
    }
  }else{
    paintDensity();
    s+='<g id="sm-probe" visibility="hidden" pointer-events="none" fill="none" aria-hidden="true"><circle r="38.4" stroke="white" stroke-width="3"/><circle r="38.4" stroke="#061e44" stroke-width="1.5"/><circle r="2" fill="#061e44" stroke="white"/></g>';
  }
  surface.insertAdjacentHTML('beforeend',s+'</g></svg>');
  setZoom(zoomChoice[family()]);
}
function setZoom(next){
  zoom=next;
  zoomChoice[family()]=zoom;
  const zone=zoom==='zone',svg=surface.querySelector('svg');
  if(svg)svg.setAttribute('viewBox',zone?'496 0 304 340':'0 0 800 340');
  document.querySelectorAll('[data-sm-zoom]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.smZoom===zoom)));
  $('sm-figure').classList.toggle('is-zone',zone);
  const subject=mode==='offense'?'Lightning attempts':mode==='defense'?'opponent attempts':'shots faced by Lightning goalies';
  const inZone=visible.filter(r=>r[4]>=25).length;
  $('sm-direction').textContent=zone?fmt(inZone)+' of '+fmt(visible.length)+' '+subject+' in the attacking zone. Totals include the full rink.':fmt(visible.length)+' '+subject+' toward the right net.';
  resetProbe();
}
let probe=null;
function resetProbe(){
  probe=null;
  $('sm-probe')?.setAttribute('visibility','hidden');
  const detail=$('sm-detail');
  if(!visible.length)detail.textContent='No attempts match these filters.';
  else if(view==='xg'&&!visible.some(r=>hasXg(r)&&r[6]>0))detail.textContent=visible.some(hasXg)?'No positive xG values in this selection.':'No xG data for this selection.';
  else if(zoom==='zone'&&!visible.some(r=>r[4]>=25))detail.textContent='All attempts are outside this zone. Choose Full rink to see them.';
  else if(view!=='dots')detail.textContent='Tap the ice or use the arrow keys to check shots within 10 feet of a spot.';
  else if(selected===null)detail.textContent='Select a dot or a shot event to see details.';
}
// Report exact events in the selected circle, independent of the smoothing radius.
function inspect(x,y){
  if(!visible.length)return;
  const min=zoom==='zone'?25:-100;
  y=Math.max(-42.5,Math.min(42.5,y));
  const edge=72+Math.sqrt(Math.max(0,28**2-Math.max(0,Math.abs(y)-14.5)**2));
  x=Math.max(min,-edge,Math.min(edge,x));
  probe={x,y};
  const spot=$('sm-probe');
  spot.setAttribute('transform','translate('+X(x)+' '+Y(y)+')');
  spot.setAttribute('visibility','visible');
  const near=visible.filter(r=>(r[4]-x)**2+(r[5]-y)**2<=100);
  const goals=near.filter(r=>r[7]==='GOAL').length;
  const xg=near.every(hasXg)?near.reduce((total,r)=>total+r[6],0).toFixed(2)+' xG':'xG unavailable';
  $('sm-detail').innerHTML='<strong>Within 10 ft</strong><br>'+fmt(near.length)+(near.length===1?' attempt':' attempts')+' · '+goals+(goals===1?' goal':' goals')+' · '+xg;
}
function changeView(next){
  view=next;
  document.querySelectorAll('[data-sm-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.smView===view)));
  if(selected!==null)highlight(selected,false);
  selected=null;
  plot();
}
function choose(i){const r=visible[i];if(!r)return;if(view!=='dots')changeView('dots');const previous=selected;selected=i;if(zoom==='zone'&&X(r[4])<496)setZoom('full');const g=doc.games[r[0]],xg=finite(r[6])?(100*r[6]).toFixed(1)+'%':'Unavailable';$('sm-detail').innerHTML='<strong>'+esc(name(r[2]))+' · '+esc(eventLabel(r[7]))+'</strong><br>'+esc(g.date+' · '+(g.home?'vs ':'@ ')+g.opponent+' · Period '+r[8]+' · '+(r[9]||'Strength unknown'))+'<br>Expected goal probability: '+xg+' · '+esc(r[10]||'Shot type unknown')+' · '+(r[11]?'Empty net':r[3]?'Goalie: '+esc(name(r[3],true)):'Goalie unavailable')+'<br><a href="https://www.nhl.com/gamecenter/'+r[0]+'" target="_blank" rel="noopener">NHL GameCenter</a>';highlight(previous,false);highlight(i,true)}
function highlight(i,active){if(i===null||!visible[i])return;const r=visible[i],c=$('sm-rink').querySelector('[data-shot="'+i+'"]');if(c){const radius=finite(r[6])?3+8*Math.sqrt(r[6]):3;c.setAttribute('r',String(radius+(active?2:0)));c.setAttribute('fill-opacity',active?'1':r[7]==='GOAL'?'.95':'.48');c.setAttribute('stroke',active?'#111827':color(r[7]));c.setAttribute('stroke-width',active?'2':'.7');c.setAttribute('tabindex',active?'0':'-1')}const row=$('sm-rows').querySelector('[data-row="'+i+'"]');if(row)row.classList.toggle('selected',active)}
const filterIds=['sm-player','sm-game','sm-strength','sm-outcome','sm-period'];
const filterToggle=$('sm-filter-toggle');
filterToggle.onclick=()=>filterToggle.setAttribute('aria-expanded',String(filterToggle.getAttribute('aria-expanded')!=='true'));
function render(){
 if(!doc)return;
 const active=filterIds.map($).filter(el=>el.value&&!el.disabled).map(el=>el.selectedOptions[0].text);
 $('sm-filter-summary').textContent=active.join(' · ')||'All games and situations';
 visible=filter();selected=null;
 let goals=0,onnet=0,xg=0,known=0;for(const r of visible){goals+=Number(r[7]==='GOAL');onnet+=Number(r[7]!=='MISS');if(hasXg(r)){xg+=r[6];known++}}$('sm-count').textContent=visible.length;$('sm-goals').textContent=goals;$('sm-onnet').textContent=onnet;$('sm-xg').textContent=known===visible.length?xg.toFixed(2):'—';plot();const idx=visible.map((r,i)=>({r,i})).sort((a,b)=>b.r[0]-a.r[0]||Number(b.r[7]==='GOAL')-Number(a.r[7]==='GOAL'));$('sm-rows').innerHTML=idx.slice(0,200).map(({r,i})=>'<tr data-row="'+i+'"><td><button type="button" data-select-shot="'+i+'">'+esc(name(r[2]))+'</button></td><td>'+esc(doc.games[r[0]].date)+'</td><td>'+esc(eventLabel(r[7]))+'</td><td>'+esc(r[9]||'—')+'</td><td>'+(finite(r[6])?(100*r[6]).toFixed(1)+'%':'—')+'</td></tr>').join('');$('sm-table-note').textContent='Showing '+Math.min(200,visible.length)+' of '+visible.length+' filtered attempts (most recent games first).';$('sm-outcome').querySelector('option[value="MISS"]').disabled=mode==='goalie'}
async function refresh(){if(busy)return;busy=true;try{const next=await BoltWatchData.load('shot-maps.json',j=>j?.schema===1&&j.season===20262027&&j.source==='MoneyPuck'&&j.games&&Array.isArray(j.shots)&&j.shots.length);if(!next){$('sm-status').textContent=doc?'Refresh unavailable; showing last verified data.':'Verified shot data is not available yet.';return}if(doc&&Date.parse(next.fetched)<=Date.parse(doc.fetched)){return}doc=next;options();$('sm-results').hidden=false;
 $('sm-status').textContent=Object.keys(doc.games).length+' of '+doc.completedGames+' games · '+fmt(doc.shots.length)+' unblocked attempts';
 $('sm-fetched').textContent='Collected '+new Date(doc.fetched).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET.';
 render()}finally{busy=false}}
$('sm-rink').addEventListener('click',e=>{
 if(view!=='dots'){
   const svg=surface.querySelector('svg'),matrix=svg?.getScreenCTM();
   if(!matrix||!svg.contains(e.target))return;
   const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
   if(point.x>=16&&point.x<=784&&point.y>=6.8&&point.y<=333.2)inspect((point.x-400)/3.84,(170-point.y)/3.84);
   return;
 }
 const c=e.target.closest('[data-shot]');if(c){choose(Number(c.dataset.shot));return}
 const svg=$('sm-rink').querySelector('svg'),matrix=svg?.getScreenCTM();if(!matrix)return;
 const p=svg.createSVGPoint();let nearest=-1,best=18;
 visible.forEach((r,i)=>{if(zoom==='zone'&&X(r[4])<496)return;p.x=X(r[4]);p.y=Y(r[5]);const pt=p.matrixTransform(matrix),dist=Math.hypot(e.clientX-pt.x,e.clientY-pt.y);if(dist<best){best=dist;nearest=i}});
 if(nearest>=0)choose(nearest);
});
document.querySelectorAll('[data-sm-zoom]').forEach(b=>b.onclick=()=>setZoom(b.dataset.smZoom));
$('sm-rink').addEventListener('keydown',e=>{
 if(view==='dots'){
   const c=e.target.closest('[data-shot]');
   if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(Number(c.dataset.shot))}
   return;
 }
 if(e.key==='Escape'){resetProbe();return}
 const move={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,2],ArrowDown:[0,-2]}[e.key];
 if(!move)return;
 e.preventDefault();
 inspect((probe?.x??70)+move[0],(probe?.y??0)+move[1]);
});
$('sm-rows').addEventListener('click',e=>{const b=e.target.closest('[data-select-shot]');if(b)choose(Number(b.dataset.selectShot))});
document.querySelectorAll('[data-sm-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.smMode;document.querySelectorAll('[data-sm-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(mode==='goalie'&&$('sm-outcome').value==='MISS')$('sm-outcome').value='';if(doc){players();render()}});
document.querySelectorAll('[data-sm-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.smView));
for(const id of filterIds)$(id).onchange=render;
refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
