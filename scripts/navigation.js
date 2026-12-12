/* Shared, progressively enhanced two-level navigation. Existing links remain as a no-JS fallback. */
(()=>{
 const nav=document.querySelector('nav.site-nav');if(!nav)return;
 const groups=[
  ['Home',[['Overview','index.html']]],
  ['Players',[['Roster Stats','index.html#roster'],['Compare','compare.html'],['Stock Watch','index.html#bw-trending'],['Watchlist','watchlist.html']]],
  ['Team',[['Standings & Schedule','teams.html'],['Line Combos','lines.html'],['Injury Report','injuries.html'],['Game Center','game.html'],['Franchise','history.html']]],
  ['Analytics',[['Shot Maps','shot-maps.html'],['Predictions','predictions.html'],['Opponent Scouting','teams.html?view=opponent#schedule-body']]],
  ['Front Office',[['Salary Cap','cap.html'],['Draft Capital','draft-capital.html'],['Scouting','scouting.html'],['Roster simulator','gm.html']]],
  ['News',[['News & Rumors','news.html']]]
 ];
 const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n};
 const page=()=>location.pathname.split('/').pop()||'index.html';
 const route=()=>{const p=page(),h=location.hash,v=new URLSearchParams(location.search).get('view');if(p==='index.html')return h==='#bw-trending'?[1,2]:h==='#roster'||h==='#stat-key'?[1,v==='watchlist'?3:0]:[0,0];if(p==='teams.html')return v==='opponent'?[3,2]:[2,0];if(p==='scouting.html')return [4,2];for(let g=1;g<groups.length;g++)for(let t=0;t<groups[g][1].length;t++)if(groups[g][1][t][1]===p)return [g,t];return [0,0]};
 if(['about.html','news.html'].includes(page()))groups[5][1].push(['About','about.html']);
 const primary=el('div','bw-nav-primary'),secondary=el('div','bw-nav-secondary');secondary.id='bw-nav-secondary';
 nav.classList.add('bw-grouped');nav.replaceChildren(primary,secondary);
 let selected=route()[0];
 const controls=groups.map(([name,items],i)=>{const a=el('a','bw-nav-group',name);a.href=items[0][1];if(items.length>1){a.setAttribute('aria-controls',secondary.id);a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();selected=i;paint()})}primary.append(a);return a});
 function paint(){const [g,t]=route();controls.forEach((a,i)=>{a.classList.toggle('bw-nav-selected',i===selected);a.classList.toggle('bw-nav-current',i===g);if(groups[i][1].length>1)a.setAttribute('aria-expanded',String(i===selected));if(i===g&&groups[i][1].length===1)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});secondary.replaceChildren(...groups[selected][1].map(([label,href],i)=>{const a=el('a','bw-nav-child',label);a.href=href;if(selected===g&&i===t)a.setAttribute('aria-current','page');return a}));}
 function sync(){selected=route()[0];paint();if(page()==='scouting.html'&&location.hash==='#draft-capital'){location.replace('draft-capital.html'+location.hash);return}if(page()==='index.html'&&location.hash==='#roster'){const watch=new URLSearchParams(location.search).get('view')==='watchlist',btn=document.querySelector('#tabs [data-tab="'+(watch?'Watchlist':'All players')+'"]');if(btn&&!btn.classList.contains('active'))btn.click()}}
 paint();window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();