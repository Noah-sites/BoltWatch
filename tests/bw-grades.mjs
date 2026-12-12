import assert from 'node:assert/strict';
import fs from 'node:fs';
global.window=global;
await import('../scripts/grades.js');
const read=k=>JSON.parse(fs.readFileSync('data/'+k+'.json'));
const nhl=read('nhl'),logs=read('game-logs'),doc=read('card-percentiles');
const byRole={},early=[],late=[];
for(const p of nhl.players.data){
 const group=p.pos==='G'?'G':p.pos==='D'?'D':'F';
 const games=logs.players[p.id]?.games||[];
 const rows=games.map(g=>BWGrades.grade({...g,pos:p.pos})).filter(Boolean);
 if(!rows.length)continue;
 (byRole[group]??=[]).push(...rows.map(g=>g.score));
 if(rows.length>=20&&group!=='G'){
   const mean=a=>a.reduce((s,g)=>s+g.score,0)/a.length;
   early.push(mean(rows.slice(0,10)));late.push(mean(rows.slice(10,20)));
 }
}
for(const [group,x] of Object.entries(byRole)){
 assert.ok(x.every(n=>n>=0&&n<=100));console.log(group,x.length,'mean',x.reduce((s,n)=>s+n,0)/x.length);
}
const avg=x=>x.reduce((a,b)=>a+b)/x.length,dev=x=>x.map(n=>n-avg(x)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const x=dev(early),y=dev(late);
console.log('First vs second ten graded appearances, skaters',x.length,dot(x,y)/Math.sqrt(dot(x,x)*dot(y,y)));
let count=0;
for(const id of Object.keys(doc.overalls)){
 const v=BWGrades.season(doc,id);if(!v)continue;count++;assert.ok(v.rating>=70&&v.rating<=95);
}
console.log('Season sensitivity coverage',count,'of',Object.keys(doc.overalls).length);
assert.ok(count>200);assert.equal(BWGrades.grade({}),null);
