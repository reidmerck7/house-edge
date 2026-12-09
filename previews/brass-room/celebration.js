/* Render-only stage choreography. No draws from the engine RNG, no payout decisions. */
((root)=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const tau=2*Math.PI;
const pal={
  grand:['#ffe7a7','#fca145','#ff67b8','#90f4fc','#fff7e5'],
  cascade:['#a8fbf0','#3ad9cc','#daabff','#ffcf81','#e7fffc'],
  powder:['#ffe19d','#ff9a50','#ff6961','#ffd187','#fff1d1'],
  clean:['#ffe3a1','#e3a95f','#ffc57a','#f2c283','#fff7db'],
};
function make(kind,at,seed=1,compact=false,reduced=false){
 if(!Object.hasOwn(pal,kind))throw Error('Unknown cue');
 const big=kind==='grand', med=kind==='cascade'||kind==='powder';
 const duration=big?2620:med?1660:875;
 const count=reduced?0:big?(compact?62:112):med?(compact?28:50):10;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const bits=Array.from({length:count},(_,i)=>{
  const side=i%2?1:-1;
  return {side,at:big?(i%4===0?.44:0)+rand()*(i%4===0?.37:.20):rand()*.34,x:rand(),y:rand(),size:.55+rand()*.8,turn:rand()*tau,spin:(4+rand()*10)*side,tint:i%pal[kind].length,coin:big&&i%3===0};
 });
 return {kind,at,big,med,duration:reduced?1050:duration,bits,reduced};
}
function signal(s,now){
 if(!s||s.reduced)return 0;
 const age=(now-s.at)/1000;
 if(age<0||age>=s.duration/1000)return 0;
 const first=ease(age/.10)*Math.exp(-age/(s.big?.62:.36));
 const second=s.big&&age>.46?.42*ease((age-.46)/.12)*Math.exp(-(age-.46)/.52):0;
 return clamp(first+second)*(s.big?1:s.med?.63:.25);
}
function star(ctx,x,y,r,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i%2?.18:i%4===0?1:.58)*r;ctx.lineTo(Math.cos(a)*b,Math.sin(a)*b);}
 ctx.closePath();ctx.fill();ctx.restore();
}
function beam(ctx,x,y,a,l,w,c,alpha){
 const bx=x+Math.cos(a)*l,by=y+Math.sin(a)*l,k=ctx.createLinearGradient(x,y,bx,by);
 k.addColorStop(0,c+'b0');k.addColorStop(.42,c+'48');k.addColorStop(1,c+'00');
 const nx=Math.cos(a+Math.PI/2)*w,ny=Math.sin(a+Math.PI/2)*w;
 ctx.globalAlpha=alpha;ctx.fillStyle=k;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bx+nx,by+ny);ctx.lineTo(bx-nx,by-ny);ctx.fill();
}
function coin(ctx,r,c){
 ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle='#a65828';ctx.fill();
 ctx.beginPath();ctx.arc(-r*.12,-r*.12,r*.92,0,tau);ctx.fillStyle=c;ctx.fill();
 ctx.lineWidth=Math.max(.7,r*.12);ctx.strokeStyle='#fff0bf';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-r*.5,r*.44);ctx.lineTo(r*.48,-r*.52);ctx.strokeStyle='#8c451c';ctx.stroke();
}
function crown(ctx,cx,cy,rx,ry,a,kind){
 if(a<.01)return;
 // Stepped fan, shaped like the cabinet rather than a full-screen strobe.
 ctx.save();ctx.translate(cx,cy);ctx.lineCap='square';
 for(const sg of [-1,1])for(let n=0;n<6;n++){
  const inset=1-n*.12, p=rx*inset;
  const ht=ry*(.18+n*.09);
  ctx.globalAlpha=a*(1-n*.115);ctx.strokeStyle=n<2?'#ffedbd':kind==='grand'?'#ff81be':'#77eee4';
  ctx.lineWidth=Math.max(.7,rx*.008*(1-n*.1));
  ctx.beginPath();ctx.moveTo(sg*p,ht);ctx.lineTo(sg*p*.85,ht);ctx.lineTo(sg*p*.68,ht*.63);ctx.lineTo(sg*p*.52,ht*.63);ctx.stroke();
  ctx.beginPath();ctx.moveTo(sg*p,-ht);ctx.lineTo(sg*p*.85,-ht);ctx.lineTo(sg*p*.68,-ht*.63);ctx.lineTo(sg*p*.52,-ht*.63);ctx.stroke();
 }
 ctx.restore();
}
function draw(ctx,s,now,q,w,h){
 if(!s||s.reduced)return;
 const t=(now-s.at)/1000, span=s.duration/1000;
 if(t<0||t>=span)return;
 const colors=pal[s.kind], x=q.x,y=q.y,b=q.w,k=Math.min(w,h);
 const crownT=clamp(t/(s.big?.57:.47)), crownA=ease(t/.14)*(1-clamp((t-.80)/(span-.80)));
 const bigLook=s.big||s.kind==='cascade';
 ctx.save();
 if(bigLook){
  ctx.globalCompositeOperation='screen';
  crown(ctx,x+b*.5,y+q.h*.565,b*(.38+.11*ease(crownT)),q.h*.54,crownA*(s.big?.88:.57),s.kind);
 }
 if(s.big||s.med){
  const scene=ease(t/.25)*(1-clamp((t-.57)/(span-.57)))**.8;
  // Opening-night follow spots originate at the apron, not over the matched icons.
  ctx.globalCompositeOperation='screen';
  for (const side of [-1,1]){
   const start=x+b*(side===1?.96:.04), foot=y+q.h*1.025;
   for(let j=0;j<(s.big?4:2);j++){
    const swing=side*(.18+j*.28-.24*Math.sin(t*2.1+j*.61));
    beam(ctx,start,foot,-Math.PI/2+swing,q.h*(1.29-j*.071),k*(.041+j*.005),colors[(j+1)%4],scene*(s.big?.63:.37)*(1-j*.14));
   }
  }
  if(s.big){
   const envelope=ease(t/.22)*(1-clamp((t-.45)/1.55));
   const cx=x+b*.5,cy=y+q.h*.54;
   for(let j=0;j<13;j++){
    const a=-Math.PI/2+(j-6)*.14;
    beam(ctx,cx,cy,a,b*(.43+.12*Math.sin(j*1.13)),k*.021,colors[j%4],envelope*.40);
   }
  }
 }
 ctx.globalCompositeOperation='source-over';
 for(const bit of s.bits){
   const a=t-bit.at;if(a<0)continue;
   const u=a/(.67+bit.y*.69+(s.big?.47:0));if(u>=1)continue;
   const start=x+b*(bit.side<0?.065:.935);
   const px=start-bit.side*(.22+bit.x*.69)*b*u+Math.sin(bit.turn+a*4)*b*.026*u;
   const py=y+q.h*(.88-.19*bit.y)-(1.16+bit.y*1.47)*q.h*u+(1.47+bit.x*.71)*q.h*u*u;
   const r=k*.014*bit.size*(s.big?1:.72);
   ctx.globalAlpha=Math.min(1,(1-u)*3.5)*Math.min(1,u*15)*.92;
   ctx.save();ctx.translate(px,py);ctx.rotate(bit.turn+a*bit.spin*.39);
   ctx.scale(.18+Math.abs(Math.cos(bit.spin*a+bit.turn))*.87,1);
   const c=colors[bit.tint];
   if(bit.coin)coin(ctx,r,c);
   else if(bit.tint===4){ctx.fillStyle=c;star(ctx,0,0,r*1.58,0);}
   else{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-r*.64,-r*.48);ctx.lineTo(r*.77,-r*.88);ctx.lineTo(r*.41,r*.77);ctx.lineTo(-r*.55,r*.37);ctx.closePath();ctx.fill();ctx.fillStyle='#fff3cf9d';ctx.fillRect(-r*.37,-r*.48,r*.38,r*.72);}
   ctx.restore();
 }
 ctx.restore();
}
const api={make,signal,draw,star};
if(typeof module!=='undefined')module.exports=api;else root.BrassCurtain=api;
})(globalThis);
