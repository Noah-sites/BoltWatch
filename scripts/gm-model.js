/* Scenario ledger. No write path to a roster, watchlist or collector. */
window.BWGM=(()=>{
 const validMoney=n=>Number.isSafeInteger(n)&&n>0&&n<=150000000;
 const validate=(ok,msg)=>{if(!ok)throw Error(msg)};
 const validName=s=>typeof s==='string'&&s.trim().length>0&&s.length<=70;
 const contract=(row,year)=>row.extension&&year>row.expiry&&year<=row.extension.end?row.extension.hit:year<=row.expiry?row.hit:0;
 function replay(base,actions){
   const rows=base.rows.map(x=>({...x})),picks=base.picks.slice(),notes=[];
   for(const a of actions){
     const p=rows.find(x=>x.name===a.player);
     if(a.kind==='toggle'){
       validate(p,'Select a listed player.');p.active=!p.active;
       notes.push((p.active?'Promote ':'Demote ')+p.name);
     }else if(a.kind==='extend'){
       validate(p&&!p.extension,'Select a contract without a simulated extension.');
       validate(validMoney(a.hit)&&Number.isInteger(a.term)&&a.term>0&&a.term<=8,'Enter a positive dollar amount and 1 to 8 seasons.');
       p.extension={hit:a.hit,end:p.expiry+a.term};
       notes.push('Extend '+p.name+' from '+p.expiry+'–'+String(p.expiry+1).slice(-2)+' for '+a.term+' years at $'+a.hit.toLocaleString());
     }else{
       const trade=a.kind==='trade';
       validate(trade||a.kind==='sign','Unknown action.');
       if(trade){
         validate(validName(a.partner),'Enter a hypothetical trade partner.');
         validate(p||a.pick,'Choose a player or pick to send.');
         validate(!a.player||p,'Outgoing contract unavailable.');
         if(p)rows.splice(rows.indexOf(p),1);
         if(a.pick){validate(picks.includes(a.pick),'Pick unavailable.');picks.splice(picks.indexOf(a.pick),1)}
         if(a.receive){
           validate(validName(a.receive)&&!picks.includes(a.receive),'Enter a unique incoming pick.');
           picks.push(a.receive);
         }
       }
       if(a.incoming||!trade){
         validate(validName(a.incoming)&&!rows.some(x=>x.name.toLowerCase()===a.incoming.toLowerCase()),'Enter a unique player name.');
         validate(['C','LW','RW','D','G','F'].includes(a.pos)&&validMoney(a.hit)&&Number.isInteger(a.term)&&a.term>0&&a.term<=8,'Enter a position, positive annual dollars and 1 to 8 seasons.');
         rows.push({name:a.incoming,pos:a.pos,active:true,hit:a.hit,expiry:2026+a.term,fa:'Hypothetical',custom:true});
       }
       notes.push(trade?'Trade with '+a.partner+' · send '+[p?.name,a.pick].filter(Boolean).join(' + ')+' · receive '+([a.incoming,a.receive].filter(Boolean).join(' + ')||'no modeled assets'):'Sign '+a.incoming);
     }
   }
   return {rows,picks,notes};
 }
 function totals(rows,year,active=true){
   return rows.reduce((n,p)=>n+(!active||p.active?contract(p,year):0),0);
 }
 return {replay,contract,totals};
})();
