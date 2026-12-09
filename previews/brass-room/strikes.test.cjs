const test=require('node:test'), assert=require('node:assert/strict');
const S=require('./strikes.js'), P=require('./projection.js');
const points=[[0,0],[1,1],[2,2],[3,1],[4,0]];
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
test('a strike charges, follows only the factually scored cells, and fades',()=>{
 const e={k:'vee',cells:points};
 const a=S.make(e,180);
 assert.deepEqual(a.cells,points);
 assert.equal(S.sample(a,a.at-1).a,0);
 assert.ok(S.sample(a,a.at+a.pre/2).charge>0);
 assert.deepEqual(S.sample(a,a.at+a.pre+a.move*.38).visits.map(t=>t>=0),[true,true,false,false,false]);
 assert.deepEqual(S.sample(a,a.at+a.pre+a.move).visits.map(t=>t>=0),[true,true,true,true,true]);
 assert.equal(S.sample(a,a.end+1).a,0);
});
test('jackpot has a longer pause and reduced motion removes traveling heat',()=>{
 const a=S.make({k:'line5',cells:points},0),b=S.make({k:'vee',cells:points},0),c=S.make({k:'line5',cells:points},0,true);
 assert.ok(a.gap>b.gap&&a.move>b.move);
 assert.equal(c.move,0);
 assert.equal(S.lamp(c,20,(x,y)=>({x,y})),null);
});
test('the plane projection exactly lines up all four inner cabinet corners',()=>{
 const r={x:.16,y:.25,w:.68,h:.63},q=[[.17160,.25238],[.76519,.25860],[.76331,.83875],[.17384,.80977]];
 const p=P.make(r,q);
 const a=[[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]];
 const w=920,h=590, css=p.css(w,h).replace(/^matrix3d\(/,'').replace(/\)$/,'').split(',').map(Number);
 a.forEach(([x,y],i)=>{
  const r=p.pos(x,y),d=1+css[3]*x*w+css[7]*y*h;
  approx(r.x,q[i][0]);approx(r.y,q[i][1]);
  approx((css[0]*x*w+css[4]*y*h+css[12])/d/w,r.x);
  approx((css[1]*x*w+css[5]*y*h+css[13])/d/h,r.y);
 });
});
