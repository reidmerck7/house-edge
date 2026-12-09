/* Night Shift motion grammar. All timing, particles and overlays are presentation-only. */
((root)=>{
'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)), out=t=>1-(1-clamp(t))**3, TAU=Math.PI*2;
const MASK = {stop:245,nudge:320,fuse:385,shatter:450,return:510,boom:490,mult:420,morph:310};
function reel(age,c,reduced=false){
 if(reduced){const done=age>=130;return {offset:0,drive:0,brake:0,done,finished:done};}
 const land=710+141*c, last=land-215, start=62, accel=100, moving=land-start;
 const t=clamp(age-start,0,moving), cruise=last-start-accel, area=accel/2+cruise+215/2;
 let distance, rate;
 if(t<accel){rate=t/accel;distance=.5*t*rate;}
 else if(t<accel+cruise){rate=1;distance=accel/2+t-accel;}
 else{const u=t-accel-cruise;rate=1-u/215;distance=accel/2+cruise+u-u*u/430;}
 const span=10+3*c, done=age>=land;
 const after=clamp((age-land)/154);
 const wind=age<start?Math.sin(clamp(age/start)*Math.PI)*.09:0;
 const offset=done?-.178*Math.sin(after*Math.PI*2)*(1-after)**2:span*(1-distance/area)+wind;
 return {offset,drive:done?0:rate,brake:done?0:clamp((age-last)/155),done,finished:after===1};
}
function stopKey(atlas,v,c,seed){
 const n=atlas.length;return atlas[((v*7+c*13+seed)%n+n)%n];
}
function step(age,reduced){if(reduced)return 1;const t=clamp(age/254);return t<.77?1.10*out(t/.77):1+.10*(1-out((t-.77)/.23));}
function roll(kind){return {clean:435,powder:630,cascade:820,grand:975}[kind]||435;}
function count(t){t=clamp(t);return t<.20?.25*(t/.20)**1.8:.25+.75*out((t-.20)/.80);}
const palette={stop:['#ffd494','#472d4f'],nudge:['#85f6ff','#4476c9'],fuse:['#ffe09b','#ff6947'],boom:['#ffd16b','#ff387c'],shatter:['#ffbf71','#ea6064'],return:['#bba8ff','#7ae7ff'],mult:['#ffa5e6','#b188fe'],morph:['#91fbff','#a78bfc']};
function make(kind,at,c,r,seed=1){
 let n=kind==='boom'?15:kind==='shatter'?6:kind==='return'?4:kind==='stop'?6:0;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const flecks=Array.from({length:n},()=>[rnd()*TAU,.48+rnd()*.91,.62+rnd()*.7,rnd()]);
 return {kind,at,c,r,life:MASK[kind],flecks};
}
function diamond(ctx,x,y,rx,ry){ctx.beginPath();ctx.moveTo(x-rx,y);ctx.lineTo(x,y-ry);ctx.lineTo(x+rx,y);ctx.lineTo(x,y+ry);ctx.closePath();}
function roundedStroke(ctx,x,y,s,color,alpha,width){
 ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x-s*.85,y+s*.3);ctx.lineTo(x-s*.49,y);ctx.lineTo(x+s*.49,y);ctx.lineTo(x+s*.85,y+s*.3);ctx.stroke();
}
function paint(ctx,q,now,p,sz,cell){
 const t=(now-q.at)/q.life;if(t<0||t>=1||!p)return;
 const [c,d]=palette[q.kind], h=cell.rh, w=cell.cw, x=p.x,y=p.y,s=Math.max(3,sz), k=out(t), f=1-t;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(q.kind==='stop'||q.kind==='nudge'){
   // Projected in the reel plane, not a page-wide flash.
   const rail=q.kind==='nudge', y0=rail?cell.y+h*(.14+2.70*k):cell.y+2.97*h;
   const g=ctx.createLinearGradient(x-w*.49,0,x+w*.49,0);g.addColorStop(0,d+'00');g.addColorStop(.5,c+'cc');g.addColorStop(1,d+'00');
   ctx.globalAlpha=f**1.3;ctx.fillStyle=g;ctx.fillRect(x-w*.49,y0-s*.024,w*.98,Math.max(1,s*.043));
   if(rail){roundedStroke(ctx,x,y0-s*.14,s*.49,c,f*.71,Math.max(1,s*.012));
    ctx.globalAlpha=f*.75;ctx.strokeStyle=c;ctx.lineWidth=Math.max(.8,s*.010);
    for(const dx of [-.473,.473]){ctx.beginPath();ctx.moveTo(x+w*dx,cell.y+s*.07);ctx.lineTo(x+w*dx,cell.y+cell.h-s*.07);ctx.stroke();}
   }
 }
 if(q.kind==='boom'||q.kind==='mult'||q.kind==='morph'||q.kind==='fuse'){
   const spark=q.kind==='fuse', blast=q.kind==='boom', expand=blast?(.08+1.37*k):spark?.20+.25*t:.13+.61*k;
   ctx.globalCompositeOperation='screen';
   for(let j=0;j<(blast?3:2);j++){
     const rad=s*expand*(1-j*.24);
     if(rad<=0)continue;
     ctx.globalAlpha=(spark?t**.72:f**1.65)*(.88-j*.17);
     ctx.strokeStyle=j?d:c;ctx.lineWidth=Math.max(.8,s*(blast?.037:.019)*f);
     if(!spark&&j===1){ctx.setLineDash([s*.065,s*.039]);ctx.lineDashOffset=-s*t*.19;}
     diamond(ctx,x,y,rad,rad*(blast?.75:.56));ctx.stroke();ctx.setLineDash([]);
   }
   ctx.globalAlpha=(spark?t**.8:f**1.9)*.65;
   ctx.fillStyle=c;diamond(ctx,x,y,s*(blast?.32:.16)*f+.8,s*(blast?.13:.092)*f+1);ctx.fill();
 }
 ctx.globalCompositeOperation='source-over';
 for(const [angle,speed,shape,hue] of q.flecks){
   const glyph=q.kind==='return', low=q.kind==='stop';
   const rad=s*k*speed*(q.kind==='boom'?1.33:low?.35:glyph?.10:.54);
   const xx=x+Math.cos(angle)*rad;
   const yy=(low?cell.y+2.97*h:y)+Math.sin(angle)*rad*(low?.55:.75)+(glyph?-t*s*.52:low?-s*.1*k:s*(q.kind==='shatter'?.46:.23)*t*t);
   ctx.globalAlpha=f**1.36;
   ctx.save();ctx.translate(xx,yy);ctx.rotate(angle+t*(hue-.5)*3.4);
   ctx.fillStyle=hue>.54?c:d;
   const n=s*shape*(q.kind==='boom'?.040:glyph?.021:low?.020:.044)*(1-.55*t);
   diamond(ctx,0,0,n*(low?2:1.45),n*.53);ctx.fill();ctx.restore();
 }
 if(q.kind==='return'){
   ctx.strokeStyle=c;ctx.lineWidth=Math.max(.75,s*.011);
   for(let j=0;j<3;j++){
     ctx.globalAlpha=f*(.62-j*.15);const yy=y-(.18+j*.08+.42*k)*s;
     ctx.beginPath();ctx.moveTo(x-s*.14,yy+s*.08);ctx.lineTo(x,yy);ctx.lineTo(x+s*.14,yy+s*.08);ctx.stroke();
   }
 }
 ctx.restore();
}
const api={reel,stopKey,step,roll,count,make,paint};
if(typeof module!=='undefined')module.exports=api;else root.NightMotion=api;
})(globalThis);
