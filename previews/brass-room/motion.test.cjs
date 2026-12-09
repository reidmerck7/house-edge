const test=require('node:test'),assert=require('node:assert/strict');
const M=require('./motion'),S=require('./strikes');
test('reels wind up, move continuously, lock in order and settle to the dealt strip',()=>{
 for(let c=0;c<5;c++){
   const land=710+141*c;
   assert.equal(M.reel(land-1,c).done,false);
   assert.equal(M.reel(land,c).done,true);
   assert.ok(M.reel(land+43,c).offset<0);
   assert.equal(Math.abs(M.reel(land+154,c).offset),0);
   assert.equal(M.reel(land+154,c).finished,true);
   for(let t=63;t<land;t++)assert.ok(Math.abs(M.reel(t,c).offset-M.reel(t-1,c).offset)<.1);
 }
 assert.equal(M.reel(130,4,true).finished,true);
 const atlas=['a','b','c','d','e','f','g','h','i','j','k','l'];
 for(let i=-9;i<56;i++)assert.ok(atlas.includes(M.stopKey(atlas,i,2,7919)));
});
test('nudge travel is one symbol, settle completes, count-up is monotone and tiered',()=>{
 assert.equal(M.step(0,false),0);assert.equal(M.step(500,false),1);
 assert.equal(M.step(0,true),1);
 for(let i=1;i<=250;i++)assert.ok(M.count(i/250)>=M.count((i-1)/250));
 assert.equal(M.count(0),0);assert.equal(M.count(1),1);
 assert.ok(M.roll('grand')>M.roll('cascade')&&M.roll('cascade')>M.roll('clean'));
});
test('a major strike plays one answer pulse while check/full never connect unrelated cells',()=>{
 const cells=[[0,1],[1,1],[2,1],[3,1],[4,1]];
 const s=S.make({k:'line5',cells,tag:'Coin'},10);
 const point=(x,y)=>({x,y});
 assert.equal(S.sample(s,s.at+s.pre+s.move-1).recall<0,true);
 const a=s.at+s.pre+s.move+55;
 assert.ok(S.lamp(s,a,point).p.x>S.lamp(s,a+120,point).p.x);
 assert.equal(S.make({k:'check',cells},0).distributed,true);
 assert.equal(S.make({k:'full',cells},0).distributed,true);
});
