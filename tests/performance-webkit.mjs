import {webkit, devices} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const logs=JSON.parse(fs.readFileSync('data/game-logs.json','utf8'));
const k=logs.players['8476453'];
assert.ok(k?.games?.length>=10,'Kucherov game log exists');
const browser=await webkit.launch({headless:true});
try {
 const context=await browser.newContext({...devices['iPad (gen 7)'],viewport:{width:1024,height:1366}});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Keep public data requests deterministic by using the checked-out snapshots.
 await page.route('https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/data/**',async route=>{
   const file=new URL(route.request().url()).pathname.split('/').pop();
   if(['nhl.json','affiliates.json','game-logs.json','editorial-news.json','player-careers.json','card-percentiles.json','card-deployment.json','card-edge.json','ovr-history.json','shot-maps.json'].includes(file)&&fs.existsSync('data/'+file))return route.fulfill({contentType:'application/json',body:fs.readFileSync('data/'+file,'utf8'),headers:{'access-control-allow-origin':'*'}});
   return route.continue();
 });
 await page.route('https://raw.githubusercontent.com/Noah-sites/BoltWatch/main/index.html',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync('index.html','utf8'),headers:{'access-control-allow-origin':'*'}}));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.locator('html.js-ready').waitFor();
 await page.locator('#bw-home').waitFor({state:'visible'});
 await page.locator('#bw-home .bw-h-dashboard').waitFor({state:'visible'});
 await page.locator('#bw-trending .bwt-home-row').first().waitFor({timeout:30000});
 assert.match(await page.locator('#bw-trending').textContent(),/Points per game/);
 await page.locator('#bwt-home-win').selectOption('10');
 assert.match(await page.locator('#bw-trending').textContent(),/minimum 20 games/);
 await page.locator('#bwt-home-win').selectOption('5');
 // Verify the homepage's two independent sticky bars, including the scrolling team identity.
 const originalViewport=page.viewportSize();
 await page.setViewportSize({width:1024,height:700});
 await page.evaluate(()=>window.scrollTo(0,0));
 const geometry=()=>page.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect();return {brandTop:rect('body>header').top,brandBottom:rect('body>header').bottom,teamBottom:rect('#bw-home-team').bottom,tabsTop:rect('body>nav.bw-sticky-tabs').top,scroll:scrollY}});
 let g=await geometry();
 assert.ok(Math.abs(g.brandTop)<2 && Math.abs(g.teamBottom-g.tabsTop)<2,'Tabs follow the team header before scrolling');
 await page.evaluate(()=>window.scrollTo(0,300));
 await page.waitForFunction(()=>scrollY>=150);
 g=await geometry();
 assert.ok(Math.abs(g.brandTop)<2 && Math.abs(g.brandBottom-g.tabsTop)<2 && g.teamBottom<g.brandBottom,'Brand and tabs stick together, team identity scrolls away');
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.setViewportSize(originalViewport);
 await page.locator('#bw-roster-tab').click();
 await page.locator('#roster').waitFor({state:'visible'});
 const search=page.locator('#search');await search.fill('Nikita Kucherov');
 await page.locator('button[data-player="Nikita Kucherov"]').first().click();
 const mp=JSON.parse(fs.readFileSync('data/card-percentiles.json','utf8'));
 const edge=JSON.parse(fs.readFileSync('data/card-edge.json','utf8'));
 await page.locator('[data-card-tab="micro"]').click();
 if(edge.players['8476453']?.metrics?.speedBursts){
  const burst=page.locator('#bwpc-panel-micro .bwpc-micro-row').filter({hasText:'Speed bursts over 20 mph'});
  await burst.waitFor();
  assert.equal(await burst.locator('dd').textContent(),edge.players['8476453'].metrics.speedBursts.rank+'%','EDGE speed-burst percentile');
 }
 assert.equal(await page.getByText('Rush unblocked attempts',{exact:true}).count(),0,'Unreliable rush classification is not displayed');
 assert.equal(await page.getByText('Non-rush unblocked attempts',{exact:true}).count(),0,'Unreliable non-rush classification is not displayed');

 assert.match(await page.locator('#detail .bwpc-ovr strong').textContent(),/^\d{2}$/,'Skater overall present');
 if(mp.overallModel==='season-performance-v1'&&mp.overalls?.['8476453']){
  const auto=page.locator('#detail .bwpc-ovr[data-rating-source="automatic"] strong');
  await auto.waitFor();
  assert.equal(await auto.textContent(),String(mp.overalls['8476453'].rating),'Published automatic overall');
 }
 await page.locator('[data-card-tab="career"]').click();
 await page.locator('#detail .bwcareer-table').waitFor();
 await page.locator('[data-career-type="3"]').click();
 assert.equal(await page.locator('[data-career-type="3"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-card-tab="stats"]').click();
 const stats=page.locator('#bwpc-panel-stats');
 await stats.waitFor({state:'visible'});
 const firstMetric=stats.locator('.detailgrid > div').first();
 assert.ok(await firstMetric.locator('b').isVisible(),'Season metric visible');
 const statsGeometry=()=>stats.evaluate(el=>{
   const tile=el.querySelector('.detailgrid > div'), value=tile.querySelector('b'), label=tile.querySelector('small');
   const luminance=c=>{const rgb=c.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
   const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const bg=getComputedStyle(tile).backgroundColor;
   return {valueContrast:contrast(getComputedStyle(value).color,bg),labelContrast:contrast(getComputedStyle(label).color,bg),overflow:el.scrollWidth-el.clientWidth};
 });
 for(const width of [1024,390]){
   await page.setViewportSize({width,height:900});
   const m=await statsGeometry();
   assert.ok(m.valueContrast>=4.5&&m.labelContrast>=4.5,'Stats label/value contrast at '+width+'px');
   assert.ok(m.overflow<=2,'Stats panel fits at '+width+'px');
 }
 await page.setViewportSize(originalViewport);
 await page.locator('[data-card-tab="trends"]').click();
 const panel=page.locator('#player-performance');
 await panel.locator('.perf-game').first().waitFor({timeout:30000});
 assert.equal(await panel.locator('.perf-game').count(),10);
 await page.locator('#bw-rolling .bwt-window').waitFor();
 const tblGames=k.games.filter(g=>g.teamAbbrev==='TBL').sort((a,b)=>a.gameDate.localeCompare(b.gameDate));
 assert.equal(await page.locator('#bw-rolling .bwt-kpis strong').first().textContent(),(tblGames.slice(-5).reduce((s,g)=>s+g.goals+g.assists,0)/5).toFixed(2),'Rolling five-game points rate');
 await page.locator('#bw-rolling .bwt-window').selectOption('10');
 assert.equal(await page.locator('#bw-rolling .bwt-kpis strong').first().textContent(),(tblGames.slice(-10).reduce((s,g)=>s+g.goals+g.assists,0)/10).toFixed(2),'Rolling ten-game points rate');
 const historyDoc=JSON.parse(fs.readFileSync('data/ovr-history.json','utf8'));
 await page.locator('#bw-rating-history .bwt-history-window').waitFor();
 const latest=historyDoc.days.filter(d=>Number.isInteger(d.ratings['8476453'])).at(-1);
 if(latest)assert.equal(await page.locator('#bw-rating-history .bwt-kpis strong').first().textContent(),String(latest.ratings['8476453']),'Recorded rating history');
 const points=k.games.slice(-10).reduce((s,g)=>s+g.goals+g.assists,0);
 assert.equal(await panel.locator('.perf-kpis strong').first().textContent(),String(points));
 await panel.locator('.perf-range').selectOption('5');
 assert.equal(await panel.locator('.perf-game').count(),5);
 await panel.locator('[data-perf-metric="shots"]').click();
 assert.equal(await panel.locator('.perf-game').count(),5);
 await panel.locator('.perf-game').first().tap();
 assert.match(await panel.locator('.perf-game-detail').textContent(),/Shots/);
 await panel.locator('.perf-range').selectOption('0');
 assert.equal(await panel.locator('.perf-game').count(),k.games.length);
 const road=k.games.find(g=>g.homeRoadFlag==='R');
 if(road){await panel.locator('[data-perf-game="'+road.gameId+'"]').tap();assert.match(await panel.locator('.perf-game-detail').textContent(),/@ /)}
 await panel.locator('.perf-range').selectOption('10');
 await panel.locator('[data-perf-metric="points"]').click();
 await page.screenshot({path:'webkit-ipad-player-chart.png',fullPage:true});
 await page.locator('#close').click();
 await search.fill('Andrei Vasilevskiy');
 // Goalies live in a separate tab.
 const goalieTab=page.locator('[data-sub="Goalies"]');
 if(await goalieTab.count())await goalieTab.click();
 await page.locator('button[data-player="Andrei Vasilevskiy"]').first().click();
 if(mp.goalies?.['8476883']?.gsax60){
  const metric=page.locator('#bwpc-panel-overview .bwpc-tile').filter({has:page.getByText('GSAx / 60',{exact:true})});
  await metric.waitFor();
  assert.equal(await metric.locator('strong').textContent(),mp.goalies['8476883'].gsax60.rank+'%','League-wide goalie GSAx/60 percentile');
 }

 assert.match(await page.locator('#detail .bwpc-ovr strong').textContent(),/^\d{2}$/,'Goalie overall present');
 if(mp.overallModel==='season-performance-v1'&&mp.overalls?.['8476883']){
  const auto=page.locator('#detail .bwpc-ovr[data-rating-source="automatic"] strong');
  await auto.waitFor();
  assert.equal(await auto.textContent(),String(mp.overalls['8476883'].rating),'Published automatic overall');
 }
 await page.locator('[data-card-tab="trends"]').click();
 await panel.locator('.perf-game').first().waitFor({timeout:30000});
 await panel.locator('[data-perf-metric="savePctg"]').click();
 assert.match(await panel.locator('.perf-game-detail').textContent(),/SV%/);
 await page.locator('#bw-rolling .bwt-window').waitFor();
 const goalieGames=logs.players['8476883'].games.filter(g=>g.teamAbbrev==='TBL').sort((a,b)=>a.gameDate.localeCompare(b.gameDate)).slice(-5);
 const shots=goalieGames.reduce((s,g)=>s+g.shotsAgainst,0),ga=goalieGames.reduce((s,g)=>s+g.goalsAgainst,0);
 assert.equal(await page.locator('#bw-rolling .bwt-kpis strong').first().textContent(),(100*(shots-ga)/shots).toFixed(1)+'%','Weighted goalie rolling save percentage');
 // Smoke-test all major secondary pages using deterministic published snapshots.
 const go=async file=>{const response=await page.goto('http://127.0.0.1:8765/'+file,{waitUntil:'domcontentloaded'});assert.ok(response?.ok(),file+' loads');assert.ok(await page.locator('nav.site-nav a').count()>=8,file+' navigation');};
 await go('teams.html');
 await page.locator('#schedule-body tr').first().waitFor();
 await page.locator('[data-filter="TBL"]').click();
 assert.ok(await page.locator('#schedule-body tr[data-team="TBL"]:visible').count()>0,'NHL schedule exists');
 assert.equal(await page.locator('#schedule-body tr:not([data-team="TBL"]):visible').count(),0,'Schedule team filter');
 await go('lines.html');
 assert.ok(await page.locator('.line-player').count()>0,'Line combinations exist');
 await go('injuries.html');
 await page.locator('#ir-filter').selectOption('IR');
 assert.equal(await page.locator('#ir-body tr:not([data-status="IR"]):visible').count(),0,'Injury filter');
 await page.locator('#ir-sort').selectOption('latest');
 await go('cap.html');
 await page.locator('#cap-search').fill('Kucherov');
 assert.equal(await page.locator('#cap-rows tr:visible').count(),1,'Contract search');
 await page.locator('.cap-table th[data-sort="hit"] button').click();
 await go('scouting.html');
 await page.locator('#players [data-player]').first().waitFor();
 await page.locator('#search').fill('unlikely-no-match-12345');
 assert.equal(await page.locator('#players [data-player]').count(),0,'Scouting search');
 await page.locator('#search').fill('');
 await page.locator('#players [data-player]').first().click();
 await page.locator('#detail h2').waitFor();
 await go('news.html');
 await page.locator('#news-list .news-story').first().waitFor();
 await page.locator('[data-filter="official"]').click();
 assert.equal(await page.locator('#news-list .news-story:not(:has(.news-tag.official))').count(),0,'News category filter');
 await go('compare.html');
 await page.locator('#cmp-results').waitFor({state:'visible'});
 assert.equal(await page.locator('#cmp-a').inputValue(),'8479542','Default comparison Hagel');
 assert.equal(await page.locator('#cmp-b').inputValue(),'8477404','Default comparison Guentzel');
 assert.equal(await page.locator('#cmp-radar [data-cmp-series]').count(),2,'Two complete radar series');
 assert.ok((await page.locator('#cmp-advanced').textContent()).includes(mp.players['8479542'].goals.rank+'%'),'Published percentile shown');
 await page.locator('#cmp-swap').click();
 assert.equal(await page.locator('#cmp-a').inputValue(),'8477404','Swap works');
 await page.locator('#cmp-range').selectOption('5');
 assert.match(await page.locator('#cmp-recent-note').textContent(),/5 games/);
 await page.locator('[data-cmp-mode="goalies"]').click();
 assert.equal(await page.locator('#cmp-a').inputValue(),'8476883','Goalie mode default');
 assert.equal(await page.locator('#cmp-b').inputValue(),'8483710','Second goalie');
 assert.equal(await page.locator('#cmp-radar [data-cmp-series]').count(),2,'Goalie radar');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Compare page fits phone viewport');
 await page.setViewportSize(originalViewport);
 await go('shot-maps.html');
 await page.locator('#sm-results').waitFor({state:'visible'});
 const shots=JSON.parse(fs.readFileSync('data/shot-maps.json','utf8'));
 const teamShots=shots.shots.filter(r=>r[1]);
 assert.equal(await page.locator('#sm-count').textContent(),String(teamShots.length),'Team shot count');
 assert.equal(await page.locator('#sm-rink circle[data-shot]').count(),teamShots.length,'Every team shot plotted');
 await page.locator('#sm-player').selectOption('8476453');
 const playerShots=teamShots.filter(r=>r[2]===8476453);
 assert.equal(await page.locator('#sm-count').textContent(),String(playerShots.length),'Player shot filter');
 await page.locator('#sm-outcome').selectOption('GOAL');
 assert.equal(await page.locator('#sm-count').textContent(),String(playerShots.filter(r=>r[7]==='GOAL').length),'Goal filter');
 await page.locator('#sm-rows [data-select-shot]').first().click();
 assert.match(await page.locator('#sm-detail').textContent(),/Expected goal probability/,'Event detail');
 await page.locator('[data-sm-view="heat"]').click();
 assert.ok(await page.locator('#sm-rink rect').count()>2,'Density map');
 await page.locator('#sm-outcome').selectOption('');
 await page.locator('[data-sm-mode="goalie"]').click();
 await page.locator('#sm-player').selectOption('8476883');
 const goalieShots=shots.shots.filter(r=>!r[1]&&r[3]===8476883&&!r[11]&&r[7]!=='MISS');
 assert.equal(await page.locator('#sm-count').textContent(),String(goalieShots.length),'Goalie on-net shot filter');
 await page.locator('[data-sm-mode="defense"]').click();
 assert.equal(await page.locator('#sm-count').textContent(),String(shots.shots.filter(r=>!r[1]).length),'Team defense filter');
 await page.locator('#sm-game').selectOption(Object.keys(shots.games)[0]);
 assert.equal(await page.locator('#sm-count').textContent(),String(shots.shots.filter(r=>!r[1]&&r[0]===Number(Object.keys(shots.games)[0])).length),'Game filter');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Shot maps fit phone viewport');
 await page.setViewportSize(originalViewport);
 assert.deepEqual(errors,[],'No uncaught browser errors');
 console.log('PASS: WebKit iPad viewport, points, ranges, metric switch, tap, away label, goalie chart.');
} finally {await browser.close()}
