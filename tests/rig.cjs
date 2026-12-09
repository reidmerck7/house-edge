'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../index.html'),'utf8');
/* Core definitions are deliberately isolated from the renderer and all UI. */
const js=[...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
const defs=js.split('/* HOUSE EDGE — canvas renderer:')[0];
const sandbox=vm.createContext({console});
new vm.Script(defs).runInContext(sandbox);
const HE=sandbox.HE;
HE.evRate=()=>0;
const newRun=() => HE.newRun({unl:HE.allUnlocked()},'classic',0,13579);
const workshop=(kind,tag='Food',c=1)=>{
  const R=newRun();
  assert(!HE.rigSet(R,tag,kind,c),'cannot install before intermission');
  R.shift=1;R.phase='doors';
  assert(HE.rigSet(R,tag,kind,c));
  assert(!HE.rigSet(R,tag,'guide',0),'cannot stack rigs');
  return R;
};
{
  const R=workshop('guide');R.phase='pick';R.spin=1;
  const key=HE.pickChoices(R)[0], seedBefore=R.rs;
  assert(HE.SYM[key].tags.includes('Food'));
  assert.equal(HE.rerollPick(R)[0],key);
  assert.equal(R.rs,seedBefore,'focused offers do not alter the scoring RNG');
  R.spin=2;assert.equal(HE.rigFocusedPick(R),null,'only first draft gets its guarantee');
  assert(HE.rigGuide(R,1));assert(!HE.rigGuide(R,0));
  R.boss='blackout';assert(!HE.rigGuide(R,1));R.boss=null;
  HE.makeShop(R);const same=R.shop.syms.find(s=>s.focus);
  assert(same&&HE.SYM[same.k].tags.includes('Food'));
  R.money=1e6;assert(HE.buy(R,'syms',R.shop.syms.indexOf(same)));
  HE.makeShop(R,1);assert(!R.shop.syms.some(s=>s.focus),'buyer cannot rebuy focused offer by rerolling');
  assert.equal(HE.deserialize(HE.serialize(R)).rigcraft.focus,'Food');
}
{
  let R=workshop('brake');
  HE.startShift(R);assert(HE.deal(R));HE.score(R);HE.pickChoices(R);HE.skipPick(R);
  // Avoid dependence on a random initial board or effects.
  R.board=Array.from({length:R.cols},(_,c)=>Array.from({length:R.rows},(_,r)=>R.bag[c*R.rows+r]||null));
  const before=R.holds,pinned=R.board[1][1];
  assert(HE.rigTarget(R,1));assert.equal(R.holds,before-1);
  assert(!HE.toggleHold(R,1),'cannot also hold the whole pinned reel');
  assert(HE.rigCancel(R));assert.equal(R.holds,before);
  assert(HE.rigTarget(R,1));R=HE.deserialize(HE.serialize(R));
  assert(HE.deal(R));assert.equal(R.board[1][1].u,pinned.u);
  assert.equal(R.board.flat().filter(s=>s?.u===pinned.u).length,1,'pin never adds a duplicate');
  assert.equal(R.rigcraft.pin,null);
}
{
  const R=workshop('fuse','Tool',3);
  HE.startShift(R);R.phase='decide';
  const bomb=HE.newSym(R,'bomb'),coin=HE.newSym(R,'coin'),piggy=HE.newSym(R,'piggy');
  piggy.g=13;R.bag=[bomb,coin,piggy];
  R.board=Array.from({length:R.cols},()=>new Array(R.rows).fill(null));
  R.board[1][0]=coin;R.board[3][0]=bomb;R.board[2][0]=piggy;
  assert(HE.rigTarget(R,0));
  const result=HE.score(R);
  const trigs=result.ev.filter(e=>e.t==='trig'&&!e.cd);
  assert.equal(trigs[0].c,3);
  assert.equal(trigs.filter(e=>e.c===3&&e.r===0&&e.depth===0).length,1,'no second ordinary fuse trigger');
  assert.equal(R.rigcraft.firedShift,1);
  R.phase='decide';
  assert(!HE.rigTarget(R,0),'the same shift cannot fire again');
  R.shift=2;HE.startShift(R);R.phase='decide';R.board=Array.from({length:R.cols},()=>new Array(R.rows).fill(null));
  R.board[3][0]=bomb;assert(HE.rigTarget(R,0),'fuse recharges on next shift');
  R.board[3][0]=null;HE.score(R);assert.equal(R.rigcraft.firedShift,1,'an unlanded target does not spend the fuse');
}
{
  for(const flag of ['daily','vs']){
    const R=newRun();R[flag]=true;R.shift=1;R.phase='doors';
    assert(!HE.rigSet(R,'Food','guide',0));
    assert.equal(HE.rigFocusedPick(R),null);
    HE.makeShop(R);assert(!R.shop.syms.some(s=>s.focus));
  }
}
console.log('Rigging Bench: Guide, focused draft/shop, Brake+save, Fuse, and daily/versus isolation passed.');
