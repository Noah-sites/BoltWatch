/* Lazy opponent report using official game IDs and the existing prediction snapshot. */
(()=>{
 const $=id=>document.getElementById(id),root=$('scout-report'),out=$('scout-content');if(!root)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const finite=Number.isFinite,fmt=(v,d=2)=>finite(v)?v.toFixed(d):'—',pct=v=>finite(v)?(v*100).toFixed(1)+'%':'—',signed=v=>finite(v)?(v>0?'+':'')+v.toFixed(2):'—';
 let active=0,focus=null;
 $('scout-close').onclick=()=>{active++;root.hidden=true;if(focus?.isConnected)focus.focus()};
 $('schedule-body').addEventListener('click',async e=>{
  const btn=e.target.closest('[data-scout-game]');if(!btn)return;
  const id=Number(btn.dataset.scoutGame),seq=++active;focus=btn;root.hidden=false;out.textContent='Loading matchup report…';$('scout-title').textContent='Opponent scouting';root.scrollIntoView({block:'start'});
  const [nhl,pred]=await Promise.all([BoltWatchFeed.load().catch(()=>null),BoltWatchData.load('predictions.json',j=>j?.schema===1&&j.season===20262027&&Array.isArray(j.upcoming))]);
  if(seq!==active)return;
  const game=nhl?.schedule?.data?.find(g=>g.id===id);
  if(!game||!['FUT','PRE'].includes(game.state)||Date.parse(game.start)<=Date.now()){out.textContent='This game is no longer a verified upcoming matchup.';return}
  const forecast=pred?.upcoming?.find(g=>g.id===id&&g.start===game.start&&g.home===game.home),op=forecast?.opponent;
  $('scout-title').textContent='Lightning '+(game.home?'vs ':'at ')+game.opponent;
  const all=nhl.schedule.data.filter(g=>['OFF','FINAL'].includes(g.state)&&Number.isInteger(g.score)&&Number.isInteger(g.against));
  const h2h=all.filter(g=>g.opponent===game.opponent).slice(-5).reverse(),last=all.slice(-5),team=nhl.standings?.data;
  const stats=pred?.scouting?.teams,own=stats?.TBL,other=op&&stats?.[op];
  const record=r=>r&&Number.isInteger(r.gp)?r.w+'-'+r.l+'-'+r.otl:'—';
  const rate=(r,k)=>r?.gp>0&&finite(r[k])?fmt(r[k]/r.gp):'—';
  const metricRows=[['Record',record(own||team),record(other)],['Goals / game',rate(own||team,'gf'),rate(other,'gf')],['Goals against / game',rate(own||team,'ga'),rate(other,'ga')],['xG differential / game',fmt(own?.xgd),fmt(other?.xgd)],['Power play',pct(own?.pp),pct(other?.pp)],['Penalty kill',pct(own?.pk),pct(other?.pk)],['Last 5 goal differential',fmt(own?.recent??(last.length?last.reduce((s,g)=>s+g.score-g.against,0)/last.length:null)),fmt(other?.recent)]];
  const table='<table class="scout-compare"><thead><tr><th scope="col">Metric</th><th scope="col">TBL</th><th scope="col">'+esc(op||game.opponent)+'</th></tr></thead><tbody>'+metricRows.map(row=>'<tr><th scope="row">'+esc(row[0])+'</th><td>'+esc(row[1])+'</td><td>'+esc(row[2])+'</td></tr>').join('')+'</tbody></table>';
  const prob=forecast?.probability,inputs=forecast?.inputs;
  const rest=nhl.schedule.data.filter(g=>g.id!==id&&Date.parse(g.start)<Date.parse(game.start)&&g.state!=='CNCL'&&g.state!=='PPD').sort((a,b)=>a.start.localeCompare(b.start)).at(-1);
  const back=rest?Math.round((Date.parse(game.date+'T12:00Z')-Date.parse(rest.date+'T12:00Z'))/86400000)===1:null;
  out.innerHTML='<p>'+esc(new Date(game.start).toLocaleString('en-US',{timeZone:'America/New_York'}))+' ET · '+(game.home?'Home':'Away')+'</p>'+(finite(prob)?'<div class="pred-stat"><div><small>Lightning win probability</small><strong>'+pct(prob)+'</strong></div><div><small>Opponent win probability</small><strong>'+pct(1-prob)+'</strong></div><div><small>Scheduled back-to-back</small><strong>'+(back===null?'—':back?'Yes':'No')+'</strong></div></div><p>Existing forecast · '+esc(pred.fetched)+' · no lineup adjustment.</p>':'<p>Matching forecast unavailable.</p>')+table+
   (inputs?'<p>Prediction model inputs (Tampa advantage; shrunk recent samples): goal differential '+signed(inputs.goalDiff)+' · xG differential '+signed(inputs.xgDiff)+' · recent goal differential '+signed(inputs.recentDiff)+'.</p>':'')+
   '<p>Season team comparison: '+esc(pred?.scouting?.updated||'opponent team snapshot not yet available')+'. Dashes indicate missing or unverified metrics.</p><h3>Head-to-head this season</h3><p>'+(h2h.length?h2h.map(g=>esc(g.date+' · '+(g.score>g.against?'W':g.result_type==='OT'||g.result_type==='SO'?'OT/SO loss':'L')+' '+g.score+'–'+g.against)).join(' · '):'No completed meetings in the current schedule.')+'</p><h3>Lineups and injuries</h3><p><a href="lines.html">Lightning line combinations</a> · <a href="injuries.html">Lightning injury report</a> · <a href="https://www.nhl.com/gamecenter/'+id+'" target="_blank" rel="noopener">Official matchup and team updates</a>. Opponent projected lines and injuries are not independently verified; no players are invented or listed as confirmed.</p><p>Sources: official NHL schedule and standings, MoneyPuck team xG, and BoltWatch forecasts. <a href="predictions.html">Prediction methodology</a>.</p>';
 });
})();
