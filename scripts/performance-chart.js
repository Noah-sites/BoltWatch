/* BoltWatch player performance — no simulated game statistics. */
window.BoltWatchPerformance = (() => {
  const SEASON = 20262027;
  const remote = 'https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/game-logs.json';
  let cached = null, pending = null, fetchedAt = 0;
  const escape = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const minute = s => typeof s === 'string' && /^\d+:\d{2}$/.test(s) ? Number(s.split(':')[0])+Number(s.split(':')[1])/60 : null;
  const saves = g => finite(g.saves) ? g.saves : finite(g.shotsAgainst)&&finite(g.goalsAgainst)&&g.shotsAgainst>=g.goalsAgainst ? g.shotsAgainst-g.goalsAgainst : null;
  const skaters = [
    ['points','Points',g=>finite(g.goals)&&finite(g.assists)?g.goals+g.assists:null],
    ['shots','Shots',g=>g.shots],['toi','TOI',g=>minute(g.toi)],['plusMinus','+/−',g=>g.plusMinus],
    ['goals','Goals',g=>g.goals],['assists','Assists',g=>g.assists],
    ['powerPlayPoints','PP points',g=>g.powerPlayPoints],['pim','PIM',g=>g.pim],['shifts','Shifts',g=>g.shifts]
  ];
  const goalies = [
    ['saves','Saves',saves],['savePctg','SV%',g=>finite(g.savePctg)?g.savePctg*100:null],
    ['goalsAgainst','GA',g=>g.goalsAgainst],['shotsAgainst','SA',g=>g.shotsAgainst],['toi','TOI',g=>minute(g.toi)]
  ];
  async function fetchJSON(url) {
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
    try {const r=await fetch(url,{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('Unavailable');return await r.json()}
    finally{clearTimeout(timer)}
  }
  async function snapshot(){
    if(cached&&Date.now()-fetchedAt<300000)return cached;
    if(pending)return pending;
    pending=(async()=>{
      for(const url of [remote,'data/game-logs.json']){
        try{const j=await fetchJSON(url);if(j.schema===1&&j.season===SEASON&&j.players&&typeof j.players==='object'){cached=j;fetchedAt=Date.now();return j}}catch{}
      }
      return cached;
    })();
    try{return await pending}finally{pending=null}
  }
  async function playerLog(id){
    const s=await snapshot(), entry=s?.players?.[id];
    if(Array.isArray(entry?.games))return entry;
    // Same official source, used only if the repository hasn't published a log.
    const j=await fetchJSON('https://api-web.nhle.com/v1/player/'+id+'/game-log/'+SEASON+'/2');
    if(!Array.isArray(j.gameLog))throw Error('No game log');
    return {games:j.gameLog,updated:new Date().toISOString()};
  }
  const niceDate = d=>{const t=new Date(d+'T12:00:00Z');return Number.isNaN(+t)?d:t.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})};
  const format=(v,key)=>!finite(v)?'—':key==='toi'?Math.floor(v+1e-8)+':'+String(Math.round((v-Math.floor(v+1e-8))*60)).padStart(2,'0'):key==='savePctg'?v.toFixed(1)+'%':Number.isInteger(v)?String(v):v.toFixed(1);
  function mount(root,player,id){
    if(!root)return;
    root.innerHTML='<div class="perf-heading"><h3>Recent performance</h3><span>2026–27 · Regular season</span></div><p class="perf-status" role="status">Loading official game logs…</p>';
    if(!Number.isInteger(id)||id<8000000||!player.lines?.some(l=>l.league==='NHL')){
      root.querySelector('.perf-status').textContent='Game-by-game data is not available for this league yet.';return;
    }
    const metrics=player.pos==='G'?goalies:skaters;
    let selected=metrics[0][0],range=10,all=[],stamp='',chosen=null;
    const paint=()=>{
      if(!root.isConnected)return;
      const [key,label,get]=metrics.find(m=>m[0]===selected);
      const games=all.slice(range===0?0:-range);
      const vs=games.map(get),usable=vs.filter(finite);
      const sum=usable.reduce((a,b)=>a+b,0);
      const avg=usable.length?sum/usable.length:null;
      const isPct=key==='savePctg', isTime=key==='toi', isPoints=key==='points';
      const meaningfulTotal=!isPct&&!isTime;
      const total=meaningfulTotal&&usable.length===games.length?format(sum,key):'—';
      const positive=usable.filter(v=>v>0).length;
      const stats=isPoints?[[total,'POINTS'],[avg==null?'—':avg.toFixed(2),'PTS/GP'],[usable.length===games.length?positive+'/'+games.length:'—','GAMES WITH POINTS']]:
        isPct?[[avg==null?'—':avg.toFixed(1)+'%','AVG GAME SV%'],[usable.length+'/'+games.length,'GAMES WITH DATA'],[usable.length?format(Math.max(...usable),key):'—','BEST GAME']]:
        [[meaningfulTotal?total:format(avg,key),meaningfulTotal?label.toUpperCase():'AVG TOI'],[avg==null?'—':isTime?format(avg,key):avg.toFixed(2),isTime?'AVG / GAME':'AVG / GAME'],[usable.length?format(Math.max(...usable),key):'—','BEST GAME']];
      const min=Math.min(0,...usable),max=Math.max(1,...usable);
      const step=isPct?25:Math.max(1,Math.ceil((max-min)/4));
      const hi=isPct?100:Math.max(step,Math.ceil(max/step)*step),lo=Math.floor(min/step)*step;
      const span=hi-lo, y=v=>100-(v-lo)*100/span, zero=y(0);
      const ticks=[];for(let t=lo;t<=hi+1e-6;t+=step)ticks.push(t);
      const selectedGame=games.find(g=>g.gameId===chosen)??games[games.length-1];
      const val=selectedGame?get(selectedGame):null;
      const detail=selectedGame?(niceDate(selectedGame.gameDate)+' · '+(['R','A'].includes(selectedGame.homeRoadFlag)?'@ ':'vs ')+(selectedGame.opponentAbbrev||'—')+(selectedGame.teamAbbrev?' · '+selectedGame.teamAbbrev:'')+(selectedGame.decision?' · '+selectedGame.decision:'')+' · '+label+' '+format(val,key)+(isPoints?' ('+format(selectedGame.goals,'goals')+' G, '+format(selectedGame.assists,'assists')+' A)':'')):'Select a game';
      root.innerHTML='<div class="perf-heading"><h3>Recent performance</h3><span>2026–27 · Regular season</span></div>'+
        '<div class="perf-controls"><div class="perf-metrics" role="group" aria-label="Statistic">'+metrics.map(([k,l])=>'<button type="button" data-perf-metric="'+k+'" aria-pressed="'+(k===key)+'">'+escape(l)+'</button>').join('')+'</div><select aria-label="Game range" class="perf-range">'+[[5,'Last 5'],[10,'Last 10'],[20,'Last 20'],[0,'Full season']].map(([n,l])=>'<option value="'+n+'"'+(n===range?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
        '<div class="perf-kpis">'+stats.map(([v,l])=>'<div><strong>'+escape(v)+'</strong><small>'+escape(l)+'</small></div>').join('')+'</div>'+
        (!usable.length?'<p class="perf-status">This statistic is unavailable in the selected games.</p>':
        '<div class="perf-plot-wrap"><div class="perf-axis">'+ticks.map(t=>'<span style="top:'+y(t)+'%">'+escape(isPct?t+'%':t)+'</span>').join('')+'</div><div class="perf-scroll"><div class="perf-plot" style="--game-count:'+games.length+'"><div class="perf-grid">'+ticks.map(t=>'<i style="top:'+y(t)+'%"></i>').join('')+(avg==null?'':'<i class="perf-average" style="top:'+y(avg)+'%"><span>'+escape(isTime?format(avg,key):avg.toFixed(1))+' AVG</span></i>')+'</div><div class="perf-bars">'+games.map((g,i)=>{
          const v=vs[i],ok=finite(v),isSelected=selectedGame===g, top=ok?Math.min(y(v),zero):zero, height=ok?Math.abs(y(v)-zero):0;
          const tip=niceDate(g.gameDate)+' '+(['R','A'].includes(g.homeRoadFlag)?'@ ':'vs ')+(g.opponentAbbrev||'—')+': '+format(v,key);
          return '<button type="button" class="perf-game'+(isSelected?' selected':'')+'" data-perf-game="'+Number(g.gameId)+'" title="'+escape(tip)+'" aria-label="'+escape(tip)+'" aria-pressed="'+isSelected+'"><span class="perf-barspace">'+(ok?'<span class="perf-column'+(v<0?' negative':'')+'" style="top:'+top+'%;height:'+height+'%">'+(isPoints&&v>0?'<i class="perf-assists" style="height:'+100*g.assists/v+'%"></i><i class="perf-goals" style="height:'+100*g.goals/v+'%"></i>':'')+'</span><span class="perf-value" style="top:'+Math.max(0,top-8)+'%">'+escape(format(v,key))+'</span>':'<span class="perf-value" style="top:82%">—</span>')+'</span><span class="perf-opponent">'+escape(g.opponentAbbrev||'—')+'</span></button>';
        }).join('')+'</div></div></div></div>')+
        '<div class="perf-legend">'+(isPoints?'<span><i class="goals"></i> Goals</span><span><i class="assists"></i> Assists</span>':'<span><i class="goals"></i> '+escape(label)+'</span>')+'<span><i class="average"></i> Average</span></div>'+
        '<div class="perf-game-detail" aria-live="polite">'+escape(detail)+(selectedGame?.gameId?' · <a href="https://www.nhl.com/gamecenter/'+Number(selectedGame.gameId)+'" target="_blank" rel="noopener">GameCenter</a>':'')+'</div>'+
        '<p class="perf-source">Official NHL game logs · '+games.length+' games shown'+(stamp?' · Updated '+escape(stamp):'')+' · Missing values shown as —</p>';
      root.querySelectorAll('[data-perf-metric]').forEach(b=>b.onclick=()=>{selected=b.dataset.perfMetric;paint()});
      root.querySelector('.perf-range').onchange=e=>{range=Number(e.target.value);chosen=null;paint()};
      root.querySelectorAll('[data-perf-game]').forEach(b=>b.onclick=()=>{chosen=Number(b.dataset.perfGame);const scroll=root.querySelector('.perf-scroll')?.scrollLeft||0;paint();if(root.querySelector('.perf-scroll'))root.querySelector('.perf-scroll').scrollLeft=scroll;});
    };
    playerLog(id).then(entry=>{
      if(!root.isConnected)return;
      all=entry.games.filter(g=>g&&Number.isInteger(g.gameId)&&typeof g.gameDate==='string').sort((a,b)=>a.gameDate.localeCompare(b.gameDate)||a.gameId-b.gameId);
      // Show all actual NHL games for the season; team abbreviation appears in details.
      if(!all.length){root.querySelector('.perf-status').textContent='No NHL regular-season games recorded yet.';return}
      const date=new Date(entry.updated);stamp=Number.isFinite(+date)?date.toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET':'';
      paint();
    }).catch(()=>{if(root.isConnected)root.querySelector('.perf-status').textContent='Official game logs are temporarily unavailable. No estimated data is displayed.'});
  }
  // Use only a complete, matching Tampa Bay season stint; never estimate missing fields.
  function seasonMetrics(entry,line,goalie=false){
    if(!Array.isArray(entry?.games)||line?.league!=='NHL'||line.team!=='Tampa Bay Lightning'||!Number.isInteger(line.gp)||line.gp<=0)return {};
    const games=entry.games.filter(g=>g.teamAbbrev==='TBL');
    if(games.length!==line.gp||new Set(games.map(g=>g.gameId)).size!==games.length||games.some(g=>!Number.isInteger(g.gameId)))return {};
    const sum=k=>games.every(g=>Number.isInteger(g[k])&&g[k]>=0)?games.reduce((a,g)=>a+g[k],0):null;
    const out={};
    if(!goalie){
      const goals=sum('goals'),assists=sum('assists');if(goals!==line.g||assists!==line.a)return {};
      const shots=sum('shots'),pim=sum('pim'),toi=games.map(g=>minute(g.toi));
      if(shots!==null){out.sog=shots;if(shots>0&&goals<=shots)out.shpct=100*goals/shots}
      if(pim!==null)out.pim=pim;
      if(toi.every(v=>finite(v)&&v>=0&&v<=65))out.toi=Math.round(60*toi.reduce((a,b)=>a+b,0)/games.length);
    }
    return out;
  }
  return {mount,snapshot,seasonMetrics};
})();