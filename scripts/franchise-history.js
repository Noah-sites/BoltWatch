/* Completed historical seasons, lazy-loaded separately from the archive index. */
(()=>{
 const root=document.getElementById('franchise-history'),out=document.getElementById('franchise-content');if(!root)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const label=y=>y+'–'+String(y+1).slice(-2),rate=(a,b)=>b>0&&Number.isFinite(a)?(a/b).toFixed(2):'—';
 const table=(headers,rows)=>'<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const valid=j=>j?.schema===1&&Array.isArray(j.seasons)&&j.seasons.length&&j.leaders&&Array.isArray(j.alumni);
 let doc=null,busy=false,seq=0;
 async function render(){
  if(!root.open||busy||doc)return;busy=true;out.textContent='Loading verified franchise archive…';
  try{
   doc=await BoltWatchData.load('franchise-history.json',valid,{localFirst:true});
   if(!doc){out.innerHTML='<p>Historical archive is not yet published. <a href="https://records.nhl.com/tbl">Official NHL franchise records</a>.</p>';return}
   const years=doc.seasons.slice().sort((a,b)=>b.year-a.year);
   out.innerHTML='<p>'+years.length+' of '+doc.expected+' completed playing seasons verified · '+esc(doc.updated)+' · 2004–05 was cancelled by the lockout. Current season is available in Roster Stats and Schedule.</p><div class="franchise-controls"><label>Season <select id="franchise-year">'+years.map(s=>'<option value="'+s.year+'">'+label(s.year)+'</option>').join('')+'</select></label><label>View <select id="franchise-mode"><option value="roster">Skaters</option><option value="goalies">Goalies</option><option value="games">Game results</option></select></label></div><div id="franchise-season"></div><details><summary>Season results and historical analytics</summary>'+table(['Season','GP','W','L','T','OTL','PTS','GF/GP','GA/GP','Playoff W–L'],years.map(s=>[label(s.year),s.gp,s.w,s.l,s.t,s.otl,s.pts,rate(s.gf,s.gp),rate(s.ga,s.gp),s.postGP?s.postW+'–'+(s.postGP-s.postW):'—']))+'</details><details><summary>Franchise leaders and alumni</summary><p>Regular-season totals for the '+years.length+' covered seasons only. Active players may be included; current-season statistics are excluded.</p><label>Leaderboard <select id="franchise-leader"><option value="points">Points</option><option value="goals">Goals</option><option value="assists">Assists</option><option value="games">Skater games</option><option value="wins">Goalie wins</option></select></label><div id="franchise-leaders"></div><label>Find a historical player <input id="franchise-search" type="search" placeholder="Name"></label><div id="franchise-alumni"></div></details><h3>Franchise milestones</h3><p>Inaugural season: 1992–93 · Stanley Cup championships: 2003–04, 2019–20 and 2020–21. <a href="https://records.nhl.com/tbl">Official franchise records</a>.</p>';
   const $=id=>document.getElementById(id),year=$('franchise-year'),mode=$('franchise-mode'),target=$('franchise-season');
   let season=null;
   function paint(){
    if(!season)return;const s=season.summary;
    let rows,head;
    if(mode.value==='games'){head=['Date','Opponent','Venue','Type','Score'];rows=season.games.map(g=>[g[1],g[4],g[3]?'Home':'Away',g[2]===3?'Playoffs':'Regular',g[5]+'–'+g[6]])}
    else if(mode.value==='goalies'){head=['Player','GP','Wins','SV%','GAA'];rows=season.players.filter(p=>p.pos==='G').sort((a,b)=>b.w-a.w).map(p=>[p.name,p.gp,p.w,Number.isFinite(p.sv)?(100*p.sv).toFixed(1)+'%':'—',Number.isFinite(p.gaa)?p.gaa.toFixed(2):'—'])}
    else{head=['Player','Pos','GP','G','A','PTS'];rows=season.players.filter(p=>p.pos!=='G').sort((a,b)=>(b.g+b.a)-(a.g+a.a)||b.g-a.g||a.name.localeCompare(b.name)).map(p=>[p.name,p.pos,p.gp,p.g,p.a,p.g+p.a])}
    target.innerHTML='<p>'+label(s.year)+' · '+s.w+' W · '+s.l+' L · '+s.t+' T · '+s.otl+' OTL · '+s.pts+' points</p>'+table(head,rows);
   }
   async function change(){const y=Number(year.value),n=++seq;season=null;target.textContent='Loading season…';const j=await BoltWatchData.load('history-'+y+'.json',j=>j?.schema===1&&j.year===y&&j.summary?.year===y&&Array.isArray(j.players)&&Array.isArray(j.games),{localFirst:true});if(n!==seq)return;if(!j){target.textContent='Verified season data unavailable.';return}season=j;paint()}
   year.onchange=change;mode.onchange=paint;
   const leaderboard=()=>{const key=$('franchise-leader').value,rows=doc.leaders[key]||[];$('franchise-leaders').innerHTML=table(['Player','Total','Seasons'],rows.map(p=>[p.name,key==='points'?p.g+p.a:key==='goals'?p.g:key==='assists'?p.a:key==='games'?p.gp:p.w,p.seasons]))};
   const alumni=()=>{const q=$('franchise-search').value.trim().toLowerCase();$('franchise-alumni').innerHTML=q.length<2?'<p>Enter at least two characters to find players.</p>':table(['Player','Pos','GP','Seasons'],doc.alumni.filter(p=>p.name.toLowerCase().includes(q)).slice(0,50).map(p=>[p.name,p.pos,p.gp,p.seasons]))};
   $('franchise-leader').onchange=leaderboard;$('franchise-search').oninput=alumni;leaderboard();alumni();change();
  }catch{doc=null;out.textContent='Franchise archive temporarily unavailable. Close and reopen to retry.'}finally{busy=false}
 }
 root.addEventListener('toggle',render);
 if(location.hash==='#franchise-history'){root.open=true;render()}
})();
