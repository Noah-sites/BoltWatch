/* Run with the site served at localhost:8765. No public requests are needed. */
import assert from 'node:assert/strict';
import {webkit} from 'playwright';
const root='http://127.0.0.1:8765/';
const browser=await webkit.launch();
try{
 const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/Los_Angeles'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://**/*',r=>r.abort());
 // Just before midnight in New York. Include the start day and reject tomorrow.
 await p.clock.setFixedTime(new Date('2026-12-19T04:59:00Z'));
 const entry=(kind,date,title,path=title)=>({kind,date,title,url:'https://example.org/'+path,source:'Test source'});
 const news={schema:1,stories:[
   entry('official','2026-12-12','Opener'),entry('official','2026-12-12','Duplicate','Opener#note'),
   entry('rumor','2026-12-18','Unconfirmed'),entry('reported','2026-12-19','Future'),
   entry('reported','2026-12-11','Earlier'),entry('reported','2026-02-30','Invalid'),
   {...entry('reported','2026-12-17','Unsafe'),url:'javascript:void(0)'}
 ]};
 const game={id:1,state:'OFF',score:4,against:3,date:'2026-12-17',result_type:'OT',home:true,opponent:'Test club'};
 const schedule={data:[game,game,{...game,state:'LIVE',id:2},{...game,date:'2026-12-11',id:3}],updated:'2026-12-18T02:00:00Z'};
 await p.route(root+'data/editorial-news.json*',r=>r.fulfill({json:news}));
 await p.route(root+'data/nhl.json*',r=>r.fulfill({json:{schema:1,season:20262027,schedule}}));
 await p.goto(root+'news.html#weekly');
 await p.waitForSelector('#digest .weekly-results a');
 assert.deepEqual(await p.locator('.weekly-picks strong').allTextContents(),['Opener']);
 assert.equal(await p.locator('.weekly-results a').count(),1);
 assert.equal(await p.locator('.weekly-results a').getAttribute('href'),'game.html?id=1');
 assert.match(await p.locator('.weekly-results a').innerText(),/W 4–3 OT/);
 assert.equal(await p.locator('#news-list a').count(),3);
 await p.click('[data-filter="rumor"]');
 assert.equal(await p.locator('#news-list h2').innerText(),'Unconfirmed');
 assert.ok(!await p.locator('#digest').isVisible());
 await p.click('[data-filter="all"]');
 await p.clock.setFixedTime(new Date('2026-12-19T05:01:00Z'));
 await p.reload();
 await p.waitForSelector('.weekly-picks strong');
 assert.deepEqual(await p.locator('.weekly-picks strong').allTextContents(),['Future']);
 await p.goto(root+'scouting.html');
 const first=p.locator('.player .pname').first();
 await first.waitFor();
 const name=await first.innerText();
 await first.click();
 assert.equal(await p.locator('.player.selected + #detail h2').innerText(),name);
 await p.click('#scout-back');
 assert.ok(!await p.locator('#detail').isVisible());
 await p.locator('.player .save').first().click();
 assert.ok((await p.evaluate(()=>JSON.parse(localStorage.getItem('boltwatch-stars')))).includes(name));
 await p.goto(root+'history.html?view=depth');
 await p.waitForSelector('.depth-row');
 const bars=await p.locator('.depth-row').allTextContents();
 const counts=await p.locator('#output table').first().locator('tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.cells,c=>c.textContent)));
 assert.deepEqual(bars,counts.map(([pos,a,b])=>pos+a+' NHL · '+b+' other'));
 assert.deepEqual(errors,[]);
 console.log('PASS: digest dates, source filtering, final scores, mobile scouting, signed-depth totals.');
}finally{await browser.close()}
