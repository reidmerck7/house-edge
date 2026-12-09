// House Edge deterministic balance bench, adapted from Claude's sim2.cjs.
// Loads the rules bundled in a trusted local game revision. No writes or network.
// Use the same seed offset, seed count, variant and policy for paired comparisons.
// usage: node sim2.cjs index.html [seeds]
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const SRC=fs.readFileSync(process.argv[2]||path.join(__dirname,'../index.html'),'utf8');
const N=Number(process.argv[3]??150);
const offset=Number(process.env.HE_SEED_OFFSET??0);
if(!Number.isSafeInteger(N)||N<1||!Number.isSafeInteger(offset)||offset<0||N+offset>1000000) {
  throw new Error('Use a positive seed count and a nonnegative HE_SEED_OFFSET, with sum <= 1000000.');
}
const JS=[...SRC.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n').split('/* HOUSE EDGE — canvas renderer:')[0];
function load(variant){
  let js=JS;if(variant.planetShift){const a="if(!st.flags['pl_'+p.k]&&";if(!js.includes(a))throw 'planet hook missing';js=js.replace(a,"if(!st.flags['pl_'+p.k]&&(R.plShift=R.plShift||{})[p.k]!==R.shift&&").replace("{st.flags['pl_'+p.k]=1;","{st.flags['pl_'+p.k]=1;R.plShift[p.k]=R.shift;")}
  const HE=vm.compileFunction(js+'\nreturn globalThis.HE;', ['globalThis','console'])({},console);HE.evRate=()=>0;
  if(variant.rent){const orig=HE.rentAt;HE.rentAt=(R,s)=>{let v=orig(R,s);for(let i=4;i<=s;i++)v*=variant.rent;return Math.round(v)}}
  if(variant.cap!=null){ // cap retriggers sourced from Moon/Sun per spin (all Moons/Suns combined)
    let used=0;const os=HE.score;HE.score=function(R){used=0;return os.apply(this,arguments)};
    for(const k of ['moon','sun']){const f=HE.SYM[k].fx;HE.SYM[k].fx=x=>{const rt=x.retrig;x.retrig=(c,r)=>{if(used>=variant.cap)return;used++;rt(c,r)};try{f(x)}finally{x.retrig=rt}}}
  }
  if(variant.noEclipse){HE.SYM.sun.fx=x=>x.col().forEach(a=>{if(a.s.k!='moon'&&a.s.k!='sun')x.retrig(a.c,a.r)})}
  if(variant.starRare!=null)HE.SYM.star.r=variant.starRare;
  if(variant.starCap!=null)HE.SYM.star.fx=x=>x.addC(Math.min(variant.starCap,x.count('Cosmic')));
  if(variant.starAdj){HE.SYM.star.fx=x=>x.addC(x.adjT('Cosmic').length)}
  if(variant.ban){const o=HE.newRun;HE.newRun=function(m,...a){const R=o.call(this,m,...a);R.unl.sym=R.unl.sym.filter(k=>!variant.ban.includes(k));return R}}
  if(variant.kitSwap)Object.assign(HE.KITS[variant.kitSwap.k],variant.kitSwap.v);
  return HE;
}
const BAD=new Set(['Junk','Cursed']);
function targetTag(HE,R,st){
  const kt=HE.KITS[R.kit].tag; if(st.forceTag)return st.forceTag; if(kt)return kt;
  if(st.tag)return st.tag;
  const cnt={};for(const s of R.bag)for(const t of HE.SYM[s.k].tags)if(!BAD.has(t))cnt[t]=(cnt[t]||0)+1;
  // Open Draft: commit once any tag reaches 4 pieces
  const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  if(best&&best[1]>=4&&R.bag.length>=12){st.tag=best[0];(globalThis.TAGS=globalThis.TAGS||{})[best[0]]=(globalThis.TAGS[best[0]]||0)+1;}
  return best?best[0]:null;
}
const has=(HE,k,t)=>HE.SYM[k].tags.includes(t);
function draft(HE,R,st,pol){
  if(pol=='skip')return HE.skipPick(R);
  const tag=targetTag(HE,R,st);
  for(let tries=0;tries<2;tries++){
    const ch=R.choices||HE.pickChoices(R);
    const on=ch.filter(k=>tag&&has(HE,k,tag)&&!HE.SYM[k].tags.some(t=>BAD.has(t))).sort((a,b)=>HE.SYM[b].r-HE.SYM[a].r);
    if(on.length)return HE.takePick(R,on[0]);
    if(!st.tag&&!HE.KITS[R.kit].tag&&R.bag.length<14){const best=ch.filter(k=>!HE.SYM[k].tags.some(t=>BAD.has(t))).sort((a,b)=>HE.SYM[b].r-HE.SYM[a].r)[0];if(best)return HE.takePick(R,best)}
    if(R.rerolls>1&&HE.rerollPick(R))continue; break;
  }
  return HE.skipPick(R);
}
function clone(HE,R){return HE.deserialize(HE.serialize(R))}
function evalPay(HE,R){const C=clone(HE,R);const res=HE.score(C);return res?res.pay:0}
function decide(HE,R,st,pol){
  if(pol==='build'&&R.nudges>0){
    // fair nudge: incoming piece unknown to player, so average over reshuffled reserves
    const base=evalPay(HE,R);let best=null;
    for(let c=0;c<R.cols;c++)for(const d of [1,-1]){
      let sum=0;const K=3;
      for(let k=0;k<K;k++){const C=clone(HE,R);C.rs=(C.rs^(k*2654435761+c*97+d))|0;
        for(let i=C.rest.length-1;i>0;i--){const j=Math.floor(HE.rand(C)*(i+1));[C.rest[i],C.rest[j]]=[C.rest[j],C.rest[i]]}
        HE.nudge(C,c,d);const r=HE.score(C);sum+=r?r.pay:0}
      const ev=sum/K;if(ev>base*1.1&&(!best||ev>best.ev))best={c,d,ev};
    }
    if(best)HE.nudge(R,best.c,best.d);
  }
  return HE.score(R);
}
function hold(HE,R,st,pol){
  if(pol=='skip'||!R.board||R.holds<=0)return;
  const tag=targetTag(HE,R,st);let best=-1,bs=1;
  for(let c=0;c<R.cols;c++){const col=R.board[c]||[];let s=0;for(const q of col){if(!q||q.dead)continue;if(q.k=='moon'||q.k=='sun')s+=3;else if(tag&&has(HE,q.k,tag))s+=1}
    if(s>bs){bs=s;best=c}}
  if(best>=0)HE.toggleHold(R,best);
}
function shop(HE,R,st,pol){
  HE.enterDoor(R,'shop');if(pol=='skip'||!R.shop)return HE.leaveRoom(R);
  const tag=targetTag(HE,R,st);const reserve=()=>Math.round(HE.rentAt(R,R.shift)*0.15);
  const can=p=>R.money-p>=reserve();
  R.shop.syms.forEach((it,i)=>{if(tag&&has(HE,it.k,tag)&&can(it.p))HE.buy(R,'syms',i)});
  [...R.shop.rels.keys()].sort((a,b)=>R.shop.rels[b].p-R.shop.rels[a].p).forEach(i=>{const it=R.shop.rels[i];if(can(it.p))HE.buy(R,'rels',i)});
  for(const s of R.bag.filter(s=>HE.SYM[s.k].tags.some(t=>BAD.has(t))||s.e=='cursed')){if(!can(HE.removePrice(R)))break;HE.removeSym(R,s.u)}
  HE.leaveRoom(R);
}
function run(HE,kit,seed,pol){
  const R=HE.newRun({unl:HE.allUnlocked(),kit},'classic',0,seed);const st={};let g=0;
  while(g++<5000){
    switch(R.phase){
      case 'idle': hold(HE,R,st,pol); if(!HE.deal(R))return R; break;
      case 'decide': decide(HE,R,st,pol); break;
      case 'pick': draft(HE,R,st,pol); break;
      case 'rent': {const r=HE.payRent(R,true);if(!r||r.bust)return R;break}
      case 'bossreward': if(HE.takeReward(R,0)!==true){R.rewards=null;R.phase='doors'} break;
      case 'doors':
        if(HE.routePending(R))HE.chooseRoute(R,'brass');
        if(pol!='skip'&&!R.rigcraft&&R.shift>=1){const t=targetTag(HE,R,st);if(t)HE.rigSet(R,t,'guide',2)}
        shop(HE,R,st,pol); break;
      case 'over': case 'won': return R;
      default: HE.leaveRoom(R);
    }
  }
  throw new Error('Step limit exceeded: '+JSON.stringify({kit,seed,phase:R.phase}));
}
const KITS=['open','harvest','eclipse','demolition'];
const VARIANTS=JSON.parse(process.argv[4]||'[{"name":"control"}]');
const seeds=Array.from({length:N},(_,i)=>(i+1+offset)*7919);
for(const v of VARIANTS){
  const HE=load(v);
  for(const pol of (v.pols||['skip','build'])){
    for(const kit of (v.kits||KITS)){
      const bust=new Array(10).fill(0);let won=0,share=0,ns=0;
      for(const s of seeds){const R=run(HE,kit,s,pol);if(R.phase=='won')won++;else bust[Math.min(9,R.shift+1)]++;
        for(const l of R.shiftLedger||[])if(l.earned>0){share+=l.peak/l.earned;ns++}}
      const busts=bust.map((n,i)=>n?`S${i}:${n}`:'').filter(Boolean).join(' ');
      const mode=bust.indexOf(Math.max(...bust));
      console.log(`${v.name}|${pol}|${kit}|${won}/${N}|${Math.max(...bust)?'S'+mode:'-'}|${busts}|${(share/ns*100).toFixed(0)}%`);
    }
    if(globalThis.TAGS){console.log('open commits',JSON.stringify(globalThis.TAGS));globalThis.TAGS=null}
  }
}
