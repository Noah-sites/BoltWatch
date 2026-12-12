import assert from 'node:assert/strict';
import fs from 'node:fs';
global.window=global;
await import('../scripts/franchise-model.js');
const read=k=>JSON.parse(fs.readFileSync('data/'+k+'.json'));
const a=read('franchise-history'),n=read('nhl'),c=read('player-careers');
for(const y of a.seasons){
 const games=read('history-'+y.year).games.filter(g=>g[2]===2).map(g=>g.slice(5,7));
 assert.equal(BWHistory.cumulative(games,'wins').at(-1),y.w);
}
const rows=BWHistory.ranks(a.alumni,n.players.data,'pts');
assert.equal(rows[0].now,1);
assert.equal(rows[0].total,rows[0].old+n.players.data.find(p=>p.name===rows[0].name).g+n.players.data.find(p=>p.name===rows[0].name).a);
assert.ok(BWHistory.milestones(n,c).every(x=>x[3]-x[2]===x[4]&&x[4]>0));
const p=c.players['Nikita Kucherov'];
assert.equal(BWHistory.stages(p).at(-1).points,p.nhlTotals.regularSeason.points);
console.log('Franchise checks',a.seasons.length,'seasons,',a.alumni.length,'alumni');
