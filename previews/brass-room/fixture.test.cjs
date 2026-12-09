const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const orig=fs.readFileSync(process.env.HE_HTML||'../../index.html','utf8');
const build=fs.readFileSync('fixtures.js','utf8');
const eng=orig.slice(orig.indexOf('/* HOUSE EDGE — game data'),orig.indexOf('/* HOUSE EDGE — canvas renderer:'));
const {H,F}=new Function(eng+'\n'+build+'\nreturn {H:HE,F:BrassFixtures}')();
const replay=(scene,nudge=false)=>{
 const R=F.prepare(scene);
 if(nudge)assert.equal(H.nudge(R,4,1),true);
 return H.score(R);
};
test('same prepared regular spin replays deterministically without a jackpot or bomb',()=>{
 const a=replay('ordinary'),b=replay('ordinary');
 assert.deepEqual(a,b);
 assert.ok(a.pay>=1);
 assert.ok(!a.ev.some(e=>e.t==='boom'||e.t==='pat'&&e.k==='line5'));
});
test('nudge genuinely changes the payout',()=>{
 const before=replay('nudge'), after=replay('nudge',true);
 assert.ok(!before.pats.some(p=>p.k==='line5'));
 assert.ok(after.pats.some(p=>p.k==='line5'));
 assert.ok(after.pay>before.pay);
});
test('Bomb chain and Jackpot use scoring events, not canned rewards',()=>{
 const bomb=replay('bomb'),jackpot=replay('jackpot');
 assert.ok(bomb.ev.filter(e=>e.t==='boom').length>=2);
 assert.ok(bomb.ev.some(e=>e.t==='destroy'&&e.tmp));
 assert.ok(bomb.ev.some(e=>e.t==='destroy'&&!e.tmp));
 assert.ok(jackpot.ev.some(e=>e.t==='pat'&&e.k==='line5'));
 for(const res of [bomb,jackpot])assert.equal(res.ev.find(e=>e.t==='payout').pay,res.pay);
});
test('V showcase is a real Tool pattern and not a Jackpot',()=>{
 const v=replay('relay');
 assert.ok(v.pats.some(p=>p.k==='vee'&&p.tag==='Tool'));
 assert.ok(!v.pats.some(p=>p.k==='line5'));
});
const target=process.env.HE_PREVIEW_HTML||'../../graphics.html';
if(fs.existsSync(target))test('all standalone HTML script blocks parse',()=>{
 const html=fs.readFileSync(target,'utf8');
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.equal(scripts.length,10);
 assert.equal(scripts[0][1],eng,'Presentation-only build must use the exact balanced engine');
 scripts.forEach((s,i)=>new vm.Script(s[1],{filename:'preview block '+i}));
});
