/* Shared presentation for on-demand analysis pages. Cells are always plain text. */
window.BWHub=(()=>{
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=(v,d=2)=>Number.isFinite(v)?v.toFixed(d):'—',pct=v=>Number.isFinite(v)?num(v*100,1)+'%':'—';
 const table=(heads,rows)=>'<div class="scroll" tabindex="0" role="region" aria-label="'+esc(heads.join(', '))+'"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const load=(file,check)=>BoltWatchData.load(file+'.json',d=>d?.schema===1&&(!d.season||d.season===20262027)&&check(d));
 const stamp=t=>Number.isFinite(Date.parse(t))?BoltWatchFeed.stamp(t):'time unavailable';
 function render(html){$('output').innerHTML=html;$('output').setAttribute('aria-busy','false')}
 const options=rows=>rows.map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('');
 return {$,esc,num,pct,table,load,stamp,render,options};
})();
