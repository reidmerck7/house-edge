/* Standalone preview smoke: exercise actual buttons/animation loop with an inert DOM
   and Canvas 2D. Color/screenshot checks belong in a real browser. */
const test=require('node:test'), vm=require('node:vm'), fs=require('node:fs');
const assert=require('node:assert/strict');
const html=fs.readFileSync('../../graphics.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(s=>s[1]);
function nodeContext(){
 const gradient={addColorStop(pos){assert.ok(pos>=0&&pos<=1)}};
 const noop=()=>{};
 return new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient}, {get(t,k){return t[k]??noop;}});
}
async function boot(reduced=false){
 class Element{
  constructor(){this.children=[];this.dataset={};this.attrs={};this.style={setProperty:(k,v)=>this.style[k]=v};this.textContent='';this.hidden=false;this.parentElement={style:{setProperty(){}}};}
  before(){} addEventListener(){} setAttribute(k,v){this.attrs[k]=String(v);}
  append(...v){this.children.push(...v);} getBoundingClientRect(){return{width:980,height:653.33};}
  getContext(k){return k==='2d'?nodeContext():null;}
 }
 const els={};
 const get=k=>els[k]??(els[k]=new Element);
 let next=null, clock=750;
 const sandbox=vm.createContext({console, document:{hidden:false,getElementById:get,createElement:()=>new Element,addEventListener(){}},devicePixelRatio:1,matchMedia:()=>({matches:reduced}),performance:{now:()=>clock},
 requestAnimationFrame(fn){next=fn;}, ResizeObserver:class{observe(){}}, Image:class{set src(s){this._s=s;queueMicrotask(()=>this.onload());}get src(){return this._s;}}, setTimeout, clearTimeout});
 for(const s of scripts)vm.runInContext(s,sandbox);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(get('renderer').textContent,'2D / live passes');
 const tick=(checks=()=>false,max=700)=>{for(let i=0;i<max;i++){clock+=16.67;next(clock);if(checks())return;}throw Error('Looked for condition, got '+get('receipt').textContent);};
 return {get,tick, select(k){get('scenes').children.find(b=>b.dataset.key===k).onclick();}};
}
test('interactive Encore fixtures keep the expected payout, receipt and art tier',async()=>{
 const b=await boot();
 for(const [key,kind,value] of [['ordinary','clean','$33'],['nudge','grand','$385'],['relay','cascade','$1,044'],['bomb','powder','$64'],['jackpot','grand','$319']]){
  b.select(key);b.get('spin').onclick();b.tick(()=>b.get('spin').textContent==='Pay out');
  if(key==='nudge'){b.get('nudge').onclick();b.tick(()=>b.get('spin').textContent==='Pay out');}
  b.get('spin').onclick();b.tick(()=>!b.get('award').hidden);
  assert.equal(b.get('award').dataset.kind,kind);
  b.tick(()=>b.get('spin').textContent==='Replay spin');
  assert.equal(b.get('value').textContent,value);
  assert.ok(b.get('receipt').textContent.includes(value));
  b.tick(()=>b.get('award').hidden);
 }
});
test('skip shows exact winnings, and reduced motion uses a static award',async()=>{
 const b=await boot(true);
 b.select('jackpot');b.get('spin').onclick();b.tick(()=>b.get('spin').textContent==='Pay out');b.get('spin').onclick();
 b.tick(()=>!b.get('award').hidden);
 assert.equal(b.get('award-total').textContent,'$319');
 assert.equal(b.get('award').style['--scale'],'1.000');
 const a=await boot();a.select('relay');a.get('spin').onclick();a.tick(()=>a.get('spin').textContent==='Pay out');
 a.get('spin').onclick();a.get('spin').onclick();
 assert.equal(a.get('spin').textContent,'Replay spin');assert.equal(a.get('value').textContent,'$1,044');assert.ok(a.get('award').hidden);
});
