'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
function engine(file){
  const html=fs.readFileSync(file,'utf8');
  const src=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n').split('/* HOUSE EDGE — canvas renderer:')[0];
  return vm.compileFunction(src+'\nreturn globalThis.HE;',['globalThis'])({});
}
const base=engine(process.argv[2]||path.join(__dirname,'../baseline-041.html'));
const next=engine(process.argv[3]||path.join(__dirname,'../index.html'));
const modeArgs={solo:['classic',{}],daily:['classic',{daily:true}],versus:['classic',{vs:true}],alternate:['orchard',{}]};
function count(HE,[machine,meta]){
  const found={drafts:0,shops:0,focused:0};
  const identity=[];
  for(let i=1;i<=500;i++){
    const R=HE.newRun({unl:HE.allUnlocked(),...meta},machine,0,i*7919);
    R.shift=1;R.phase='pick';R.spin=1;
    const draft=HE.pickChoices(R);
    if(draft.includes('star'))found.drafts++;
    R.phase='shop';
    const shop=HE.makeShop(R).syms;
    if(shop.some(x=>x.k==='star'))found.shops++;
    identity.push({draft,shop});
    R.phase='doors';
    if(HE.rigSet(R,'Cosmic','guide',0)){
      R.phase='pick';R.spin=1;
      HE.pickChoices(R);
      if(R.rigcraft.offer==='star')found.focused++;
    }
  }
  return {found,identity};
}
for(const [mode,args] of Object.entries(modeArgs)){
  const old=count(base,args), current=count(next,args);
  if(mode!=='solo')assert.deepEqual(current.identity,old.identity);
  else{
    assert.ok(current.found.drafts<old.found.drafts);
    assert.ok(current.found.shops<old.found.shops);
    assert.equal(current.found.focused,old.found.focused);
    const price=r=>r.identity.flatMap(x=>x.shop).find(x=>x.k==='star').p;
    assert.equal(price(old),40);assert.equal(price(current),73);
    console.log('Classic solo ordinary Star price before discounts: $'+price(old)+' -> $'+price(current));
  }
  console.log(mode+': '+JSON.stringify(old.found)+' -> '+JSON.stringify(current.found));
}
