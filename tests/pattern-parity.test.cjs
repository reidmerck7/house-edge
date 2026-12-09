'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(process.env.HE_PATTERN_SOURCE||path.join(__dirname,'../index.html'),'utf8');
const core=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n')
  .split('/* HOUSE EDGE — canvas renderer:')[0];
const HE=vm.compileFunction(core+'\nreturn globalThis.HE;',['globalThis'])({});

function legacy(R){
  const B=R.board,C=R.cols,W=R.rows,out=[];
  const at=(c,r)=>{const s=B[c]&&B[c][r];return s&&!s.dead?s:null};
  const add=(k,cells)=>{const tag=HE.commonTag(cells.map(([c,r])=>at(c,r)));if(tag)out.push({k,cells,tag})};
  for(let r=0;r<W;r++){let a=0;while(a<C){let b=a;if(!at(a,r)){a++;continue}
    while(b+1<C&&HE.commonTag(Array.from({length:b+2-a},(_,i)=>at(a+i,r))))b++;
    const n=b-a+1;if(n>=3){add(n>=5?'line5':n==4?'line4':'line3',Array.from({length:n},(_,i)=>[a+i,r]));a=b+1}else a++}}
  for(let c=0;c<C;c++)add('col',Array.from({length:W},(_,r)=>[c,r]));
  for(let c=0;c+W<=C;c++){
    add('diag',Array.from({length:W},(_,i)=>[c+i,i]));
    add('diag',Array.from({length:W},(_,i)=>[c+i,W-1-i]));
  }
  if(C>=5&&W>=3)for(let c=0;c+5<=C;c++){
    add('vee',[[c,0],[c+1,1],[c+2,2],[c+3,1],[c+4,0]]);
    add('vee',[[c,2],[c+1,1],[c+2,0],[c+3,1],[c+4,2]]);
  }
  add('corner',[[0,0],[C-1,0],[0,W-1],[C-1,W-1]]);
  const ck=[],all=[];
  for(let c=0;c<C;c++)for(let r=0;r<W;r++){all.push([c,r]);if((c+r)%2===0)ck.push([c,r])}
  add('check',ck);add('full',all);return out;
}
function makeBoard(C,W,seed){
  const R=HE.newRun({unl:HE.allUnlocked()},'classic',0,seed);
  R.cols=C; R.rows=W; R.phase='decide'; R.boss=null; R.mev=null; R.pendEv=[];
  R.bag=[]; R.board=[];
  const keys=['cherry','lemon','coin','mouse','fish','star','joker','planet','bomb','dynamite','pickaxe','geode','wrench','ghost','cash'];
  for(let c=0;c<C;c++){
    const col=[];R.board.push(col);
    for(let r=0;r<W;r++){
      const s=HE.rand(R)<.12?null:HE.newSym(R,keys[Math.floor(HE.rand(R)*keys.length)]);
      if(s){if(HE.rand(R)<.1)s.e='cursed';if(HE.rand(R)<.08)s.wildT=1;R.bag.push(s)}
      col.push(s);
    }
  }
  return R;
}
test('shared geometry matches old pattern list, order and count on all cabinet sizes',()=>{
  for(const [c,r] of [[4,3],[5,3],[6,3],[5,4],[6,4]])for(let i=1;i<=500;i++){
    const R=makeBoard(c,r,i*7919);
    if(i%4===0&&R.board[1][1])R.board[1][1].dead=1;
    assert.deepEqual(HE.findPatterns(R),legacy(R),[c,r,i].join('/'));
  }
});
test('shared geometry preserves actual payout and scoring timeline on mixed boards',()=>{
  const canonical=HE.findPatterns;
  for(let i=1;i<=500;i++){
    const R=makeBoard(i%2?5:6,i%3?3:4,i*7919);
    const clone=()=>HE.deserialize(HE.serialize(R));
    const a=HE.score(clone());
    HE.findPatterns=legacy;
    let b;
    try {b=HE.score(clone())} finally {HE.findPatterns=canonical}
    assert.deepEqual(a,b,'seed '+i);
  }
});
test('near match reports the exact same five-cell jackpot template the scorer will match',()=>{
  const R=makeBoard(5,3,7);R.board.forEach(col=>col.fill(null));
  for(const c of [0,1,2,3])R.board[c][0]=HE.newSym(R,c===3?'joker':'cherry');
  const n=HE.nearPatterns(R).find(p=>p.k==='line5');
  assert.equal(n.tag,'Food');assert.deepEqual(n.gap,[4,0]);
  assert.equal(HE.lastReelTease(R),true);
  R.board[n.gap[0]][n.gap[1]]=HE.newSym(R,'lemon');
  assert.deepEqual(HE.findPatterns(R).find(p=>p.k==='line5').cells,n.cells);
  assert.ok(!HE.nearPatterns(R).some(p=>p.k==='line5'));
});
test('near match only uses visible board information; no mutation or reserve reads',()=>{
  const R=makeBoard(6,4,11), before=HE.serialize(R);
  const broad=HE.nearPatterns(R), rest=R.rest;
  Object.defineProperty(R,'rest',{get(){throw Error('near matching must not inspect the reserve')},configurable:true});
  assert.deepEqual(HE.nearPatterns(R),broad);
  Object.defineProperty(R,'rest',{value:rest,writable:true,configurable:true,enumerable:true});
  assert.equal(HE.serialize(R),before);
});
