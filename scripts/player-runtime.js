$('advanced-toggle').checked=advancedEnabled;$('advanced-toggle').addEventListener('change',()=>{advancedEnabled=$('advanced-toggle').checked;try{localStorage.setItem('boltwatch-advanced',String(advancedEnabled))}catch{}setViewSort();render()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('settings-menu').open){$('settings-menu').open=false;$('settings-menu').querySelector('summary').focus()}});document.addEventListener('click',e=>{if(!$('settings-menu').contains(e.target))$('settings-menu').open=false;let b=e.target.closest('[data-tab],[data-sub],[data-sort],[data-star],[data-player]');if(!b)return;if(b.dataset.tab)choose(b.dataset.tab);if(b.dataset.sub)chooseSub(b.dataset.sub);if(b.dataset.sort){if(sort===b.dataset.sort){desc=!desc;sortActive=true}else{sort=b.dataset.sort;desc=!['name','pos','league'].includes(sort);sortActive=true}render();document.querySelector('#thead [data-sort="'+sort+'"] button')?.focus({preventScroll:true})}if(b.dataset.star)toggle(b.dataset.star);if(b.dataset.player)show(b.dataset.player)});for(let k of ['search','position'])$(k).addEventListener(k==='search'?'input':'change',()=>{render()});$('clear').onclick=()=>{$('search').value='';$('position').value='';sortActive=false;choose('All players')};
$('csv').onclick=()=>{const goalie=subTab==='Goalies';const extra=advancedEnabled?advancedCols(goalie):[];const fields=['Player','Position','League','Team','GP',...(goalie?['W','GAA','SV%']:['G','A','PTS','P/GP','+/-']),...extra.map(([,label])=>label),...(advancedEnabled?['Advanced source','Advanced sample date / check','SAT/USAT source','SAT/USAT sample GP','SAT/USAT through','Supplemental metric sources']:[]),'Draft','Source'];let values=rows().sort((a,b)=>compareRows(a,b)).map(({p,l})=>[p.name,p.pos,l.league,l.team,l.gp,...(goalie?[l.w,l.gaa,l.sv==null?null:l.sv*100]:[l.g,l.a,pts(l),rate(l),Number.isInteger(l.pm)?l.pm:null]),...extra.map(([k])=>advValue(p,l,k)==null?'':advFormat(k,advValue(p,l,k))),...(advancedEnabled?[...(advSource(p,l)?[advSource(p,l)[0],advSource(p,l)[2]]:['','']),...(possessionRecord(p,l)?[possessionRecord(p,l).provider||POSSESSION_SOURCE.name,possessionRecord(p,l).gp,POSSESSION_SOURCE.date]:['','','']),extra.filter(([k])=>(advRecord(p,l)?.[k]==null||LOG_SUPPLEMENT[[p.name,l.league,l.team].join('|')]?.[k])&&supplemental(p,l,k)).map(([k,label])=>label+': '+supplementalNote(p,l,k)).join('; ')]:[]),p.draft,SOURCES[l.source]]);let csv=[fields,...values].map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='boltwatch.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
const aliases={'maxwellcrozier':'maxcrozier','emilmartinsenlilleberg':'emillilleberg','jeffviel':'jeffreyviel','janismosermoser':'jjmoser','janisjeromemoser':'jjmoser','janismoser':'jjmoser'};
async function loadPublishedNHL(manual=false){const b=$('refresh');if(manual){b.disabled=true;b.textContent='Refreshing…'}try{const j=await BoltWatchFeed.load(manual),feed=j.players;if(!Array.isArray(feed?.data)||feed.data.length<12)throw Error('Player feed unavailable');const next=JSON.parse(JSON.stringify(data));let updated=0,skipped=0;for(const x of feed.data){if(typeof x.name!=='string'||!x.name.trim()||!Number.isInteger(x.id)||x.id<8000000||!Number.isInteger(x.gp)||x.gp<0||x.gp>84||!['C','RW','LW','D','G','F'].includes(x.pos))continue;const key=aliases[norm(x.name)]||norm(x.name);let p=next.find(y=>(y.id||SAVED_NHL_PHOTO_IDS[y.name])===x.id)||next.find(y=>!y.id&&!SAVED_NHL_PHOTO_IDS[y.name]&&norm(y.name)===key);if(p&&(p.pos==='G')!==(x.pos==='G')){skipped++;continue}let l=p?.lines.find(y=>y.league==='NHL'&&y.team==='Tampa Bay Lightning');if(l?.gp!=null&&x.gp<l.gp){skipped++;continue}if(x.pos==='G'?(!Number.isInteger(x.w)||x.w<0||x.w>x.gp||x.gaa!=null&&(!Number.isFinite(x.gaa)||x.gaa<0)||x.sv!=null&&(!Number.isFinite(x.sv)||x.sv<0||x.sv>1)):(!Number.isInteger(x.g)||!Number.isInteger(x.a)||x.g<0||x.a<0))continue;if(!p){p={name:x.name,pos:x.pos,lines:[]};next.push(p)}if(p.id!==x.id){p.id=x.id;updated++}const line={league:'NHL',team:'Tampa Bay Lightning',gp:x.gp,g:x.pos==='G'?null:x.g,a:x.pos==='G'?null:x.a,pm:x.pos==='G'?null:livePlusMinus(x,l),w:x.w??null,gaa:x.gaa??null,sv:x.sv??null,source:'live'};if(!l){p.lines.push(line);updated++}else if(JSON.stringify(l)!==JSON.stringify(line)){Object.assign(l,line);updated++}}const ids=new Set(feed.data.map(x=>x.id));const absent=next.filter(p=>p.lines.some(l=>l.league==='NHL'&&l.team==='Tampa Bay Lightning')&&!ids.has(p.id||SAVED_NHL_PHOTO_IDS[p.name])).length;data=next;$('status').textContent='NHL data updated '+BoltWatchFeed.stamp(feed.updated)+(skipped?' · some statistics pending':'')+(absent?' · '+absent+' saved season record(s) absent from latest feed':'');if(updated)render();refreshOfficialLogs()}catch(e){$('status').textContent='Showing last available NHL statistics · refresh unavailable';console.warn('BoltWatch NHL refresh:',e?.message||e)}finally{if(manual){b.disabled=false;b.textContent='Refresh NHL stats'}}}

let affiliateLoading=false;
async function loadPublishedAffiliates(){
  if(affiliateLoading||!window.BoltWatchAffiliates)return;
  affiliateLoading=true;
  try{
    const j=await BoltWatchAffiliates.load(), next=JSON.parse(JSON.stringify(data)), stamps=[];
    let changed=false;
    for(const [code,lg,team] of [['SYR','AHL','Syracuse Crunch'],['ORL','ECHL','Orlando Solar Bears']]){
      const feed=j.teams?.[code]?.players;
      if(!Array.isArray(feed?.data)||feed.data.length<13)continue;
      let skipped=0;
      for(const x of feed.data){
        if(typeof x.name!=='string'||!x.name.trim()||!Number.isInteger(x.id)||!Number.isInteger(x.gp)||x.gp<0||x.gp>84||!['C','LW','RW','D','G','F'].includes(x.pos))continue;
        if(x.pos==='G'?(!Number.isInteger(x.w)||x.w<0||x.w>x.gp||x.sv!=null&&(!Number.isFinite(x.sv)||x.sv<0||x.sv>1)):(!Number.isInteger(x.g)||!Number.isInteger(x.a)||x.g<0||x.a<0))continue;
        const key=aliases[norm(x.name)]||norm(x.name);
        let p=next.find(y=>y.affiliateIds?.[code]===x.id)||next.find(y=>norm(y.name)===key);
        if(p&&(p.pos==='G')!==(x.pos==='G'))continue;
        let l=p?.lines.find(y=>y.league===lg&&y.team===team);
        if(l?.gp!=null&&x.gp<l.gp){skipped++;continue}
        if(!p){p={name:x.name,pos:x.pos,age:null,affiliate:true,lines:[]};next.push(p);changed=true}
        p.affiliateIds={...p.affiliateIds,[code]:x.id};
        const skey=[p.name,lg,team].join('|'), vals=x.pos==='G'?{agp:x.gp,so:x.so}:{agp:x.gp,sog:x.sog,shpct:x.shpct,pim:x.pim};
        const extra=LIVE_SUPPLEMENT[skey]??={};for(const [k,v] of Object.entries(vals)){if(Number.isFinite(v)&&advRecord(p,{league:lg,team})?.[k]==null){const rec={v,gp:x.gp,source:code==='SYR'?'ahl':'echl',date:'Published '+feed.updated};if(JSON.stringify(extra[k])!==JSON.stringify(rec)){extra[k]=rec;changed=true}}}
        const line={league:lg,team,gp:x.gp,g:x.pos==='G'?null:x.g,a:x.pos==='G'?null:x.a,pm:x.pos==='G'?null:livePlusMinus(x,l),w:x.w??null,gaa:x.gaa??null,sv:x.sv??null,source:'affiliateLive'};
        if(!l){p.lines.push(line);changed=true}
        else if(Object.keys(line).some(k=>l[k]!==line[k])){Object.assign(l,line);changed=true}
      }
      stamps.push(lg+' '+BoltWatchFeed.stamp(feed.updated)+(skipped?' (some statistics pending)':''));
    }
    if(stamps.length){data=next;const el=$('affiliate-status');el.hidden=false;el.textContent='Affiliate data updated · '+stamps.join(' · ');if(changed)render()}
  }catch(e){const el=$('affiliate-status');el.hidden=false;el.textContent='Showing last available affiliate statistics · refresh unavailable';console.warn('BoltWatch affiliate refresh:',e?.message||e)}finally{affiliateLoading=false}
}
async function refreshOfficialLogs(){
 if(!window.BoltWatchPerformance?.snapshot)return;
 try{const snapshot=await BoltWatchPerformance.snapshot();if(!snapshot?.players)return;let changed=false;
 for(const p of data){const id=p.id||SAVED_NHL_PHOTO_IDS[p.name];const e=snapshot.players[id];for(const l of p.lines){if(l.league!=='NHL'||l.team!=='Tampa Bay Lightning')continue;
 const key=[p.name,l.league,l.team].join('|'),values=BoltWatchPerformance.seasonMetrics(e,l,p.pos==='G'),next={};
 for(const [k,v] of Object.entries(values))next[k]={v,gp:l.gp,source:'officialLogs',date:'Game logs through '+(e.games.filter(g=>g.teamAbbrev==='TBL').map(g=>g.gameDate).sort().at(-1)||'latest available statistics')};
 if(JSON.stringify(LOG_SUPPLEMENT[key]||{})!==JSON.stringify(next)){LOG_SUPPLEMENT[key]=next;changed=true}
 }}if(changed)render()}catch{}
}
$('refresh').onclick=()=>loadPublishedNHL(true);render();document.documentElement.classList.add("js-ready");if(window.BoltWatchFeed){loadPublishedNHL();BoltWatchFeed.watch(loadPublishedNHL);loadPublishedAffiliates();BoltWatchFeed.watch(loadPublishedAffiliates);refreshOfficialLogs();BoltWatchFeed.watch(refreshOfficialLogs)}
