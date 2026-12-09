/* Render-only stage choreography. No draws from the engine RNG, no payout decisions. */
((root)=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const tau=2*Math.PI;
const pal={
  grand:['#ffe7a7','#fca145','#ff6743','#8ff0e2','#fff7e5'],
  cascade:['#a8fbf0','#3ad9cc','#daabff','#ffcf81','#e7fffc'],
  powder:['#ffe19d','#ff9a50','#ff6961','#ffd187','#fff1d1'],
  clean:['#ffe3a1','#e3a95f','#ffc57a','#f2c283','#fff7db'],
};
function make(kind,at,seed=1,compact=false,reduced=false){
 if(!Object.hasOwn(pal,kind))throw Error('Unknown cue');
 const big=kind==='grand', med=kind==='cascade'||kind==='powder';
 const duration=big?2400:med?1510:820;
 const count=reduced?0:big?(compact?62:112):med?(compact?28:50):10;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const bits=Array.from({length:count},(_,i)=>{
  const side=i%2?1:-1;
  return {side,at:rand()*(big?.69:.37),x:rand(),y:rand(),size:.55+rand()*.8,turn:rand()*tau,spin:(4+rand()*10)*side,tint:i%pal[kind].length,coin:big&&i%3===0};
 });
 return {kind,at,big,med,duration:reduced?1050:duration,bits,reduced};
}
function signal(s,now){
 if(!s||s.reduced)return 0;
 const age=(now-s.at)/1000;
 if(age<0||age>=s.duration/1000)return 0;
 return ease(age/.12)*Math.exp(-age/(s.big?.72:.37))*(s.big?1:s.med?.63:.28);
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
function draw(ctx,s,now,q,w,h){
 if(!s||s.reduced)return;
 const t=(now-s.at)/1000, span=s.duration/1000;
 if(t<0||t>=span)return;
 const colors=pal[s.kind], x=q.x,y=q.y,b=q.w,k=Math.min(w,h);
 ctx.save();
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
   const cx=x+b*.5,cy=y+q.h*.49;
   for(let j=0;j<13;j++){
    const a=-Math.PI/2+(j-6)*.14;
    beam(ctx,cx,cy,a,b*(.42+.15*Math.sin(j*1.13)),k*.018,colors[j%4],envelope*.32);
   }
  }
 }
 ctx.globalCompositeOperation='source-over';
 for(const bit of s.bits){
   const a=t-bit.at;if(a<0)continue;
   const u=a/(.67+bit.y*.69+(s.big?.47:0));if(u>=1)continue;
   const start=x+b*(bit.side<0?.065:.935);
   const px=start-bit.side*(.22+bit.x*.69)*b*u+Math.sin(bit.turn+a*4)*b*.026*u;
   const py=y+q.h*(.88-.18*bit.y)-(1.0+bit.y*1.46)*q.h*u+(1.35+bit.x*.67)*q.h*u*u;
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
