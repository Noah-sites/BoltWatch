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
   if(['nhl.json','affiliates.json','game-logs.json','editorial-news.json'].includes(file)&&fs.existsSync('data/'+file))return route.fulfill({contentType:'application/json',body:fs.readFileSync('data/'+file,'utf8')});
   return route.continue();
 });
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.locator('html.js-ready').waitFor();
 await page.locator('#bw-home').waitFor({state:'visible'});
 await page.locator('#bw-home .bw-h-dashboard').waitFor({state:'visible'});
 await page.locator('#bw-roster-tab').click();
 await page.locator('#roster').waitFor({state:'visible'});
 const search=page.locator('#search');await search.fill('Nikita Kucherov');
 await page.locator('button[data-player="Nikita Kucherov"]').first().click();
 const panel=page.locator('#player-performance');
 await panel.locator('.perf-game').first().waitFor({timeout:30000});
 assert.equal(await panel.locator('.perf-game').count(),10);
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
 await panel.locator('.perf-game').first().waitFor({timeout:30000});
 await panel.locator('[data-perf-metric="savePctg"]').click();
 assert.match(await panel.locator('.perf-game-detail').textContent(),/SV%/);
 assert.deepEqual(errors,[],'No uncaught browser errors');
 console.log('PASS: WebKit iPad viewport, points, ranges, metric switch, tap, away label, goalie chart.');
} finally {await browser.close()}
