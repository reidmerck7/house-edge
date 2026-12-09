const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto'), test=require('node:test'), assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('../../graphics.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(s=>s[1]);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
test('Encore strike and celebration modules are untouched in the shipped build',()=>{
 assert.equal(sha(scripts[5]),'71deb25a92af4c1332d15c306054ad425ddeaae4c3e97a3aab1705a587c2f80f');
 assert.equal(sha(scripts[6]),'ce441d772e2d3348f055dbed8e240e8a710cccfc78db0dd63a272491856e0344');
});
test('all 12 Night Shift symbols ship with high-resolution vector sources rather than old bitmaps',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(scripts.at(-2),ctx);
 const d=ctx.BrassArt;
 assert.equal(d.width,1680);assert.equal(d.height,1120);assert.equal(d.sprites,undefined);
 assert.deepEqual(Object.keys(d.icons).sort(),['bomb','cherry','coin','dynamite','gear','geode','lemon','moon','piggy','star','strawberry','wrench']);
 for(const s of Object.values(d.icons))assert.match(s,/viewBox="0 0 96 96"/);
});
