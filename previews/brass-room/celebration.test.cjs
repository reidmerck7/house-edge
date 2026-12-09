const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('./celebration.js');
test('grand cue is deterministic, stronger and longer; narrow layout bounds particle work',()=>{
 const a=C.make('grand',105,7919), b=C.make('grand',105,7919,true), c=C.make('cascade',105,7919);
 assert.deepEqual(C.make('grand',105,7919),a);assert.notDeepEqual(C.make('grand',105,8).bits,a.bits);
 assert.ok(a.duration>c.duration&&a.bits.length>c.bits.length&&b.bits.length<a.bits.length);
 assert.ok(C.signal(a,235)>C.signal(c,235));assert.equal(C.signal(a,100),0);
 assert.equal(C.signal(a,105+a.duration),0);
});
test('reduced motion renders no moving canvas FX and drives no light pulse',()=>{
 const a=C.make('grand',105,7919,false,true);
 assert.equal(a.bits.length,0); assert.equal(C.signal(a,200),0);
 C.draw(new Proxy({}, {get(){throw Error('Reduced motion touched canvas');}}),a,500,{},0,0);
});
test('cabinet framing enlarges the real opening without clipping marquee or playfield',()=>{
 const m=JSON.parse(fs.readFileSync(require.resolve('./assets/cabinet.json'),'utf8'));
 const prev=.5936;
 assert.ok(m.openingQuad[1][0]-m.openingQuad[0][0]>prev*1.19);
 for(const [x,y] of [...m.openingQuad,...m.titleQuad])assert.ok(x>0&&x<1&&y>0&&y<1,[x,y]);
});
