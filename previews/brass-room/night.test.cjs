const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto'), test=require('node:test'), assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('../../graphics.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(s=>s[1]);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
test('Night Shift cabinet, UI palette assets, and scoring are not replaced by the motion pass',()=>{
 assert.equal(sha(scripts[0]),'d1dbdd74a7e739af92def60ba7d5774c989fff88cc4b84eb01421fbe22247169');
 assert.equal(sha(scripts.at(-2)),'2c626cb946ad706a001d9e2cf68234f73d4b4b364dd224f21373934f82083fdf');
});
test('all 12 Night Shift symbols ship with high-resolution vector sources rather than old bitmaps',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(scripts.at(-2),ctx);
 const d=ctx.BrassArt;
 assert.equal(d.width,1680);assert.equal(d.height,1120);assert.equal(d.sprites,undefined);
 assert.deepEqual(Object.keys(d.icons).sort(),['bomb','cherry','coin','dynamite','gear','geode','lemon','moon','piggy','star','strawberry','wrench']);
 for(const s of Object.values(d.icons))assert.match(s,/viewBox="0 0 96 96"/);
});
