'use strict';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let officialLogs=null;
let base=JSON.parse($('fallback').textContent),data=base.players,league='All',filter='All',selected='',selectedLine='',saved=new Set(),freshness='Last available statistics',loading=false;
const ranked=new Map(RANKINGS.map(r=>[r.name,r]));const tierName=t=>['','Leading prospects','NHL prospects','Higher-risk bets'][t];
const rookies=new Set(["Sam O'Reilly","Lucas Mercuri","Dylan Duke"]);
const aliases={'maxwellcrozier':'maxcrozier','emilmartinsenlilleberg':'emillilleberg','jeffviel':'jeffreyviel','janismosermoser':'jjmoser','janisjeromemoser':'jjmoser','janismoser':'jjmoser'};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const points=l=>l.g==null||l.a==null?null:l.g+l.a, rate=l=>l.gp&&points(l)!=null?points(l)/l.gp:null, fmt=(v,n)=>v==null?'—':n==null?String(v):Number(v).toFixed(n), prospect=p=>!!(p.draft||p.development), key=(p,l)=>[p.name,l.league,l.team].join('|'), lineKey=l=>l.league+'|'+l.team, initials=p=>p.name.split(/\s+/).map(n=>n[0]).slice(0,2).join('');
function readSaved(){try{saved=new Set(JSON.parse(localStorage.getItem('boltwatch-stars')||'[]'))}catch{}}
function toggle(n){readSaved();saved.has(n)?saved.delete(n):saved.add(n);try{localStorage.setItem('boltwatch-stars',JSON.stringify([...saved]))}catch{}render()}
readSaved();
function pickLine(p){let lines=p.lines;return [...lines].sort((a,b)=>(b.gp??-1)-(a.gp??-1))[0]}
function stat(label,value){return '<div class="stat"><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>'}
function metric(label,value){return '<div class="metric"><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>'}
function currentNhlPhoto(id){return ['assets/player-headshots/nhl-20262027-'+Number(id)+'.png','https://www.nhl.com/player/'+Number(id),'NHL · Tampa Bay 2026–27','nhl','https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/assets/player-headshots/nhl-20262027-'+Number(id)+'.png']}
function affiliatePortrait(p){for(const [code,lg] of [['SYR','ahl'],['ORL','echl']]){const id=p.affiliateIds?.[code];if(Number.isInteger(id)&&id>0){return ['https://assets.leaguestat.com/'+lg+'/240x240/'+id+'.jpg',lg==='ahl'?'https://theahl.com/stats/player/'+id:'https://echl.com/stats/players',lg.toUpperCase()+' · league roster portrait','portrait','https://assets.leaguestat.com/'+lg+'/60x60/'+id+'.jpg']}}return null}
function photoFor(p){const mapped=PLAYER_PHOTOS[p.name];if(mapped&&/^https:\/\/assets\.nhle\.com\/mugs\/nhl\/20262027\/TBL\/\d+\.png$/.test(mapped[0]))return currentNhlPhoto(mapped[0].match(/(\d+)\.png$/)[1]);if(mapped)return ['portrait','nhl'].includes(mapped[3])?mapped:null;return Number(p.id)>=8000000?currentNhlPhoto(p.id):affiliatePortrait(p)}
function portrait(p){const photo=photoFor(p);return '<div class="portrait '+(photo?esc(photo[3]):'')+'"><span class="initials">'+esc(initials(p))+'</span>'+(photo?'<img alt="'+esc(p.name)+'" width="96" height="96" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(photo[0])+'" data-fallback="'+esc(photo[4]||'')+'" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\'}else{this.hidden=true}">':'')+'</div>'}
$('edition-count').textContent=RANKINGS.length;
const narrow=matchMedia('(max-width:760px)');
let inspecting=false;
function positionReport(){
 const target=$('detail'),list=$('players'),active=list.querySelector('.player.selected');
 if(narrow.matches&&inspecting&&active){
   active.after(target);
 }else list.after(target);
 target.hidden=narrow.matches&&(!inspecting||!active);
}
narrow.addEventListener('change',()=>{
 positionReport();
 const btn=$('players').querySelector('.selected .pname');
 btn?.setAttribute('aria-expanded',String(!$('detail').hidden));
});
function render(){
 // Detach the phone report before replacing list rows, preserving its ID.
 $('players').after($('detail'));

const q=$('search').value.toLowerCase(),sort=$('sort').value;
for(const lg of ['All','1','2','3'])$('count'+lg).textContent=RANKINGS.filter(r=>lg==='All'||String(r.tier)===lg).length;
let rows=data.filter(p=>ranked.has(p.name)&&(league==='All'||String(ranked.get(p.name).tier)===league)&&(filter==='All'||filter==='Skaters'&&p.pos!=='G'||filter==='Defense'&&p.pos==='D'||filter==='Goalies'&&p.pos==='G'||filter==='Rookies'&&rookies.has(p.name)||filter==='Saved'&&saved.has(p.name))&&[p.name,p.pos,p.draft,...p.lines.flatMap(l=>[l.league,l.team])].join(' ').toLowerCase().includes(q)).map(p=>({p,l:pickLine(p)})).filter(r=>r.l);
const value=r=>sort==='rank'?ranked.get(r.p.name).rank:sort==='rate'?rate(r.l):sort==='gp'?r.l.gp:sort==='age'?r.p.age:points(r.l);
rows.sort((a,b)=>sort==='name'?a.p.name.localeCompare(b.p.name):value(a)==null?value(b)==null?a.p.name.localeCompare(b.p.name):1:value(b)==null?-1:(['age','rank'].includes(sort)?value(a)-value(b):value(b)-value(a))||a.p.name.localeCompare(b.p.name));
if(!rows.some(r=>r.p.name===selected)){inspecting=false;selected=rows[0]?.p.name||'';selectedLine=''}
$('status').textContent=rows.length+' of '+RANKINGS.length+' ranked prospects · '+freshness;
$('players').innerHTML=rows.length?rows.map(({p,l})=>'<article class="player '+(selected===p.name?'selected':'')+'" data-player="'+esc(p.name)+'"><div class="rankno tier'+ranked.get(p.name).tier+'">#'+ranked.get(p.name).rank+'</div>'+portrait(p)+'<div class="body"><button type="button" class="pname" aria-controls="detail" aria-label="View '+esc(p.name)+'">'+esc(p.name)+'</button><div class="meta">'+esc(p.pos)+' · '+(p.age==null?'Age unavailable':'Age '+p.age)+' · '+esc(l.league)+'<span class="tag tier'+ranked.get(p.name).tier+'">TIER '+ranked.get(p.name).tier+'</span>'+'</div><div class="meta">'+esc(l.team)+'</div><div class="projection">'+esc(ranked.get(p.name).role)+'</div><div class="stats">'+stat('GP',fmt(l.gp))+(p.pos==='G'?stat('W',fmt(l.w))+stat('SV%',fmt(l.sv==null?null:l.sv*100,1)+(l.sv==null?'':'%'))+stat('GAA',fmt(l.gaa,2)):stat('G',fmt(l.g))+stat('A',fmt(l.a))+stat('PTS',fmt(points(l)))+stat('P/GP',fmt(rate(l),2)))+'</div></div><button class="save '+(saved.has(p.name)?'saved':'')+'" data-save="'+esc(p.name)+'" aria-label="Toggle watchlist for '+esc(p.name)+'" aria-pressed="'+saved.has(p.name)+'">'+(saved.has(p.name)?'★':'☆')+'</button></article>').join(''):'<div class="empty">No matching players.</div>';
$('players').querySelectorAll('.player').forEach(row=>{
 const open=row.querySelector('.pname'),save=row.querySelector('.save');
 open.setAttribute('aria-expanded',String(selected===row.dataset.player&&(!narrow.matches||inspecting)));
 row.onclick=event=>{
   if(event.target.closest('.save'))return;
   selected=row.dataset.player;
   selectedLine='';
   inspecting=true;
   render();
   const title=$('detail').querySelector('h2');
   title?.focus({preventScroll:true});
   if(narrow.matches)$('detail').scrollIntoView({block:'start'});
 };
 save.onclick=event=>{
   event.stopPropagation();
   const name=save.dataset.save;
   toggle(name);
   const replacement=[...$('players').querySelectorAll('[data-save]')].find(button=>button.dataset.save===name);
   (replacement||$('search')).focus({preventScroll:true});
 };
});
positionReport();
const r=rows.find(r=>r.p.name===selected);if(!r){$('detail').innerHTML='<div class="eyebrow">Player profile</div><p class="sub">Select a player to view a profile.</p>';return}
const p=r.p,ranking=ranked.get(p.name),l=p.lines.find(l=>lineKey(l)===selectedLine)||r.l;selectedLine=lineKey(l);
const adv={...(base.advanced[key(p,l)]||{})},pos={...(base.possession[key(p,l)]||{})},extraData=base.supplement?.[key(p,l)]||{},source=base.sources[adv.source];for(const [k,r] of Object.entries(extraData)){const dst=['sat','usat'].includes(k)?pos:adv;if(dst[k]==null)dst[k]=r.v}const liveMetrics=window.BoltWatchPerformance?.seasonMetrics(officialLogs?.players?.[p.id],l,p.pos==='G')||{};Object.assign(adv,liveMetrics);const maxGP=Math.max(1,...p.lines.map(x=>x.gp||0));
const pct=v=>v==null?'—':fmt(v,1)+'%';
const extra=p.pos==='G'?metric('GSAx',fmt(adv.gsax,2))+metric('HD SV%',pct(adv.hdsv)):metric('SAT%',pct(pos.sat))+metric('USAT%',pct(pos.usat))+metric('ixG',fmt(adv.ixg,2))+metric('TOI / GP',adv.toi==null?'—':Math.floor(adv.toi/60)+':'+String(adv.toi%60).padStart(2,'0'));
$('detail').innerHTML='<div class="scout-id">'+portrait(p)+'<div><div class="eyebrow">Rank '+ranking.rank+' · Tier '+ranking.tier+'</div><h2 tabindex="-1">'+esc(p.name)+'</h2><div class="meta">'+esc(p.pos)+' · '+(p.age==null?'Age unavailable':'Age '+p.age)+'</div><div class="meta">'+esc(p.draft||'Draft details not recorded')+'</div></div></div><button type="button" id="scout-back">Back to rankings ↑</button><div class="scouting-note"><div class="eyebrow">Projected NHL role</div><strong>'+esc(ranking.role)+'</strong><p>'+esc(ranking.note)+'</p><span class="meta">'+esc(ranking.stage)+' · '+esc(tierName(ranking.tier))+'</span></div><details class="source"><summary>Scouting references</summary>'+ranking.sources.map(k=>'<a class="ref" href="'+esc(RANK_SOURCES[k][1])+'" target="_blank" rel="noopener">'+esc(RANK_SOURCES[k][0])+' ↗</a>').join('')+'</details><select class="line-select" id="line" aria-label="Select player league">'+p.lines.map(x=>'<option value="'+esc(lineKey(x))+'" '+(lineKey(x)===selectedLine?'selected':'')+'>'+esc(x.league+' · '+x.team)+'</option>').join('')+'</select><div class="metricgrid">'+(p.pos==='G'?metric('Games',fmt(l.gp))+metric('Wins',fmt(l.w))+metric('Save %',pct(l.sv==null?null:l.sv*100))+metric('GAA',fmt(l.gaa,2)):metric('Points',fmt(points(l)))+metric('P/GP',fmt(rate(l),2))+metric('Goals',fmt(l.g))+metric('Games',fmt(l.gp)))+'</div><div class="divider"></div><h3>Season appearances by league</h3>'+p.lines.map(x=>'<div class="split"><span>'+esc(x.league+' · '+x.team)+'</span><b>'+esc(fmt(x.gp))+' GP</b></div><div class="bar"><i style="width:'+((x.gp||0)/maxGP*100)+'%"></i></div>').join('')+'<div class="divider"></div><h3>Advanced statistics</h3><div class="metricgrid">'+extra+'</div><p class="source">'+(source?esc(source[0]+' · '+source[2])+' · '+esc(fmt(adv.agp))+' GP. ':'Advanced statistics unavailable. ')+(pos.sat!=null?'SAT/USAT: '+esc(pos.provider||'onice')+' · five-on-five · '+esc(pos.gp)+' GP.':'')+(Object.keys(extraData).length?' Supplemental fields: '+Object.entries(extraData).map(([k,v])=>esc(k.toUpperCase()+' · '+(base.supplementSources?.[v.source]?.[0]||v.source)+' · '+v.gp+' GP')).join('; '):'')+(Object.keys(liveMetrics).length?' Official NHL game logs: '+esc(Object.keys(liveMetrics).join(', '))+' · '+l.gp+' GP.':'')+' Statistics may use different samples from season totals.</p><div class="divider"></div><button class="fullbtn" id="detailSave">'+(saved.has(p.name)?'★ Remove from watchlist':'☆ Add to watchlist')+'</button><a class="fullbtn" href="https://www.eliteprospects.com/search/player?q='+encodeURIComponent(p.name)+'" target="_blank" rel="noopener">Find player on Elite Prospects ↗</a>'+(p.id?'<a class="fullbtn" href="https://www.nhl.com/player/'+Number(p.id)+'" target="_blank" rel="noopener">Official NHL profile ↗</a>':'');
const photo=photoFor(p);if(photo){const credit=document.createElement('p');credit.className='source photo-credit';const link=document.createElement('a');link.href=photo[1];link.target='_blank';link.rel='noopener';link.textContent=photo[2];credit.append('Photo: ',link);$('detail').appendChild(credit)}
$('scout-back').onclick=()=>{
 inspecting=false;
 positionReport();
 const btn=$('players').querySelector('.selected .pname');
 btn.setAttribute('aria-expanded','false');
 btn.focus({preventScroll:true});
 btn.closest('.player').scrollIntoView({block:'center'});
};
$('line').onchange=e=>{selectedLine=e.target.value;render();$('line').focus({preventScroll:true})};
$('detailSave').onclick=()=>{toggle(p.name);($('detailSave')||$('search')).focus({preventScroll:true})};
}
function merge(feed,lg,team,code){if(!Array.isArray(feed?.data)||feed.data.length<12)return;for(const x of feed.data){if(!x.name||!Number.isInteger(x.gp)||x.gp<0||x.gp>84||!['C','LW','RW','D','G','F'].includes(x.pos))continue;let p=data.find(y=>(code==='TBL'&&y.id===x.id)||norm(y.name)===(aliases[norm(x.name)]||norm(x.name)));if(p&&(p.pos==='G')!==(x.pos==='G'))continue;let l=p?.lines.find(y=>y.league===lg&&y.team===team);if(l?.gp!=null&&l.gp>x.gp)continue;if(!p){p={name:x.name,pos:x.pos,age:null,affiliate:code!=='TBL',lines:[]};data.push(p)}if(code==='TBL')p.id=x.id;else if(Number.isInteger(x.id)&&x.id>0)p.affiliateIds={...p.affiliateIds,[code]:x.id};const line={league:lg,team,gp:x.gp,g:x.pos==='G'?null:x.g,a:x.pos==='G'?null:x.a,w:x.w??null,gaa:x.gaa??null,sv:x.sv??null};if(l)Object.assign(l,line);else p.lines.push(line)}}
async function refresh(){
 if(loading)return;loading=true;$('refresh').disabled=true;
 // Prefer the compact generated snapshot; legacy HTML remains a recovery path.
 const snapshot=await BoltWatchData.load('roster-snapshot.json',j=>j?.schema===1&&j.season===20262027&&Array.isArray(j.players)&&j.players.length>=50&&j.advanced&&j.sources&&j.possession&&j.supplement&&j.supplementSources,{timeout:8000});
 const loaded=!!snapshot;if(loaded)base=snapshot;
 if(!loaded){try{const r=await fetch('index.html',{cache:'no-store'});if(r.ok){const txt=await r.text(),get=k=>JSON.parse(txt.match(new RegExp('const '+k+'=(.*?);\\n','s'))[1]);base={players:get('INITIAL'),advanced:get('ADVANCED_SNAPSHOT'),sources:get('ADVANCED_SOURCES'),possession:get('POSSESSION_SNAPSHOT'),supplement:get('ADVANCED_SUPPLEMENT'),supplementSources:get('SUPPLEMENT_SOURCES')};}}catch{}}
 data=JSON.parse(JSON.stringify(base.players));const stamps=[];
 const results=await Promise.allSettled([window.BoltWatchFeed?BoltWatchFeed.load():Promise.reject(),window.BoltWatchAffiliates?BoltWatchAffiliates.load():Promise.reject()]);
 if(results[0].status==='fulfilled'){const p=results[0].value.players;if(p){merge(p,'NHL','Tampa Bay Lightning','TBL');stamps.push('NHL '+BoltWatchFeed.stamp(p.updated))}}
 if(results[1].status==='fulfilled'){for(const [code,lg,team] of [['SYR','AHL','Syracuse Crunch'],['ORL','ECHL','Orlando Solar Bears']]){const p=results[1].value.teams?.[code]?.players;if(p){merge(p,lg,team,code);stamps.push(lg+' '+BoltWatchFeed.stamp(p.updated))}}}
 try{officialLogs=await window.BoltWatchPerformance?.snapshot()||officialLogs}catch{}
 freshness=stamps.length?'Data updated: '+stamps.join(' · '):'Last available statistics';loading=false;$('refresh').disabled=false;render()
}
function activate(){document.querySelectorAll('[data-league]').forEach(b=>{b.classList.toggle('active',b.dataset.league===league);b.setAttribute('aria-pressed',String(b.dataset.league===league))});document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)))}
document.querySelectorAll('[data-league]').forEach(b=>b.onclick=()=>{league=b.dataset.league;selectedLine='';activate();render()});document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;if(filter==='Saved'||filter==='Rookies')league='All';selectedLine='';activate();render()});$('search').oninput=render;$('sort').onchange=render;$('refresh').onclick=refresh;window.addEventListener('storage',e=>{if(e.key==='boltwatch-stars'){readSaved();render()}});$('rankSources').innerHTML=Object.values(RANK_SOURCES).map(([n,u])=>'<a class="ref" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(n)+' ↗</a>').join('');activate();render();refresh();if(window.BoltWatchFeed)BoltWatchFeed.watch(refresh);
