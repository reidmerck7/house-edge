/* Pattern choreography. Render-only: inputs are scored cells, not the run state. */
((root)=>{
'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const color=(rgb,a)=>`rgba(${rgb.join(',')},${clamp(a)})`;
const metals={
 small:{c:[214,145,74],halo:[137,67,32],hot:[255,235,195],pre:68,move:220,hold:110,decay:365,gap:382,strength:.54},
 major:{c:[242,174,92],halo:[175,80,30],hot:[255,244,205],pre:145,move:408,hold:225,decay:620,gap:872,strength:.93},
};
const motifs={
 vee:{c:[95,252,227],halo:[46,194,173],foil:[221,154,255],hot:[231,255,246]},
 diag:{c:[232,150,250],halo:[147,60,222],foil:[117,234,242],hot:[255,233,255]},
 col:{c:[255,190,132],halo:[242,82,106],foil:[248,143,191],hot:[255,245,218]},
 full:{c:[255,194,79],halo:[250,99,59],foil:[166,250,226],hot:[255,249,205]},
 line5:{c:[255,200,87],halo:[249,94,36],foil:[255,152,170],hot:[255,253,216]},
};
function make(event, at, reduced=false){
 const major=event.k==='line5'||event.k==='full';
 const base=metals[major?'major':'small'];
 let cells=event.cells.map(([c,r])=>[c,r]);
 if(event.k==='corner'&&cells.length===4)cells=[cells[0],cells[1],cells[3],cells[2]];
 // Full-board effects strike each row in alternating directions to avoid diagonal leaps.
 if(event.k==='full')cells.sort(([c,r],[C,R])=>r-R||(r%2?C-c:c-C));
 const distances=[0];
 for(let i=1;i<cells.length;i++)distances.push(distances[i-1]+Math.hypot(cells[i][0]-cells[i-1][0],cells[i][1]-cells[i-1][1]));
 const span=distances.at(-1)||1;
 const stops=distances.map(d=>d/span);
 const hero=major||event.k==='vee'||event.k==='check';
 const distributed=event.k==='check'||event.k==='full';
 const tempo=hero&&!major?{pre:105,move:365,hold:205,decay:595,gap:755}:base;
 const tagColor=/^#[0-9a-f]{6}$/i.test(event.tint||'')?event.tint.slice(1).match(/../g).map(h=>parseInt(h,16)):null;
 const tag=event.tag==='Tool'?[113,244,239]:tagColor;
 const selected=motifs[event.k]||{};
 const tint=major?selected.c:tag?(selected.c?selected.c.map((v,i)=>Math.round(v*.58+tag[i]*.42)):tag):selected.c;
 const tempoColor={...tempo,foil:[255,145,218],...selected,...(tint?{c:tint}:{})};
 const data=reduced?{...tempoColor,pre:0,move:0,hold:350,decay:300,gap:380}:tempoColor;
 return{cells,stops,...data,at,end:at+data.pre+data.move+data.hold+data.decay,shot:new Set(),major,hero,distributed,reduced,key:event.k};
}
function sample(s,now){
 const age=now-s.at, arrived=age-s.pre, done=s.pre+s.move;
 const progress=s.move?clamp(arrived/s.move):+(arrived>=0);
 const charge=s.pre>0&&age>=0&&arrived<0?Math.sin(clamp(age/s.pre)*Math.PI/2):0;
 const after=age-done-s.hold, a=age<0?0:after<=0?1:clamp(1-after/s.decay)**1.8;
 const visits=s.stops.map(p=>arrived-s.move*p);
 const recall=arrived-s.move-55;
 const hot=visits.map(t=>t<0?0:Math.exp(-t/(s.major?285:205))*a);
 return{age,arrived,progress,charge,a,visits,hot,recall};
}
function point(points,stops,progress){
 if(points.length<2)return points[0];
 const idx=clamp(stops.findIndex(t=>t>=progress)-1,0,points.length-2);
 const i=progress>=1?points.length-2:idx;
 const t=clamp((progress-stops[i])/(stops[i+1]-stops[i]||1));
 return{x:mix(points[i].x,points[i+1].x,t),y:mix(points[i].y,points[i+1].y,t)};
}
function route(ctx,points,stops,lo,hi){
 if(points.length<2||hi<=lo)return false;
 const a=point(points,stops,lo),b=point(points,stops,hi);
 ctx.beginPath();ctx.moveTo(a.x,a.y);
 for(let i=1;i<points.length-1;i++)if(stops[i]>lo&&stops[i]<hi)ctx.lineTo(points[i].x,points[i].y);
 ctx.lineTo(b.x,b.y);return true;
}
function braid(ctx,pp,stops,hi,scale,age,side,tail=0){
 const lo=Math.max(0,hi-tail),n=Math.max(4,Math.ceil((hi-lo)*60));ctx.beginPath();
 for(let i=0;i<=n;i++){
  const t=mix(lo,hi,i/n),p=point(pp,stops,t),u=point(pp,stops,Math.min(1,t+.012)),v=point(pp,stops,Math.max(0,t-.012));
  const dx=u.x-v.x,dy=u.y-v.y,l=Math.hypot(dx,dy)||1;
  const wing=Math.sin(t*Math.PI*7.5-age*.019)*scale*(.03+.115*Math.sin(Math.PI*i/n))*side;
  const x=p.x-dy/l*wing,y=p.y+dx/l*wing;
  if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
 }
}
function bloomCross(ctx,p,r,a,col){
 if(a<.02)return;
 ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle=color(col,a);
 ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(-r*.14,-r*.085);ctx.lineTo(0,-r*.68);ctx.lineTo(r*.12,-r*.085);ctx.lineTo(r,0);ctx.lineTo(r*.10,r*.092);ctx.lineTo(0,r*.68);ctx.lineTo(-r*.13,r*.11);ctx.closePath();ctx.fill();ctx.restore();
}
function ring(ctx,x,y,r){
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
}
function bloom(ctx,p,r,rgb,a){
 if(a<.006||r<.1)return;
 const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
 g.addColorStop(0,color(rgb,a));g.addColorStop(.31,color(rgb,a*.46));g.addColorStop(1,color(rgb,0));
 ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
}
function draw(ctx,s,now,toPoint,scale,crowd=1){
 const f=sample(s,now);
 if(f.age<0||f.a<=0||!s.cells.length)return;
 const pp=s.cells.map(([c,r])=>toPoint(c,r));
 const px=Math.max(1,scale),k=s.major?1:s.hero?.91:.73, life=f.a*crowd;
 ctx.save();
 ctx.lineJoin='round';ctx.lineCap='round';
 if(f.charge>0){
   const p=pp[0], q=f.charge;
   bloom(ctx,p,px*(.13+.23*q),s.halo,q*.55);
   ctx.lineWidth=px*.017;ctx.strokeStyle=color(s.c,q*.85);
   ring(ctx,p.x,p.y,Math.max(2,px*(.085+.045*q)));ctx.stroke();
   if(s.major){
    ctx.setLineDash([px*.04,px*.025]);
    ring(ctx,p.x,p.y,px*.19);ctx.stroke();ctx.setLineDash([]);
   }
 }
 if(f.arrived>=0){
   let hi=f.progress;
   if(hi>=.00001&&!s.distributed){
     // 0.3.0 rule of thumb: a real hot body plus a tight white core over dark glass.
     ctx.globalCompositeOperation=s.reduced?'source-over':'screen';
     const rim=s.reduced?[[.028,s.hot,.48]]:[[.33,s.halo,.12],[.19,s.c,.22],[.084,s.c,.77],[.023,s.hot,.92]];
     for(const [width,rgb,alpha] of rim){
       if(!route(ctx,pp,s.stops,0,hi))continue;
       ctx.lineWidth=Math.max(.65,px*width*k);ctx.strokeStyle=color(rgb,life*alpha);ctx.stroke();
     }
     if(!s.reduced){
       const wobble=s.hero?1.28:.62;
       for(const sign of [-1,1]){
         const tint=sign>0?s.foil:s.c;
         braid(ctx,pp,s.stops,hi,px*wobble,f.age,sign,1);
         ctx.lineWidth=Math.max(.7,px*.054*k);ctx.strokeStyle=color(tint,life*.22);ctx.stroke();
         ctx.lineWidth=Math.max(.65,px*.013*k);ctx.strokeStyle=color(tint,life*.81);ctx.stroke();
       }
       // One quick return pulse completes the circuit, not an extra pattern or payout.
       if(s.hero&&f.recall>=0&&f.recall<=240){
         const t=f.recall/240, pointAt=1-t, a=(1-t)**.90;
         for(const [width,col,light] of [[.19,s.foil,.58],[.043,s.hot,.86]]){
           if(!route(ctx,pp,s.stops,Math.max(0,pointAt-.025),Math.min(1,pointAt+.20)))continue;
           ctx.lineWidth=Math.max(1,px*width*k);ctx.strokeStyle=color(col,life*a*light);ctx.stroke();
         }
         bloomCross(ctx,point(pp,s.stops,pointAt),px*(.22+.22*a)*k,life*a,s.hot);
       }
       // A bright head and a separate burn-off trail (not two copies of a line).
       if(hi<1){
         const head=point(pp,s.stops,hi);
         bloom(ctx,head,px*.62*k,s.c,life*.72);
         bloomCross(ctx,head,px*.38*k,life*.97,s.hot);
         for(const [w,alpha] of [[.085,.36],[.024,.98]]){
           if(!route(ctx,pp,s.stops,Math.max(0,hi-.19),hi))continue;
           ctx.lineWidth=Math.max(.8,px*w*k);ctx.strokeStyle=color(s.hot,alpha*life);ctx.stroke();
         }
         ctx.fillStyle=color(s.hot,life);ring(ctx,head.x,head.y,Math.max(1.35,px*.030*k));ctx.fill();
       }
     }
   }
   for(let i=0;i<pp.length;i++){
     const q=f.visits[i];if(q<0)continue;
     const p=pp[i], hit=f.hot[i]*crowd,plate=life*(s.reduced?.46:.63);
     if(s.distributed&&!s.reduced){
       const age=clamp(q/320), r=px*(.31+.13*(1-(1-age)**2));
       ctx.strokeStyle=color(s.c,(.31+hit*.64)*life);
       ctx.lineWidth=Math.max(.7,px*.014);
       ctx.beginPath();ctx.moveTo(p.x-r,p.y-r*.54);ctx.lineTo(p.x-r*.63,p.y-r);ctx.lineTo(p.x+r*.63,p.y-r);ctx.lineTo(p.x+r,p.y-r*.54);
       ctx.moveTo(p.x-r,p.y+r*.54);ctx.lineTo(p.x-r*.63,p.y+r);ctx.lineTo(p.x+r*.63,p.y+r);ctx.lineTo(p.x+r,p.y+r*.54);ctx.stroke();
     }
     if(!s.reduced){
       bloom(ctx,p,px*(s.major?.64:.46),s.halo,hit*.55);
       bloom(ctx,p,px*(s.major?.35:.22),s.c,hit*.35);
       const t=clamp(q/(s.major?310:215));
       if(t<1){
         ctx.lineWidth=px*.015+1;ctx.strokeStyle=color(s.c,(1-t)**2*life*.77);
         const d=px*(.085+.34*(1-(1-t)**2))*k;
         // Decisive little four-sided cracks, cut in the cabinet's Deco geometry.
         ctx.beginPath();ctx.moveTo(p.x-d,p.y);ctx.lineTo(p.x,p.y-d*.75);ctx.lineTo(p.x+d,p.y);ctx.lineTo(p.x,p.y+d*.75);ctx.closePath();ctx.stroke();
       }
     }
     if(s.reduced){
       // A calm underline anchors the exact contributing symbol without motion.
       ctx.strokeStyle=color(s.hot,plate);ctx.lineWidth=Math.max(1,px*.017);
       ctx.beginPath();ctx.moveTo(p.x-px*.28,p.y+px*.31);ctx.lineTo(p.x+px*.28,p.y+px*.31);ctx.stroke();
     }else if(hit>.015){
       const r=clamp(q/(s.hero?510:330)), grow=1-(1-r)**3;
       bloomCross(ctx,p,px*(.20+.29*grow)*k,hit*.87,s.hot);
       for(let e=0;e<(s.hero?6:3);e++){
         const a=e*6.283/(s.hero?6:3)+i*.53;
         const rad=px*(.19+grow*.56)*(1+((i+e)%3)*.14)*k;
         const pt={x:p.x+rad*Math.cos(a),y:p.y+rad*Math.sin(a)};
         bloomCross(ctx,pt,px*(.038+(.032*(e%2)))*k,hit*(1-r)*.89,e%2?s.foil:s.hot);
       }
     }
   }
 }
 ctx.restore();
}
function lamp(s,now,toPoint){
 const f=sample(s,now);
 const p=point(s.cells.map(([c,r])=>toPoint(c,r)),s.stops,s.hero&&f.recall>=0&&f.recall<240&&!s.distributed?1-f.recall/240:f.progress);
 if(!p||f.age<0||!f.a||s.reduced)return null;
 const strongest=Math.max(f.charge*.6,...f.hot);
 return {p,level:strongest*s.strength,travel:f.arrived>=0&&f.progress<1,progress:f.progress};
}
const api={make,sample,point,draw,lamp};
if(typeof module!=='undefined')module.exports=api;
else root.BrassStrike=api;
})(globalThis);
