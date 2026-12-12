/* Paired cold navigation measurements. No external traffic during the benchmark. */
import {webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const browser=await webkit.launch();
const root='http://127.0.0.1:8765/';
const trials={};
try{
 for(let i=0;i<5;i++){
   for(const f of ['index.html','teams.html','predictions.html']){
     for(const build of (i%2?['current','before']:['before','current'])){
       const base=build==='before'?'http://127.0.0.1:8766/':root;
       const p=await browser.newPage({viewport:{width:1024,height:1366}});
       await p.route('**/*',route=>{
         const url=route.request().url();
         if(url.startsWith(base))return route.continue();
         const match=url.match(/^https:\/\/raw\.githubusercontent\.com\/Noah-sites\/BoltWatch\/main\/(data\/[a-z-]+\.json|index\.html)$/);
         if(match)return route.fulfill({body:readFileSync(match[1]),contentType:url.endsWith('.json')?'application/json':'text/html',headers:{'access-control-allow-origin':'*'}});
         return route.abort();
       });
       await p.goto(base+f,{waitUntil:'load'});
       await p.waitForSelector({'index.html':'#bw-trending .bwt-home-row','teams.html':'[data-scout-game]','predictions.html':'#pred-game .pred-stat'}[f],{state:'attached',timeout:15000});
       const timing=await p.evaluate(()=>[performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,performance.now()]);
       (trials[build+' '+f]??=[]).push(timing);
       await p.close();
     }
   }
 }
 for(const [k,rows] of Object.entries(trials))console.log('BENCH',k,'median DCL and data check (ms)',[0,1].map(i=>rows.map(r=>r[i]).sort((a,b)=>a-b)[2]));
}finally{await browser.close()}
