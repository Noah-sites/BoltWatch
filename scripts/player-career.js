function bwCardHistory(root,p){
 if(!root)return;
 const id=Number(p.id||SAVED_NHL_PHOTO_IDS[p.name]||0),goalie=p.pos==='G';
 const unavailable=async()=>{
  if(!root.isConnected)return;
  const line=bwCardLine(p),source=line?SOURCES[line.source]||line.source:'';
  const link=id>=8000000?' · <a href="https://www.nhl.com/player/'+id+'" target="_blank" rel="noopener">NHL career stats</a>':'';
  const summary=line?'<table class="bwpc-history-table"><tbody>'+(goalie?[['Games played',line.gp],['Save %',bwCardNumber('sv',line.sv)],['Wins',line.w],['GAA',bwCardNumber('gaa',line.gaa)]]:[['Games played',line.gp],['Points',pts(line)],['Goals',line.g],['Assists',line.a]]).map(([k,v])=>'<tr><th scope="row">'+esc(k)+'</th><td>'+esc(fmt(v))+'</td></tr>').join('')+'</tbody></table>':'';
  root.innerHTML='<h3>Season summary</h3><p class="bwpc-caption">'+esc(line?.league||'')+' · Current season · Career statistics unavailable'+link+'</p>'+summary+'<p class="bwpc-caption">'+esc(source)+'</p>';
  if(!window.BoltWatchPerformance||!Number.isInteger(id)||id<8000000||!p.lines.some(l=>l.league==='NHL'))return;
  try{
   const snap=await window.BoltWatchPerformance.snapshot();
   if(!root.isConnected)return;
   const entry=snap?.players?.[id];
   const games=(Array.isArray(entry?.games)?entry.games:[]).filter(g=>typeof g.gameDate==='string'&&Number.isInteger(g.gameId)).sort((a,b)=>a.gameDate.localeCompare(b.gameDate)||a.gameId-b.gameId).slice(-10);
   if(!games.length)return;
   const values=games.map(g=>goalie?(Number.isFinite(g.savePctg)?g.savePctg*100:null):(Number.isFinite(g.goals)&&Number.isFinite(g.assists)?g.goals+g.assists:null));
   if(!values.some(Number.isFinite))return;
   const hi=goalie?100:Math.max(1,...values.filter(Number.isFinite)),width=258/games.length,yy=v=>120-v/hi*92;
   const bars=values.map((v,i)=>Number.isFinite(v)?'<rect x="'+(37+i*width+width*.15)+'" y="'+yy(v)+'" width="'+width*.7+'" height="'+Math.max(1,120-yy(v))+'" rx="2" fill="var(--bw-chart-primary)"><title>'+esc(games[i].gameDate+' · '+(goalie?v.toFixed(1)+'%':v+' points'))+'</title></rect>':'').join('');
   root.innerHTML='<h3>Recent form</h3><p class="bwpc-caption">'+(goalie?'Save percentage':'Points per game')+' · Last '+games.length+' NHL games</p><svg class="bwpc-history-svg" viewBox="0 0 320 148" role="img" aria-label="Recent game performance">'+[0,.5,1].map(f=>'<line x1="37" x2="295" y1="'+yy(hi*f)+'" y2="'+yy(hi*f)+'" stroke="var(--line)"/><text x="32" y="'+(yy(hi*f)+3)+'" text-anchor="end" font-size="9" fill="var(--muted)">'+(goalie?Math.round(hi*f)+'%':Number((hi*f).toFixed(1)))+'</text>').join('')+bars+'<text x="37" y="137" font-size="9" fill="var(--muted)">Older</text><text x="295" y="137" text-anchor="end" font-size="9" fill="var(--muted)">Latest</text></svg><p class="bwpc-caption">Official NHL game logs · Career statistics unavailable'+link+'</p>'+summary;
  }catch{}
 };
 if(!Number.isInteger(id)||id<8000000||!p.lines.some(l=>l.league==='NHL')){unavailable();return}
 // Use the published career snapshot; the NHL landing API blocks some browsers.
 bwCareerLoad().then(doc=>{
  const entry=Object.values(doc?.players||{}).find(x=>x.id===id);
  if(!entry)throw Error('Career snapshot unavailable');
  const j={seasonTotals:(entry.rows||[]).map(r=>({...r,leagueAbbrev:r.league,gameTypeId:r.type,teamName:r.team?{default:r.team}:null}))};
  if(!root.isConnected)return;
  const seasons=new Map();
  for(const s of Array.isArray(j.seasonTotals)?j.seasonTotals:[]){
   if(s.leagueAbbrev!=='NHL'||s.gameTypeId!==2||!Number.isInteger(s.season)||!Number.isInteger(s.gamesPlayed)||s.gamesPlayed<=0)continue;
   const group=seasons.get(s.season)||[];group.push(s);seasons.set(s.season,group);
  }
  const values=[...seasons].sort((a,b)=>a[0]-b[0]).flatMap(([season,group])=>{
   // Do not average multiple goalie stints or double count totals.
   const total=group.filter(s=>!s.teamName||/^(?:tot(?:al)?|all teams|\d+ teams|\d+tm)$/i.test(s.teamName?.default||''));
   if(total.length>1||(!total.length&&new Set(group.map(s=>s.teamName?.default)).size!==group.length))return [];
   const g=total.length?[total[0]]:group;
   if(goalie&&g.length!==1)return [];
   const gp=g.reduce((n,s)=>n+s.gamesPlayed,0),sum=k=>g.every(s=>Number.isFinite(s[k]))?g.reduce((n,s)=>n+s[k],0):null;
   const points=sum('points'),goals=sum('goals'),sv=g[0].savePctg;
   const v=goalie?(Number.isFinite(sv)?sv*100:null):(points===null?null:points/gp),v2=goalie?null:goals===null?null:goals/gp;
   return Number.isFinite(v)?[{label:String(season).slice(2,4)+'–'+String(season).slice(6,8),gp,v,v2}]:[];
  }).slice(-5);
  if(!values.length){unavailable();return}
  const hi=goalie?100:Math.max(1,Math.ceil(Math.max(...values.map(x=>x.v))*2)/2),xx=i=>values.length===1?166:37+i*258/(values.length-1),yy=v=>124-v/hi*99;
  const path=k=>values.map((x,i)=>Number.isFinite(x[k])?xx(i)+','+yy(x[k]):null).every(Boolean)?'<polyline points="'+values.map((x,i)=>xx(i)+','+yy(x[k])).join(' ')+'" fill="none" stroke="'+(k==='v'?'var(--bw-chart-primary)':'var(--career-goals, #559c98)')+'" stroke-width="2.8"/>':'';
  root.innerHTML='<h3>Season trends</h3><p class="bwpc-caption">'+(goalie?'NHL save percentage':'NHL points and goals per game')+' · up to 5 regular seasons</p><svg class="bwpc-history-svg" viewBox="0 0 320 154" role="img" aria-label="Season performance trend">'+[0,0.25,0.5,0.75,1].map(f=>'<line x1="37" x2="295" y1="'+yy(hi*f)+'" y2="'+yy(hi*f)+'" stroke="var(--line)"/><text x="32" y="'+(yy(hi*f)+3)+'" text-anchor="end" font-size="9" fill="var(--muted)">'+(goalie?Math.round(hi*f)+'%':(hi*f).toFixed(2))+'</text>').join('')+path('v')+(!goalie?path('v2'):'')+values.map((x,i)=>'<circle cx="'+xx(i)+'" cy="'+yy(x.v)+'" r="3" fill="var(--bw-chart-primary)"/>'+(!goalie&&Number.isFinite(x.v2)?'<circle cx="'+xx(i)+'" cy="'+yy(x.v2)+'" r="3" fill="var(--career-goals, #559c98)"/>':'')+'<text x="'+xx(i)+'" y="143" text-anchor="middle" font-size="9" fill="var(--muted)">'+esc(x.label)+'</text>').join('')+'</svg><table class="bwpc-history-table"><thead><tr><th>Season</th><th>GP</th><th>'+(goalie?'SV%':'P/GP')+'</th>'+(!goalie?'<th>G/GP</th>':'')+'</tr></thead><tbody>'+values.map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+x.gp+'</td><td>'+x.v.toFixed(goalie?1:2)+(goalie?'%':'')+'</td>'+(!goalie?'<td>'+(Number.isFinite(x.v2)?x.v2.toFixed(2):'—')+'</td>':'')+'</tr>').join('')+'</tbody></table><p class="bwpc-caption">Blue: '+(goalie?'SV%':'P/GP · Teal: G/GP')+' · <a href="https://www.nhl.com/player/'+id+'" target="_blank" rel="noopener">Official NHL</a>. Current season may be partial.</p>';
 }).catch(unavailable);
}


/* Tabbed player profile: keep original chart and stat nodes, mount charts only on demand. */

let bwCareerCache=null,bwCareerPending=null;
function bwCareerLoad(){
 if(bwCareerCache&&Date.now()-bwCareerCache.time<300000)return Promise.resolve(bwCareerCache.data);
 if(bwCareerPending)return bwCareerPending;
 bwCareerPending=(async()=>{
  const j = await bwFetchPlayerData('player-careers.json', j => j.schema===1&&j.season===20262027&&j.players&&typeof j.players==='object');
  if (j) { bwCareerCache={data:j,time:Date.now()}; return j; }
  return bwCareerCache?.data||null;
 })().finally(()=>{bwCareerPending=null});return bwCareerPending;
}
function bwCareerRows(p,entry,type){
 const rows=(entry?.rows||[]).filter(r=>r.type===type&&Number.isInteger(r.season)&&Number.isInteger(r.gamesPlayed)&&r.league).map(r=>({...r}));
 if(type===2){
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  for(const l of p.lines||[]){
   if(!Number.isInteger(l.gp))continue;
   const same=rows.filter(r=>r.season===20262027&&norm(r.league)===norm(l.league));
   const match=same.find(r=>norm(r.team)===norm(l.team));
   const live={season:20262027,type:2,league:l.league,team:l.team,gamesPlayed:l.gp,goals:l.g,assists:l.a,points:Number.isFinite(l.g)&&Number.isFinite(l.a)?l.g+l.a:null,plusMinus:l.pm,wins:l.w,goalsAgainstAvg:l.gaa,savePctg:l.sv,source:'BoltWatch'};
   if(match&&l.gp>match.gamesPlayed){
    // Do not retain shot/TOI totals from an older sample alongside newer GP.
    Object.assign(match,live,{pim:null,powerPlayGoals:null,powerPlayPoints:null,shorthandedGoals:null,shorthandedPoints:null,gameWinningGoals:null,otGoals:null,shots:null,shootingPctg:null,avgToi:null,faceoffWinningPctg:null,shutouts:null});
   }else if(!same.length)rows.push(live);
  }
 }
 return rows.sort((a,b)=>b.season-a.season||String(a.league).localeCompare(String(b.league))||String(a.team).localeCompare(String(b.team)));
}
function bwCareerSeason(v){return String(v).slice(0,4)+'–'+String(v).slice(-2)}
function bwCareerValue(r,k){
 const v=r?.[k];
 if(k==='points'&&!Number.isFinite(v)&&Number.isFinite(r?.goals)&&Number.isFinite(r?.assists))return String(r.goals+r.assists);
 if(k==='ppg')return Number.isFinite(r?.gamesPlayed)&&r.gamesPlayed>0&&Number.isFinite(r?.points)?(r.points/r.gamesPlayed).toFixed(2):'—';
 if(!Number.isFinite(v))return '—';
 if(k==='savePctg')return v>=0&&v<=1?(100*v).toFixed(1)+'%':'—';
 if(k==='goalsAgainstAvg')return v.toFixed(2);
 if(k==='plusMinus')return v>0?'+'+v:String(v);
 return String(v);
}
function bwCareerTable(rows,goalie,totals){
 const cols=goalie?[['GP','gamesPlayed'],['GS','gamesStarted'],['W','wins'],['L','losses'],['OTL','otLosses'],['GAA','goalsAgainstAvg'],['SV%','savePctg'],['SO','shutouts']]:[['GP','gamesPlayed'],['G','goals'],['A','assists'],['PTS','points'],['P/GP','ppg'],['+/-','plusMinus'],['PIM','pim'],['PPG','powerPlayGoals']];
 if(!rows.length)return '<p class="bwcareer-empty">No '+(goalie?'goaltending':'player')+' statistics available for this selection.</p>';
 const group=new Map();
 for(const r of rows){const k=r.league;if(!group.has(k))group.set(k,[]);group.get(k).push(r)}
 const sumKeys=goalie?['gamesPlayed','gamesStarted','wins','losses','otLosses','shutouts']:['gamesPlayed','goals','assists','points','plusMinus','pim','powerPlayGoals'];
 const totalsFor=rs=>{
  const seasons=new Map();
  for(const r of rs){const group=seasons.get(r.season)||[];group.push(r);seasons.set(r.season,group)}
  const use=[];
  for(const g of seasons.values()){
   const total=g.filter(r=>!r.team||/^(?:tot(?:al)?|all teams|\d+ teams|\d+tm)$/i.test(r.team));
   if(total.length===1&&g.length>1)use.push(total[0]);else if(total.length>1||new Set(g.map(r=>r.team)).size!==g.length)return null;else use.push(...g);
  }
  const t={};for(const k of sumKeys)if(use.every(r=>Number.isFinite(r[k])))t[k]=use.reduce((n,r)=>n+r[k],0);
  if(goalie&&use.every(r=>Number.isFinite(r.shotsAgainst)&&Number.isFinite(r.saves))){const sa=use.reduce((n,r)=>n+r.shotsAgainst,0);if(sa>0)t.savePctg=use.reduce((n,r)=>n+r.saves,0)/sa}
  return t;
 };
 const cells=r=>cols.map(([label,key])=>'<td'+(key==='points'||key==='savePctg'?' class="bwcareer-key"':'')+'>'+esc(bwCareerValue(r,key))+'</td>').join('');
 const leagueRows=[...group].sort((a,b)=>a[0]==='NHL'?-1:b[0]==='NHL'?1:a[0].localeCompare(b[0])).map(([league,rs])=>{
  const official=league==='NHL'&&totals&&Number.isFinite(totals.gamesPlayed),v=official?totals:totalsFor(rs);
  return v&&Number.isFinite(v.gamesPlayed)?'<tr><th scope="row" colspan="3">'+esc(league)+(official?' career':' listed totals')+'</th>'+cells(v)+'</tr>':'';
 }).join('');
 return '<div class="bwcareer-scroll"><table class="bwcareer-table"><thead><tr><th scope="col">Season</th><th scope="col">Team</th><th scope="col">League</th>'+cols.map(([label])=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr'+(r.season===20262027?' class="bwcareer-current"':'')+'><td>'+bwCareerSeason(r.season)+'</td><td>'+esc(r.team||'Total')+'</td><td>'+esc(r.league)+'</td>'+cells(r)+'</tr>').join('')+'</tbody>'+(leagueRows?'<tfoot>'+leagueRows+'</tfoot>':'')+'</table></div>';
}
function bwCareerMount(root,p){
 if(!root)return;
 root.innerHTML='<div class="bwcareer-title"><h3>Career statistics</h3><div class="bwcareer-switch" role="group" aria-label="Season type"><button type="button" data-career-type="2" aria-pressed="true">Regular season</button><button type="button" data-career-type="3" aria-pressed="false">Playoffs</button></div></div><div class="bwcareer-content"><p class="bwcareer-empty">Loading career statistics…</p></div><p class="bwcareer-source"></p>';
 let type=2,entry=null,loading=true;
 const paint=()=>{
  if(!root.isConnected)return;
  const rows=bwCareerRows(p,entry,type);
  root.querySelector('.bwcareer-content').innerHTML=bwCareerTable(rows,p.pos==='G',entry?.nhlTotals?.[type===2?'regularSeason':'playoffs']);
  root.querySelector('.bwcareer-source').innerHTML=(entry?'Source: <a href="https://www.nhl.com/player/'+Number(entry.id)+'" target="_blank" rel="noopener">NHL player statistics</a> · Updated '+esc(String(entry.updated||'').slice(0,10))+(rows.some(r=>r.source==='BoltWatch')?' · Current-season affiliate statistics: BoltWatch':'')+'. Historical league coverage varies.':'Current-season statistics only. Career history not available.')+' · Missing statistics: —.';
  for(const b of root.querySelectorAll('[data-career-type]'))b.setAttribute('aria-pressed',String(Number(b.dataset.careerType)===type));
 };
 root.querySelector('.bwcareer-switch').addEventListener('click',e=>{const b=e.target.closest('[data-career-type]');if(!b)return;type=Number(b.dataset.careerType);if(!loading)paint();else for(const x of root.querySelectorAll('[data-career-type]'))x.setAttribute('aria-pressed',String(x===b))});
 bwCareerLoad().then(j=>{entry=j?.players?.[p.name]||null;loading=false;paint()}).catch(()=>{loading=false;paint()});
}
