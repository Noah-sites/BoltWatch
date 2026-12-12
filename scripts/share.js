/* Draw only text and verified values. No photos or cross-origin canvas imports. */
window.BWShare=(node,category,title,lines,source)=>{
 const button=document.createElement('button');
 button.type='button';button.className='bw-share';button.textContent='Download graphic';
 button.onclick=()=>{
   const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#091529';ctx.fillRect(0,0,1200,630);
   ctx.strokeStyle='#18385c';ctx.lineWidth=3;
   for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(1130,280,i*112,0,2*Math.PI);ctx.stroke()}
   const text=(s,y,size,color='#eef6ff',weight=700)=>{
     ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.fillText(s,64,y,1060);
   };
   text('BoltWatch   /   '+category,85,32,'#77bdff');
   text(title,203,65);
   lines.slice(0,4).forEach((s,i)=>text(s,294+i*58,36,i?'#c3ddf5':'#fff',i?500:700));
   text('Independent Tampa Bay hockey analysis',536,24,'#8acaff');
   text(source,582,23,'#c3ddf5',500);
   const a=document.createElement('a');a.download='BoltWatch-'+category.replace(/[^a-z0-9]/gi,'-')+'.png';
   a.href=canvas.toDataURL('image/png');a.click();
 };
 node.append(button);
};
