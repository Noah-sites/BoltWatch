import assert from 'node:assert/strict';
import fs from 'node:fs';
global.window=global;
await import('../scripts/game-model.js');
const read=k=>JSON.parse(fs.readFileSync('data/'+k+'.json'));
const data=read('nhl'),shots=read('shot-maps'),logs=read('game-logs'),pred=read('predictions');
const games=data.schedule.data,done=games.filter(BWGame.final);
for(const g of done){
 if(shots.games[g.id])assert.equal(BWGame.attempts(g,shots).length,shots.games[g.id].attempts);
 assert.ok(BWGame.lines(g,logs,data.players.data).every(r=>r.teamAbbrev==='TBL'));
 assert.equal(BWGame.forecast(g,pred).latest,null);
}
const g=done[0];
assert.equal(BWGame.featured([g],Date.parse(g.start)+3600000),g);
assert.equal(BWGame.featured([g,{state:'LIVE'}]).state,'LIVE');
assert.equal(BWGame.attempts({...g,score:100},shots).length,0);
assert.equal(BWGame.forecast(g,{archive:{[g.id]:{...g,probability:.9,recorded:g.start}}}).lock,null);
console.log('Game joins checked',done.length,'finals,',Object.keys(shots.games).length,'shot maps');
