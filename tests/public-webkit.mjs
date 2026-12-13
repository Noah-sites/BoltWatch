/* Read-only production checks, separated from deterministic local regression tests. */
import {webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const shots=JSON.parse(readFileSync('data/shot-maps.json'));
const gameId=Object.keys(shots.games)[0];
const browser=await webkit.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 for(const [path,ready] of [
   ['game.html?id='+gameId,'#output .bw-share'],
   ['history.html?view=pipeline','#output .bw-share'],
   ['gm.html','#toggle'],
   ['lines.html','#shared-ice tbody tr'],
   ['predictions.html','#pred-select option']
 ]){
   const response=await page.goto('https://noah-sites.github.io/BoltWatch/'+path,{waitUntil:'domcontentloaded'});
   if(path==='lines.html')await page.click('#units summary');
   await page.locator(ready).first().waitFor({state:'attached',timeout:30000});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   console.log('PUBLIC WEBKIT',path,response.status(),ready,'overflow',overflow);
   if(!response.ok()||overflow>2)throw Error('Public page check failed '+path);
 }
 if(errors.length)throw Error(errors.join(' / '));
}finally{await browser.close()}
