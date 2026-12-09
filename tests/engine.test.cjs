'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for (const [i,code] of scripts.entries()) new vm.Script(code,{filename:'index.html script '+i});
const sandbox = vm.createContext({});
const end = scripts[0].indexOf('/* HOUSE EDGE — canvas renderer');
assert.ok(end>0);
vm.runInContext(scripts[0].slice(0,end),sandbox);
const HE=sandbox.HE;
const run=(kit='open',extra={})=>HE.newRun({kit,...extra},'classic',0,209);
const plain=x=>JSON.parse(JSON.stringify(x));
function board(R, columns){
  R.phase='decide';R.boss=null;R.mev=null;R.cols=columns.length;R.rows=columns[0].length;
  R.bag=[];
  R.board=columns.map(col=>col.map(k=>{
    if(!k)return null;
    const s=HE.newSym(R,k);R.bag.push(s);return s;
  }));
  R.rest=[];R.held=[];R.pendEv=[];R.disabled=-1;
  return R.board;
}

test('starter packages are reproducible and give different engines',()=>{
  for(const [kit,k] of Object.entries({harvest:'strawberry',eclipse:'moon',demolition:'bomb'})){
    const a=run(kit), b=run(kit);
    assert.ok(a.bag.some(s=>s.k===k));
    assert.equal(HE.rent(a),130);
    assert.equal(HE.rentAt(a,1),330);
    HE.deal(a);HE.deal(b);
    assert.deepEqual(plain(a.board),plain(b.board));
    HE.score(a);HE.score(b);
    assert.deepEqual(plain(a.stats),plain(b.stats));
  }
  for(const mode of ['daily','vs']){
    const r=run('demolition',{[mode]:true});
    assert.equal(r.kit,'open');assert.ok(!r.bag.some(s=>s.k==='bomb'));
    assert.equal(HE.rentAt(r,1),470);assert.equal(HE.rigcraftOn(r),false);
  }
});

test('a blast can clear Debt from the current board without forgiving it',()=>{
  const r=run(), B=board(r,[['bomb'],['debt'],['coin']]);
  const debt=B[1][0];
  r.active={k:'detonate',ch:4};
  assert.equal(HE.useActive(r,{c:1,r:0}),false);
  const out=HE.score(r);
  assert.ok(r.bag.includes(debt));
  assert.equal(r.stats.temporaryBlasts,1);
  assert.equal(r.stats.destroyed,0);
  assert.ok(out.ev.some(e=>e.t==='destroy'&&e.k==='debt'&&e.tmp));
});

test('permanently broken pieces count separately and fire their death effect',()=>{
  const r=run(), B=board(r,[['bomb'],['geode'],['coin']]);
  const out=HE.score(r);
  assert.ok(!r.bag.includes(B[1][0]));
  assert.equal(r.stats.destroyed,1);assert.equal(r.stats.temporaryBlasts,0);
  assert.equal(out.ev.filter(e=>e.t==='spawn').length,2);
});

test('Copycat copies final-stage scoring, not a disabled relic or passive',()=>{
  for(const [k,disabled,m] of [['snowball',-1,5],['snowball',1,1],['telescope',-1,1]]){
    const r=run();board(r,[['coin',null],[null,null]]);
    r.relics=[{k:'copycat'},{k,s:2}];r.disabled=disabled;
    assert.equal(HE.score(r).M,m);
  }
});

test('jackpot is a five-cell shared-tag horizontal match, and Wild bridges',()=>{
  const r=run();board(r,[['cherry',null],['lemon',null],['joker',null],['cheese',null],['apple',null]]);
  assert.ok(HE.findPatterns(r).some(p=>p.k==='line5'&&p.tag==='Food'));
  r.board[2][0]=HE.newSym(r,'coin');
  assert.ok(!HE.findPatterns(r).some(p=>p.k==='line5'));
});

test('save restores held symbol identity and workshop state without losing the ledger',()=>{
  const r=run('eclipse');
  r.shift=1;r.phase='doors';
  assert.equal(HE.rigSet(r,'Cosmic','guide',1),true);
  HE.startShift(r);HE.deal(r);HE.score(r);HE.pickChoices(r);HE.skipPick(r);
  assert.equal(HE.toggleHold(r,0),true);
  r.shiftLedger=[{shift:0,rent:130,earned:210,peak:80,credit:0}];
  const loaded=HE.deserialize(HE.serialize(r));
  assert.equal(loaded.rigcraft.kind,'guide');assert.equal(loaded.shiftLedger[0].peak,80);
  assert.equal(loaded.board[0][0],loaded.bag.find(s=>s.u===loaded.board[0][0].u));
  const u=loaded.board[0][0].u;
  HE.deal(loaded);assert.equal(loaded.board[0][0].u,u);
});

test('focused draft survives a reroll while other choices remain open',()=>{
  const r=run('harvest');r.shift=1;r.phase='doors';
  assert.equal(HE.rigSet(r,'Food','guide',0),true);
  HE.startShift(r);HE.deal(r);HE.score(r);
  const picks=HE.pickChoices(r), focused=r.rigcraft.offer;
  assert.equal(picks.length,3);assert.ok(picks.includes(focused));
  assert.ok(HE.SYM[focused].tags.includes('Food'));
  assert.ok(HE.rerollPick(r).includes(focused));
});

test('rent ledger distinguishes spending cash, earned quota, and best spin',()=>{
  const r=run();
  Object.assign(r,{phase:'rent',money:180,earn:155,shiftBest:100,credit:0});
  const info=HE.payRent(r,false);
  assert.equal(info.rent,130);assert.equal(r.money,50);
  assert.equal(r.shiftLedger[0].earned,155);assert.equal(r.shiftLedger[0].peak,100);
  assert.equal(r.stats.largestShiftShare,100/155);
});

test('routes persist for two shifts and affect quota but not shop prices',()=>{
  const r=run(); r.shift=1; r.phase='doors';
  assert.ok(HE.routePending(r));
  assert.equal(HE.enterDoor(r,'shop'),false);
  assert.equal(HE.chooseRoute(r,'tunnel'),true);
  assert.equal(HE.chooseRoute(r,'velvet'),false);
  assert.equal(HE.rentAt(r,1),290);assert.equal(HE.rentAt(r,2),600);
  assert.equal(HE.rentAt(r,3),1400);assert.equal(HE.unit(r),330);
  const a=HE.deserialize(HE.serialize(r)); HE.startShift(a);
  assert.equal(a.holds,0);assert.equal(a.nudges,2);
});

test('Auditor cap is movable once; an audit does not remove Pattern Mult',()=>{
  const mk=()=>{
    const r=run();r.shift=2;
    const b=board(r,Array.from({length:3},()=>Array.from({length:3},()=>null)));
    r.boss='auditor';r.nudges=2;
    const c=HE.auditCol(r);
    for(let i=0;i<3;i++){const s=HE.newSym(r,'cash');s.g=8;b[c][i]=s;r.bag.push(s)}
    return r;
  };
  const a=mk();const taxed=HE.score(a);assert.equal(taxed.C,6);assert.equal(taxed.M,4);
  const b=mk();assert.equal(HE.moveAudit(b),true);assert.equal(HE.moveAudit(b),false);
  assert.equal(b.nudges,1);const uncapped=HE.score(b);
  assert.ok(uncapped.C>taxed.C);assert.equal(uncapped.M,taxed.M);
});

test('a High Limit seal occupies a marked reel and is removable with a nudge',()=>{
  const r=HE.newRun({},'classic',5,20);
  const col=HE.stakeSealCol(r);
  HE.deal(r);
  assert.equal(r.board[col].at(-1).k,'houseseal');assert.ok(!r.bag.some(s=>s.k==='houseseal'));
  r.nudges=1;assert.equal(HE.nudge(r,col,1),true);
  assert.equal(HE.stakeRule(r),-1);
});

test('Balance Lab scales Classic solo late rent, including a planned route',()=>{
  const r=run();
  assert.deepEqual(Array.from({length:9},(_,i)=>HE.rentAt(r,i)),[130,330,680,1400,2465,4407,7984,14616,26622]);
  assert.equal(HE.rentAt(r,4,HE.ROUTE.tunnel),Math.round(HE.nice(2900*.88)*.85));
  assert.equal(HE.rentAt(r,4,HE.ROUTE.velvet),Math.round(HE.nice(2900*1.15)*.85));
  assert.equal(HE.rentAt({...r,mk:'neon'},4),2900);
  assert.equal(HE.rentAt({...r,endless:1},4),2900);
  for (const mode of ['daily','vs']) {
    const other=run('open',{[mode]:true});
    const reroute=HE.rentAt(other,4);
    assert.equal(reroute,HE.nice(HE.T.rentBase*Math.pow(HE.T.rentGrow,4)));
  }
});

test('Star caps its bonus per trigger only in Classic solo',()=>{
  for(const [r,count,expected] of [
    [run(),0,0],[run(),2,2],[run(),9,3],
    [run('open',{daily:true}),9,9],[run('open',{vs:true}),9,9],
    [{...run(),mk:'neon'},9,9]
  ]) {
    let paid=0;
    HE.SYM.star.fx({R:r,count:(tag)=>{assert.equal(tag,'Cosmic');return count},addC:n=>paid+=n});
    assert.equal(paid,expected);
  }
});

test('Wrecking Crew starts with a Wrench–Gear engine without increasing bag size',()=>{
  const r=run('demolition');
  assert.equal(r.bag.length,11);
  for(const key of ['bomb','hammer','wrench','gear','geode','piggy']) {
    assert.ok(r.bag.some(s=>s.k===key),key);
  }
  assert.ok(!r.bag.some(s=>s.k==='can'));
});
