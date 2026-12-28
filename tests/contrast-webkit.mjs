import {webkit,devices} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await webkit.launch();
try{
 const ctx=await browser.newContext({...devices['iPad (gen 7)'],viewport:{width:1024,height:1366}});
 const page=await ctx.newPage();
 await page.route('https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/main/')[1];
  if(path&&(path==='index.html'||/^data\/[\w-]+\.json$/.test(path))&&fs.existsSync(path))return route.fulfill({contentType:path.endsWith('.json')?'application/json':'text/html',body:fs.readFileSync(path,'utf8'),headers:{'access-control-allow-origin':'*'}});
  return route.continue();
 });
 const reports=[];
 // Flip the OS preference with each view still open. A hard-coded light
 // surface can pass a contrast scan, so check the original page colors too.
 const themes={
  light:{bg:'rgb(250, 251, 252)',panel:'#fff',blue:'#064fae'},
  dark:{bg:'rgb(7, 16, 31)',panel:'#0e1c30',blue:'#66b6ff'}
 };
 async function scan(label){
  for(const [colorScheme,expected] of Object.entries(themes)){
   await page.emulateMedia({colorScheme});
   const current=await page.evaluate(()=>{
    const css=getComputedStyle(document.body);
    return {bg:css.backgroundColor,panel:css.getPropertyValue('--panel').trim(),blue:css.getPropertyValue('--blue').trim()};
   });
   assert.deepEqual(current,expected,label+' '+colorScheme+' palette');
   await contrast(label+' · '+colorScheme);
  }
 }
 async function contrast(label){
  const findings=await page.evaluate(()=>{
   const rgba=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const n=m[1].split(/[,\s/]+/).filter(Boolean).map(Number);return n.length>=3?[n[0],n[1],n[2],n[3]??1]:null};
   const blend=(a,b)=>a.slice(0,3).map((x,i)=>x*a[3]+b[i]*(1-a[3])).concat(1);
   const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
   const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const bg=el=>{let nodes=[];for(let p=el;p;p=p.parentElement)nodes.push(p);let result=[255,255,255,1];for(const p of nodes.reverse()){const st=getComputedStyle(p);const c=rgba(st.backgroundColor);if(c)result=blend(c,result);if(st.backgroundImage.includes('gradient')){const colors=[...st.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(x=>rgba(x[0])).filter(Boolean);if(colors.length){const opaque=colors.filter(x=>x[3]>.8);if(opaque.length)result=blend(opaque.sort((a,b)=>lum(b)-lum(a))[0],result)}}}return result};
   const seen=new Set(),out=[];
   for(const el of document.querySelectorAll('body *')){
    if(el.closest('script,style,template,noscript,[hidden],option,svg title')||el.matches('svg, path, polygon, circle, line, rect, g, title'))continue;
    if(el.closest('.mini-portrait,.cmp-portrait,.photo,.headshot')&&el.tagName!=='TEXT')continue;
    const st=getComputedStyle(el);if(st.visibility!=='visible'||st.display==='none'||!el.getClientRects().length)continue;
    if(el.closest('details:not([open])')&&!el.closest('summary'))continue;
    const isSvg=el.localName==='text',direct=isSvg?el.textContent:[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim();
    const label=direct||((el.matches('input,select,textarea'))?(el.value||el.placeholder||el.selectedOptions?.[0]?.textContent||''):'');
    if(!label||!label.trim())continue;
    const foreground=rgba(isSvg?st.fill:st.color);if(!foreground)continue;
    let opacity=1;for(let p=el;p;p=p.parentElement)opacity*=Number(getComputedStyle(p).opacity)||0;
    if(opacity<.05||el.closest(':disabled'))continue;
    foreground[3]*=opacity;
    const background=bg(el);const r=ratio(blend(foreground,background),background);
    const threshold=4.5; // deliberately use normal-text target even on large labels
    if(r+0.01>=threshold)continue;
    const selector=el.localName+(el.id?'#'+el.id:'')+([...el.classList].slice(0,4).map(s=>'.'+s).join(''));
    const key=selector+'|'+foreground.join(',')+'|'+background.join(',');
    if(seen.has(key))continue;seen.add(key);out.push({selector,text:label.trim().slice(0,70),ratio:+r.toFixed(2),fg:st.color,bg:background.slice(0,3).map(Math.round).join(',')});
   }
   return out.sort((a,b)=>a.ratio-b.ratio);
  });
  reports.push({label,findings});console.log('CONTRAST '+label+' '+JSON.stringify(findings));
 }
 async function go(path){await page.goto('http://127.0.0.1:8765/'+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(700)}
 await go('index.html');await scan('Home');
 const playerCards=page.locator('#bw-player-carousel');
 await playerCards.getByRole('tab',{name:'Stock Watch'}).click();
 await playerCards.getByText('Trends and filters',{exact:true}).click();
 await page.locator('#bw-trending .bwt-home-row').first().waitFor({timeout:20000});
 await scan('Stock Watch');
 const siteNav=page.getByRole('navigation',{name:'Site navigation',exact:true});
 await siteNav.getByRole('link',{name:'Players',exact:true}).click();
 await scan('Open player navigation');
 await siteNav.getByRole('link',{name:'Roster Stats',exact:true}).click();
 await page.waitForURL('**/index.html#roster',{waitUntil:'domcontentloaded'});await page.locator('#roster').waitFor();await scan('Roster');
 const key=page.locator('#stat-key');if(await key.count()){await key.evaluate(e=>{if(e.tagName==='DETAILS')e.open=true});await scan('Roster stat key')}
 const injury=page.locator('#injury-report');if(await injury.count()){await injury.evaluate(e=>e.open=true);await scan('Roster injury report')}
 const advanced=page.locator('#advanced-toggle');if(await advanced.count())await advanced.evaluate(e=>{if(!e.checked){e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}});
 await scan('Roster advanced');
 await page.locator('#search').fill('Nikita Kucherov');await page.locator('button[data-player="Nikita Kucherov"]').first().click();
 for(const tab of ['overview','micro','trends','stats','career']){const b=page.locator('[data-card-tab="'+tab+'"]');if(await b.count()){await b.click();await page.waitForTimeout(500);await scan('Skater '+tab)}}
 await page.locator('[data-card-tab="trends"]').click();
 for(const chart of ['rolling','stock','ratings','history']){
  await page.locator('#bw-trend-select').selectOption(chart);
  await page.waitForTimeout(250);
  await scan('Skater trends '+chart);
 }
 await page.locator('#bw-trend-select').selectOption('game');
 await page.locator('[data-card-tab="career"]').click();
 await page.locator('[data-card-tab="overview"]').click();
 await page.locator('#detail .bw-grades summary').click();
 await scan('Skater grade detail');
 await page.locator('[data-card-tab="career"]').click();
 await page.setViewportSize({width:390,height:844});await scan('Skater mobile career');await page.locator('[data-card-tab="trends"]').click();await scan('Skater mobile trends');await page.setViewportSize({width:1024,height:1366});
 await page.locator('#close').click();await page.locator('#search').fill('Andrei Vasilevskiy');const g=page.locator('[data-sub="Goalies"]');if(await g.count())await g.click();await page.locator('button[data-player="Andrei Vasilevskiy"]').first().click();
 for(const tab of ['overview','trends','stats','career']){await page.locator('[data-card-tab="'+tab+'"]').click();await page.waitForTimeout(500);await scan('Goalie '+tab)}
 for(const path of ['game.html','history.html','gm.html','about.html','teams.html','lines.html','injuries.html','cap.html','scouting.html','news.html#weekly','draft-capital.html','watchlist.html','history.html?view=depth','compare.html']){
  await go(path);if(path==='compare.html')await page.locator('#cmp-results').waitFor({state:'visible'});await scan(path);
  if(path==='cap.html'){
   await page.locator('details.cap-panel > summary').first().click();
   await page.locator('.cap-value-table tbody tr').first().waitFor();
   await scan('Contract values');
  }
  if(path==='scouting.html'){const p=page.locator('#players [data-player]').first();await p.waitFor();await p.click();await scan('Scouting profile')}
  if(path==='compare.html'){await page.locator('[data-cmp-mode="goalies"]').click();await scan('Compare goalies');await page.setViewportSize({width:390,height:844});await scan('Compare mobile');await page.setViewportSize({width:1024,height:1366})}
 }
 await go('shot-maps.html');await page.locator('#sm-results').waitFor({state:'visible'});await scan('Shot maps');await page.locator('[data-sm-mode="goalie"]').click();await scan('Goalie shot maps');await page.setViewportSize({width:390,height:844});await scan('Shot maps mobile');
 await page.locator('[data-sm-view="xg"]').click();await page.locator('#sm-filter-toggle').click();await scan('Mobile xG heatmap');
 await page.locator('[data-sm-view="dots"]').click();await scan('Mobile shot locations');await page.setViewportSize({width:1024,height:1366});
 await go('predictions.html');await page.locator('#pred-results').waitFor({state:'visible'});await scan('Predictions');await page.setViewportSize({width:390,height:844});await scan('Predictions mobile');await page.setViewportSize({width:1024,height:1366});
 fs.writeFileSync('contrast-report.json',JSON.stringify(reports,null,2));
 console.log('CONTRAST SUMMARY '+JSON.stringify({states:reports.length,findings:reports.reduce((n,r)=>n+r.findings.length,0)}));
}finally{await browser.close()}
