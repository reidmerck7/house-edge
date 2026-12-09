/* Pattern choreography. Render-only: inputs are scored cells, not the run state. */
((root)=>{
'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const color=(rgb,a)=>`rgba(${rgb.join(',')},${clamp(a)})`;
const metals={
 small:{c:[214,145,74],halo:[137,67,32],hot:[255,235,195],pre:125,move:295,hold:130,decay:355,gap:525,strength:.54},
 major:{c:[242,174,92],halo:[175,80,30],hot:[255,244,205],pre:177,move:550,hold:220,decay:560,gap:950,strength:.93},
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
 const data=reduced?{...base,pre:0,move:0,hold:240,decay:300,gap:320}:base;
 return{cells,stops,...data,at,end:at+data.pre+data.move+data.hold+data.decay,shot:new Set(),major,reduced,key:event.k};
}
function sample(s,now){
 const age=now-s.at, arrived=age-s.pre, done=s.pre+s.move;
 const progress=s.move?clamp(arrived/s.move):+(arrived>=0);
 const charge=s.pre>0&&age>=0&&arrived<0?Math.sin(clamp(age/s.pre)*Math.PI/2):0;
 const after=age-done-s.hold, a=age<0?0:after<=0?1:clamp(1-after/s.decay)**1.8;
 const visits=s.stops.map(p=>arrived-s.move*p);
 const hot=visits.map(t=>t<0?0:Math.exp(-t/(s.major?285:205))*a);
 return{age,arrived,progress,charge,a,visits,hot};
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
function ring(ctx,x,y,r){
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
}
function bloom(ctx,p,r,rgb,a){
 if(a<.006||r<.1)return;
 const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
 g.addColorStop(0,color(rgb,a));g.addColorStop(.31,color(rgb,a*.46));g.addColorStop(1,color(rgb,0));
 ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
}
function draw(ctx,s,now,toPoint,scale){
 const f=sample(s,now);
 if(f.age<0||f.a<=0||!s.cells.length)return;
 const pp=s.cells.map(([c,r])=>toPoint(c,r));
 const px=Math.max(1,scale),k=s.major?1:.73, life=f.a;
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
   if(hi>=.00001){
     // Soft light in the glass, colored body, paired copper rails, tight filament.
     for(const [width,rgb,alpha] of [[.26,s.halo,.11],[.16,s.halo,.18],[.093,s.c,.23],[.049,s.c,.68],[.018,s.hot,.76]]){
       if(!route(ctx,pp,s.stops,0,hi))continue;
       ctx.lineWidth=Math.max(.65,px*width*k);ctx.strokeStyle=color(rgb,life*alpha*(s.reduced?.64:1));ctx.stroke();
     }
     if(!s.reduced){
       for(const sign of [-1,1]){
         ctx.save();ctx.translate(0,sign*px*.037*k);
         if(route(ctx,pp,s.stops,0,hi)){
           ctx.setLineDash([px*.10,px*.06]);ctx.lineDashOffset=-f.progress*px*.5;
           ctx.lineWidth=Math.max(.6,px*.009);ctx.strokeStyle=color(s.c,life*.54*k);ctx.stroke();
         }
         ctx.restore();
       }
       // A bright head and a separate burn-off trail (not two copies of a line).
       if(hi<1){
         const head=point(pp,s.stops,hi);
         bloom(ctx,head,px*.41*k,s.c,life*.62);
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
     const p=pp[i], hit=f.hot[i],plate=f.a*(s.reduced?.46:.63);
     if(!s.reduced){
       bloom(ctx,p,px*(s.major?.64:.46),s.halo,hit*.55);
       bloom(ctx,p,px*(s.major?.35:.22),s.c,hit*.35);
       const t=clamp(q/(s.major?310:215));
       if(t<1){
         ctx.lineWidth=px*.015+1;ctx.strokeStyle=color(s.c,(1-t)**2*life*.77);
         ring(ctx,p.x,p.y,px*(.085+.30*(1-(1-t)**2))*k);ctx.stroke();
       }
     }
     // Engraved socket index: four tipped corners instead of a full box over art.
     const sz=px*.105*k;
     ctx.strokeStyle=color(s.hot,plate);ctx.lineWidth=Math.max(.8,px*.008);
     ctx.beginPath();
     ctx.moveTo(p.x-sz,p.y);ctx.lineTo(p.x,p.y-sz);ctx.lineTo(p.x+sz,p.y);
     ctx.lineTo(p.x,p.y+sz);ctx.closePath();ctx.stroke();
     if(s.major&&!s.reduced){
       ctx.setLineDash([px*.025,px*.023]);ctx.strokeStyle=color(s.c,plate*.83);
       ring(ctx,p.x,p.y,sz*1.74);ctx.stroke();ctx.setLineDash([]);
     }
   }
 }
 ctx.restore();
}
function lamp(s,now,toPoint){
 const f=sample(s,now);
 const p=point(s.cells.map(([c,r])=>toPoint(c,r)),s.stops,f.progress);
 if(!p||f.age<0||!f.a||s.reduced)return null;
 const strongest=Math.max(f.charge*.6,...f.hot);
 return {p,level:strongest*s.strength,travel:f.arrived>=0&&f.progress<1,progress:f.progress};
}
const api={make,sample,point,draw,lamp};
if(typeof module!=='undefined')module.exports=api;
else root.BrassStrike=api;
})(globalThis);
