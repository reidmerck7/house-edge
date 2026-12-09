/* HOUSE EDGE — audio: harmonic scoring + procedural lounge jazz that heats up into synth-funk */
(function(){
const HE = globalThis.HE;
const A = HE.Audio = {ctx:null,ready:false,beat:0,step:0,sfxVol:.8,musVol:.5,on:true,musOn:true,chordRoot:2,intensity:0};
const mtof=m=>440*Math.pow(2,(m-69)/12);
A.init = function(){
  if(A.ready){if(A.ctx.state!=='running'&&A.ctx.state!=='closed')A.ctx.resume().catch(()=>{});return}
  try{A.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const c=A.ctx;
  A.comp=c.createDynamicsCompressor();A.comp.threshold.value=-16;A.comp.ratio.value=5;A.comp.connect(c.destination);
  A.sfx=c.createGain();A.sfx.gain.value=A.sfxVol;A.sfx.connect(A.comp);
  A.mus=c.createGain();A.mus.gain.value=A.musVol*.55;A.mus.connect(A.comp);
  A.rev=c.createConvolver();const len=c.sampleRate*2.2,ir=c.createBuffer(2,len,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
  A.rev.buffer=ir;const rg=c.createGain();rg.gain.value=.28;A.rev.connect(rg);rg.connect(A.comp);
  const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;A.noise=nb;
  A.ready=true; A.next=c.currentTime+.1; A.stepN=0; setInterval(sched,25);
};
A.setVol=(s,m)=>{A.sfxVol=s;A.musVol=m;if(A.ready){A.sfx.gain.setTargetAtTime(s,A.ctx.currentTime,.05);A.mus.gain.setTargetAtTime(m*.55,A.ctx.currentTime,.1)}};
function osc(type,f,t,d,g,dest,o={}){const c=A.ctx,O=c.createOscillator(),Gn=c.createGain();O.type=type;O.frequency.setValueAtTime(f,t);
  if(o.glide)O.frequency.exponentialRampToValueAtTime(o.glide,t+(o.gt||d));if(o.det)O.detune.value=o.det;
  Gn.gain.setValueAtTime(0,t);Gn.gain.linearRampToValueAtTime(g,t+(o.a||.004));Gn.gain.exponentialRampToValueAtTime(.0001,t+d);
  let n=O;if(o.lp){const F=c.createBiquadFilter();F.type='lowpass';F.frequency.value=o.lp;F.Q.value=o.q||.7;O.connect(F);n=F}
  n.connect(Gn);Gn.connect(dest||A.sfx);if(o.rev)Gn.connect(A.rev);O.start(t);O.stop(t+d+.05);return O}
function noise(t,d,g,hp,lp,dest){const c=A.ctx,s=c.createBufferSource();s.buffer=A.noise;const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=hp;
  const Gn=c.createGain();Gn.gain.setValueAtTime(g,t);Gn.gain.exponentialRampToValueAtTime(.0001,t+d);let n=h;s.connect(h);
  if(lp){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=lp;h.connect(l);n=l}n.connect(Gn);Gn.connect(dest||A.sfx);s.start(t,Math.random()*.5);s.stop(t+d+.05)}
const ok=()=>A.ready&&A.on;
const now=()=>A.ctx.currentTime;

/* ---------- harmonic scoring ---------- */
const PENT=[0,2,4,7,9];
A.resetScore=()=>{A.step=0};
function scoreMidi(){const i=Math.min(A.step,17);return 64+A.chordRoot+PENT[i%5]+12*Math.floor(i/5)}
A.note=function(kind){ if(!ok()) return; const t=now(); const m=scoreMidi(); A.step++;
  if(kind=='coin'){osc('triangle',mtof(m),t,.28,.16,null,{rev:1});osc('sine',mtof(m+12),t,.18,.06);noise(t,.03,.05,6000)}
  else if(kind=='mult'){osc('sine',mtof(m+12),t,.4,.15,null,{rev:1});osc('triangle',mtof(m+19),t,.3,.07,null,{rev:1})}
  else if(kind=='retrig'){osc('square',mtof(m+12),t,.08,.035,null,{lp:3000})}
};
A.xmult=function(f){if(!ok())return;const t=now(),m=52+A.chordRoot;
  [0,4,7,11].forEach((s,i)=>osc('sawtooth',mtof(m+12+s),t,.55,.05,null,{lp:2400,det:i*4-6,rev:1}));
  osc('sine',90,t,.4,.5,null,{glide:40});noise(t,.25,.12,800,4000);osc('sine',mtof(m+36),t+.05,.5,.05,null,{rev:1});A.step+=2};
A.pattern=function(n){if(!ok())return;const t=now(),m=60+A.chordRoot;[0,4,7,11,14,16].forEach((s,i)=>osc('triangle',mtof(m+s+12),t+i*.035,.4,.07,null,{rev:1}));noise(t,.3,.05,3000)};
A.payout=function(size){if(!ok())return;const t=now(),m=48+A.chordRoot;const chord=[0,4,7,11,14];
  chord.forEach((s,i)=>{osc('sawtooth',mtof(m+12+s),t,1.6,.035,null,{lp:1800,a:.02,rev:1});osc('triangle',mtof(m+24+s),t+i*.05,.9,.06,null,{rev:1})});
  osc('sine',mtof(m),t,1.2,.25);const n=Math.min(40,4+size*5);for(let i=0;i<n;i++)A.clink(t+.05+i*.035+Math.random()*.03)};
A.clink=(t)=>{if(!ok())return;t=t||now();const f=2500+Math.random()*2200;osc('sine',f,t,.09,.04);osc('sine',f*1.5,t,.05,.02);noise(t,.02,.03,7000)};
A.fanfare=function(){if(!ok())return;const t=now(),m=60;[[0,4,7],[2,5,9],[4,7,11],[7,11,14,19]].forEach((ch,i)=>ch.forEach(s=>osc('sawtooth',mtof(m+s),t+i*.14,i==3?1.4:.3,.05,null,{lp:3200,rev:1})))};
A.sfxs={
  click:()=>{const t=now();osc('triangle',900,t,.05,.06)},
  hover:()=>{const t=now();osc('sine',1400,t,.03,.015)},
  spin:()=>{const t=now();noise(t,.5,.06,400,2500);osc('sawtooth',80,t,.5,.05,null,{glide:300,lp:800})},
  stop:i=>{const t=now();osc('sine',140-i*6,t,.12,.3,null,{glide:60});noise(t,.05,.12,200,1800);osc('triangle',600+i*80,t,.06,.05)},
  tick:()=>{const t=now();noise(t,.015,.04,3000)},
  heart:()=>{const t=now();osc('sine',60,t,.18,.5,null,{glide:40});osc('sine',58,t+.22,.18,.4,null,{glide:38})},
  destroy:()=>{const t=now();noise(t,.18,.25,300,3000);osc('square',180,t,.15,.06,null,{glide:60,lp:1200})},
  boom:()=>{const t=now();noise(t,.6,.45,40,1400);osc('sine',70,t,.6,.7,null,{glide:28})},
  eat:()=>{const t=now();noise(t,.05,.2,800,2600);noise(t+.09,.05,.2,700,2200);osc('square',220,t,.06,.05,null,{lp:900})},
  spawn:()=>{const t=now();osc('sine',700,t,.15,.08,null,{glide:1400})},
  grow:()=>{const t=now();osc('sine',1046,t,.18,.05,null,{rev:1})},
  xform:()=>{const t=now();[0,5,9,12].forEach((s,i)=>osc('sine',mtof(76+s),t+i*.03,.2,.05,null,{rev:1}))},
  buy:()=>{const t=now();osc('square',1318,t,.08,.06,null,{lp:4000});osc('square',1760,t+.07,.14,.06,null,{lp:4000});noise(t,.06,.08,4000);[0,.04,.09].forEach(d=>A.clink(t+.12+d))},
  error:()=>{const t=now();osc('square',160,t,.15,.08,null,{lp:900});osc('square',120,t+.12,.2,.08,null,{lp:900})},
  rent:()=>{const t=now();osc('sawtooth',98,t,.6,.12,null,{lp:600});osc('sawtooth',92,t+.3,.8,.12,null,{lp:500})},
  bust:()=>{const t=now();[0,-1,-2,-5].forEach((s,i)=>osc('sawtooth',mtof(55+s),t+i*.38,i==3?1.4:.4,.12,null,{lp:900,glide:i==3?mtof(48):null,gt:1.2}))},
  door:()=>{const t=now();osc('sine',220,t,.5,.12,null,{glide:110});noise(t,.4,.05,200,900)},
  open:()=>{const t=now();[0,4,7,12,16].forEach((s,i)=>osc('triangle',mtof(67+s),t+i*.05,.3,.06,null,{rev:1}))},
  dice:()=>{const t=now();for(let i=0;i<6;i++)noise(t+i*.05,.03,.12,1500,6000)},
  wheel:()=>{const t=now();noise(t,.012,.06,2500)},
  boss:()=>{const t=now();osc('sawtooth',55,t,1.6,.18,null,{lp:400});osc('sawtooth',58,t,1.6,.14,null,{lp:400});noise(t,1,.05,100,600)}};
A.play=(k,...a)=>{if(ok()&&A.sfxs[k])try{A.sfxs[k](...a)}catch(e){}};

/* ---------- music: lounge jazz -> synth funk, driven by HE.G.heat ---------- */
// ii-V-I-vi in C, voiced jazzy. Roots (semitones above C): D, G, C, A
const PROG=[{r:2,v:[0,3,7,10,14]},{r:7,v:[0,4,10,14,16]},{r:0,v:[0,4,7,11,14]},{r:9,v:[0,4,10,13,15]}];
function sched(){if(!A.ready||document.hidden||A.ctx.state!=='running')return;const c=A.ctx;
  if(A.next<c.currentTime-.15)A.next=c.currentTime+.02;
  while(A.next<c.currentTime+.15){step(A.stepN,A.next);const heat=HE.G?HE.G.heat:0;const bpm=92+heat*26;A.next+=60/bpm/4;A.stepN++}}
const BQ=[];
function step(n,t){
  const heat=HE.G?HE.G.heat:0, inten=A.intensity=Math.max(heat,HE.UI&&HE.UI.musicFloor||0);
  const bar=Math.floor(n/16), pos=n%16, ch=PROG[bar%4]; A.chordRoot=ch.r;
  if(pos==0||pos==8) BQ.push({t,k:1});
  if(!A.musOn) return;
  const M=A.mus, root=36+ch.r;
  // comping keys (rhodes-ish): jazz hits on the "and" of 2 and 4 in lounge mode
  const swing=pos%2==1?.02:0;
  if(inten<.55){
    if(pos==6||pos==14||(pos==0&&bar%2==0)) ch.v.forEach((s,i)=>{if(i==0)return;osc('sine',mtof(root+24+s),t+swing,.5,.028,M,{a:.01,rev:1});osc('triangle',mtof(root+24+s),t+swing,.25,.012,M)});
    // walking bass on quarters
    if(pos%4==0){const w=[0,ch.v[2]-12+12,ch.v[1],ch.v[3]-12+12][pos/4];osc('triangle',mtof(root+(w||0)-12+12),t,.35,.12,M,{lp:900})}
    // brushes / ride
    if(pos%4==0||pos==6||pos==14) noise(t+swing,.12,.018,5000,null,M);
    if(pos%8==4) noise(t,.2,.02,1200,4000,M);
  } else {
    // synth-funk: four on the floor, offbeat hats, pumping saw pad, octave bass
    if(pos%4==0){osc('sine',150,t,.3,.45,M,{glide:42});}
    if(pos%4==2) noise(t,.04,.05,7000,null,M);
    if(pos==4||pos==12){noise(t,.14,.08,1500,5000,M);osc('triangle',190,t,.08,.06,M)}
    if(pos%2==0){const oct=pos%4==2?12:0;osc('sawtooth',mtof(root+oct),t,.16,.07,M,{lp:700+inten*1400})}
    if(pos%8==0) ch.v.forEach((s,i)=>{osc('sawtooth',mtof(root+24+s),t+.02,.9,.016,M,{lp:900+inten*2500,det:i*5-8,rev:1})});
    if(inten>.82){const ar=[0,2,1,3,4,3,2,1][pos%8];osc('square',mtof(root+36+ch.v[ar%ch.v.length]),t,.1,.02,M,{lp:4000})}
  }
}

/* ---------- reel whir (0.5.0): a soft, clicky ratchet with a little air, layered under the original spin sound.
   Each click is a tiny woody tick (filtered noise + a short pitched tap) with slight random pitch and timing,
   scheduled ahead on the audio clock. It speeds up as the reels get going, thins out as they stop,
   and slows down into big, deliberate ticks on a near miss. ---------- */
let W=null,whirTimer=null;
function tickAt(t,o){const c=A.ctx,s=c.createBufferSource();s.buffer=A.noise;
  const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=o.f*(0.92+Math.random()*.16);bp.Q.value=o.q;
  const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.lp||1800;lp.Q.value=.5;
  const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.g,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+o.d);
  s.connect(bp);bp.connect(lp);lp.connect(g);g.connect(W.out);s.start(t,Math.random()*.9);s.stop(t+o.d+.02);
  // the "tack": a short pitched tap that gives each click its body
  const O=c.createOscillator(),og=c.createGain();O.type='sine';O.frequency.setValueAtTime(o.p*(0.97+Math.random()*.06),t);O.frequency.exponentialRampToValueAtTime(o.p*.7,t+o.d*.8);
  og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(o.g*.8,t+.003);og.gain.exponentialRampToValueAtTime(.0001,t+o.d*.8);
  O.connect(og);og.connect(W.out);O.start(t);O.stop(t+o.d+.02)}
function whirSched(){if(!W||!A.ready)return;const c=A.ctx,ahead=c.currentTime+.1;
  while(W.next<ahead){const t=W.next,age=t-W.t0,f=W.left/W.n;
    if(ok()&&W.left>0){
      if(W.tense)tickAt(t,{f:900,q:1.4,g:.3,d:.06,p:420,lp:1300});
      else{const spin=Math.min(1,age/.35);tickAt(t,{f:1100+250*spin,q:1.2,g:(.11+.08*f)*(0.8+Math.random()*.4),d:.028,p:560+90*spin,lp:1700})}}
    const rate=W.tense?7.5:lerp2(9,26,Math.min(1,(t-W.t0)/.35))*(.6+.4*W.left/W.n);
    W.next+=1/rate*(0.9+Math.random()*.2)}}
const lerp2=(a,b,u)=>a+(b-a)*u;
A.whir=function(n){if(!ok())return;A.whirStop(true);const c=A.ctx,t=now();
  const out=c.createGain();out.gain.value=1;out.connect(A.sfx);out.connect(A.rev);
  // a little air past the glass: soft, high and quiet
  const ns=c.createBufferSource();ns.buffer=A.noise;ns.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=6500;bp.Q.value=.7;
  const ng=c.createGain();ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(.018,t+.25);ns.connect(bp);bp.connect(ng);ng.connect(A.sfx);ns.start(t,Math.random()*.5);
  W={out,ns,ng,n:Math.max(1,n),left:Math.max(1,n),tense:false,t0:t,next:t+.02};
  clearInterval(whirTimer);whirTimer=setInterval(whirSched,25);whirSched();
};
A.whirDrop=function(){if(!W||!A.ready)return;W.left=Math.max(0,W.left-1);W.ng.gain.setTargetAtTime(ok()?.018*W.left/W.n:0,now(),.05)};
A.whirLevel=function(spinning,tense){if(!W||!A.ready)return;if(!ok()){W.ng.gain.setTargetAtTime(0,now(),.02);return}if(tense&&!W.tense)W.tense=true};
A.whirStop=function(fast){clearInterval(whirTimer);whirTimer=null;if(!W||!A.ready){W=null;return}const w=W;W=null;const t=now();
  w.ng.gain.cancelScheduledValues(t);w.ng.gain.setTargetAtTime(0,t,fast?.02:.06);try{w.ns.stop(t+.4)}catch(e){}};
A.sfxs.nudge=dir=>{const t=now();osc('square',dir<0?1250:980,t,.04,.05,null,{lp:3500});osc('sine',dir<0?520:420,t+.03,.1,.12,null,{glide:dir<0?700:300});noise(t,.03,.08,2500,7000)};
A.sfxs.lock=()=>{const t=now();osc('square',420,t,.05,.06,null,{lp:1800});osc('square',640,t+.05,.06,.05,null,{lp:2200});noise(t,.02,.06,3000)};
A.sfxs.whoosh=()=>{const t=now();noise(t,.35,.09,600,4000)};
A.tick=dt=>{A.beat*=Math.exp(-dt*7);while(BQ.length&&A.ready&&BQ[0].t<=A.ctx.currentTime){BQ.shift();A.beat=1}};
/* ---------- room entrances (0.5.0) ---------- */
const buzz=(t,d,g)=>{osc('sawtooth',120,t,d,g,null,{lp:700,a:.006});osc('square',240,t,d,g*.35,null,{lp:1100,a:.006})};
const bell=(t,f,g)=>{osc('sine',f,t,1.4,g,null,{rev:1});osc('sine',f*2.76,t,.5,g*.35,null,{rev:1});osc('sine',f*5.4,t,.18,g*.15)};
A.sfxs.roomshop=()=>{const t=now();[0,.08,.2,.27,.4].forEach((s,i)=>buzz(t+s,.05+.02*(i%2),.05));
  for(let i=0;i<16;i++)noise(t+.55+i*.036,.03,.07*(1-i/20),900,2600);noise(t+.55,.6,.04,300,1400);
  osc('triangle',90,t+1.12,.12,.12,null,{glide:60});bell(t+1.15,1568,.06);bell(t+1.3,2093,.045)};
A.sfxs.roomalley=()=>{const t=now();noise(t,1.5,.035,3500,9000);osc('sine',55,t,1.6,.09,null,{a:.3});
  [.15,.24,.5,.58,.62].forEach(s=>buzz(t+s,.06,.045));osc('sine',1300,t+.9,.12,.05,null,{glide:600,rev:1});osc('sine',1100,t+1.25,.1,.035,null,{glide:500,rev:1})};
A.sfxs.roomvault=()=>{const t=now();for(let i=0;i<14;i++)noise(t+.05+i*.045,.02,.06,1400,3200);
  [.1,.38,.66].forEach(s=>{osc('square',95,t+s,.16,.14,null,{lp:520,glide:60});noise(t+s,.08,.2,150,1100)});
  osc('sawtooth',72,t+.8,.55,.08,null,{lp:380,glide:44,a:.05});noise(t+.85,.55,.06,4000,11000);
  [0,7,12,16].forEach((s,i)=>osc('triangle',mtof(62+s),t+.95+i*.04,1,.035,null,{rev:1}))};
A.sfxs.roomchapel=()=>{const t=now();[0,4,7,12,16,19].forEach((s,i)=>{osc('sine',mtof(55+s),t+.05+i*.06,1.8,.05,null,{a:.45,rev:1});osc('triangle',mtof(67+s),t+.15+i*.06,1.4,.018,null,{a:.5,lp:2600,det:7,rev:1})});
  bell(t+.95,1318,.05);noise(t+.2,1.1,.012,6000,12000)};
A.sfxs.roomcrossroads=()=>{const t=now();osc('sine',44,t,1.6,.14,null,{a:.4});
  for(let i=0;i<5;i++){noise(t+.12+i*.15,.14,.09,500,2400);osc('sine',320+i*40,t+.12+i*.15,.1,.02,null,{glide:900})}
  osc('sine',60,t+.35,.18,.45,null,{glide:40});osc('sine',58,t+.57,.18,.35,null,{glide:38});
  osc('sawtooth',mtof(38),t+.9,.7,.05,null,{lp:600,a:.1,rev:1});osc('sawtooth',mtof(39),t+.9,.7,.05,null,{lp:600,a:.1,rev:1})};
A.sfxs.roomhall=()=>{const t=now();[0,.32,.64].forEach((s,i)=>{osc('sine',80,t+s,.09,.1,null,{glide:55});noise(t+s,.05,.05,300,1500)});
  for(let i=0;i<12;i++)osc('triangle',mtof(72+[0,4,7,12][i%4]),t+.15+i*.055,.16,.025,null,{rev:1});
  [0,4,7,11].forEach((s,i)=>osc('sine',mtof(60+s),t+.85+i*.03,1.1,.04,null,{a:.08,rev:1}))};
A.sfxs.roomroute=()=>{const t=now();noise(t,.5,.05,800,5000);[0,1,2].forEach(i=>{osc('triangle',mtof(67+i*5),t+.55+i*.14,.25,.05,null,{rev:1});noise(t+.55+i*.14,.03,.06,4000)});
  osc('sine',110,t+.1,.5,.08,null,{glide:220})};
A.sfxs.roomrig=()=>{const t=now();for(let i=0;i<10;i++)noise(t+i*.035,.03,.06*(1-i/12),2500,9000);noise(t,.6,.04,5000,12000);
  for(let i=0;i<8;i++)noise(t+.35+i*.04,.02,.07,1400,3200);osc('square',95,t+.9,.16,.14,null,{lp:520,glide:60});noise(t+.9,.08,.2,150,1100)};
})();
