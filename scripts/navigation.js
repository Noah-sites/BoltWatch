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
 if(page()==='about.html')groups[5][1].push(['About','about.html']);
 const compact=matchMedia('(max-width: 760px)');
 const primary=el('div','bw-nav-primary');
 const toggle=el('button','bw-menu','Menu');
 toggle.type='button';
 nav.id='bw-navigation';
 toggle.setAttribute('aria-controls',nav.id);
 document.querySelector('body>header>div').append(toggle);
 nav.classList.add('bw-grouped');
 nav.replaceChildren(primary);
 const controls=[],panels=[];
 groups.forEach(([label,items],i)=>{
   const section=el('div','bw-nav-section'),control=el('a','bw-nav-group',label);
   control.href=items[0][1];
   section.append(control);
   controls.push(control);
   if(items.length>1){
     const panel=el('div','bw-nav-secondary');
     panel.id='bw-section-'+i;
     panels[i]=panel;
     control.setAttribute('aria-controls',panel.id);
     for(const [text,url] of items){
       const a=el('a','bw-nav-child',text);
       a.href=url;
       a.addEventListener('click',()=>close(false));
       panel.append(a);
     }
     control.addEventListener('click',event=>{
       if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
       event.preventDefault();
       choose(selected===i?-1:i);
     });
     control.addEventListener('keydown',event=>{
       if(event.key==='ArrowDown'||event.key===' '){
         event.preventDefault();
         choose(i);
         panel.firstElementChild.focus();
       }
     });
     section.append(panel);
   }else control.addEventListener('click',()=>close(false));
   primary.append(section);
 });
 const shortcuts=el('div','bw-shortcuts');
 for(const [text,url] of [['Game Center','game.html'],['Watchlist','watchlist.html']]){
   const a=el('a','bw-direct',text);a.href=url;shortcuts.append(a);
 }
 primary.append(shortcuts);
 let selected=-1;
 function choose(i){
   selected=i;
   panels.forEach((panel,index)=>{
     controls[index].setAttribute('aria-expanded',String(i===index));
     panel.hidden=i!==index;
   });
 }
 function close(restore){
   const last=selected;
   choose(-1);
   const open=nav.classList.contains('is-open');
   nav.classList.remove('is-open');
   toggle.textContent='Menu';
   toggle.setAttribute('aria-expanded','false');
   if(restore){
     if(open)toggle.focus();
     else if(last!==-1)controls[last].focus();
   }
 }
 toggle.addEventListener('click',()=>{
   if(nav.classList.contains('is-open'))return close(true);
   const settings=document.getElementById('settings-menu');
   if(settings)settings.open=false;
   toggle.textContent='Close';
   toggle.setAttribute('aria-expanded','true');
   nav.classList.add('is-open');
   choose(route()[0]);
   controls[0].focus({preventScroll:true});
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close(true)});
 function outside(e){if(!nav.contains(e.target)&&!toggle.contains(e.target))close(false)}
 document.addEventListener('pointerdown',outside);
 document.addEventListener('focusin',outside);
 compact.addEventListener('change',()=>close(false));
 function paint(){
   close(false);
   const [g,t]=route();
   nav.querySelectorAll('[aria-current]').forEach(a=>a.removeAttribute('aria-current'));
   controls.forEach((a,i)=>a.classList.toggle('bw-nav-current',i===g));
   (panels[g]?.children[t]||controls[g]).setAttribute('aria-current','page');
 }
 function sync(){paint();if(page()==='scouting.html'&&location.hash==='#draft-capital'){location.replace('draft-capital.html'+location.hash);return}if(page()==='index.html'&&location.hash==='#roster'){const watch=new URLSearchParams(location.search).get('view')==='watchlist',btn=document.querySelector('#tabs [data-tab="'+(watch?'Watchlist':'All players')+'"]');if(btn&&!btn.classList.contains('active'))btn.click()}}
 paint();window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();