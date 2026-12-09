/* Project the reel plane into the four photographed inner-corner reference points. */
((root)=>{
'use strict';
function make(rect,corners){
 if(!rect||!corners||corners.length!==4)throw Error('Four projected corners required');
 const q=corners.map(p=>Array.isArray(p)?{x:p[0],y:p[1]}:p);
 const [a,b,c,d]=q;
 const defectX=a.x-b.x+c.x-d.x,defectY=a.y-b.y+c.y-d.y;
 const dx1=b.x-c.x,dx2=d.x-c.x,dy1=b.y-c.y,dy2=d.y-c.y;
 const det=dx1*dy2-dx2*dy1;
 if(!Number.isFinite(det)||Math.abs(det)<1e-8)throw Error('Degenerate projected reel aperture');
 const g=(defectX*dy2-dx2*defectY)/det,h=(dx1*defectY-defectX*dy1)/det;
 const p=b.x*(g+1)-a.x,qx=d.x*(h+1)-a.x,r=b.y*(g+1)-a.y,s=d.y*(h+1)-a.y;
 const i=1/rect.w,j=1/rect.h,u=-rect.x*i,v=-rect.y*j;
 const aa=p*i,bb=qx*j,cc=p*u+qx*v+a.x,dd=r*i,ee=s*j,ff=r*u+s*v+a.y,gg=g*i,hh=h*j,ii=g*u+h*v+1;
 function pos(x,y){
  const z=gg*x+hh*y+ii;
  return{x:(aa*x+bb*y+cc)/z,y:(dd*x+ee*y+ff)/z};
 }
 function css(w,height){
  if(!w||!height||Math.abs(ii)<1e-8)return '';
  const m=[aa,dd*height/w,0,gg/w,bb*w/height,ee,0,hh/height,0,0,1,0,cc*w,ff*height,0,ii];
  return 'matrix3d('+m.map(n=>(n/ii).toFixed(12)).join(',')+')';
 }
 return{pos,css};
}
if(typeof module!=='undefined')module.exports={make};
else root.BrassProjection={make};
})(globalThis);
