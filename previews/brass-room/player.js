(() => {
'use strict';
const $=id=>document.getElementById(id);
const H=globalThis.HE,A=H.Audio,F=globalThis.BrassFixtures,D=globalThis.BrassArt;
const stage=$('stage'),cn=$('reels'),ctx=cn.getContext('2d'),bg=$('light'),cover=$('cover');
const rect=D.rect,mq=D.marquee,S=globalThis.BrassStrike,FXStage=globalThis.BrassCurtain,M=globalThis.NightMotion;
const curtain=$('curtain'),fx=curtain.getContext('2d'),award=$('award'),awardLabel=$('award-label'),awardTotal=$('award-total');
const plane=D.quad?BrassProjection.make(rect,D.quad):null;
const project=(x,y)=>plane?plane.pos(x/W,y/BH):{x:x/W,y:y/BH};
const quadTitle=D.marqueeQuad?.map(q=>Array.isArray(q)?{x:q[0],y:q[1]}:q);
const mTitle=quadTitle?{x:quadTitle.reduce((n,p)=>n+p.x,0)/4,y:quadTitle.reduce((n,p)=>n+p.y,0)/4}:{x:mq.x+mq.w/2,y:mq.y+mq.h/2};
stage.style.setProperty('--aspect',D.width/D.height);
stage.parentElement.style.setProperty('--stage-ratio',D.width/D.height);
stage.style.setProperty('--mx',100*mTitle.x+'%');stage.style.setProperty('--my',100*mTitle.y+'%');
$('marquee').hidden=!!D.hasTitle;
const map={coin:'#e5aa53',cherry:'#df6263',lemon:'#eec65e',strawberry:'#e56968',star:'#ffda85',moon:'#b5c9f7',bomb:'#e39655',dynamite:'#f4916b',gear:'#86c7c2',wrench:'#b1bab7',geode:'#c6a8ee',piggy:'#efa0b4'};
const FX=Object.freeze({
  nudge:{shift:298},
  ordinary:{particles:8,roll:360,chase:0,level:.16},
  bomb:{particles:22,roll:480,chase:.58,level:.72},
  jackpot:{particles:40,roll:710,chase:1.32,level:.58},
});
const rgba=(hex,a)=>`rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;
const short=k=>({coin:'C',cherry:'CH',lemon:'LE',strawberry:'ST',star:'SR',moon:'MO',bomb:'B',dynamite:'DY',gear:'GE',wrench:'WR',geode:'GD',piggy:'PI'})[k]||k.slice(0,2).toUpperCase();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const out3=t=>1-(1-t)**3;
const fade=(t,d)=>clamp(1-t/d);
const dollar=n=>'$'+Math.round(n).toLocaleString('en-US');
const images={}, icons={}, samples=new Set();
let scene='ordinary', phase='ready', R, board=[], launchBoard=null, oldNudge=null, spinStart=0,nudgeStart=0,stopMask=0;
let clock=0, last=0,dimensionsDirty=true,size={w:1,h:1},W=1,BH=1,dpr=1,gpu=null,fall=null,uploaded=false, forceDraw=true, fallbackLabel='2D light fallback';
let scoring=null, payout=null, show=null, sparks=[], flashes=[], titleFx=null, floaters=[], patterns=[], gestures=[], cellFlash=new Map();
let live=true,mix=true,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let sprite=null, audioPending=false, lastChime=-1, cueCursor=0, dirty=true;
let visSeed=9273,cabinetHeat=0,cabinetHeatTo=0;
const rnd=()=>{visSeed=(Math.imul(visSeed,1664525)+1013904223)>>>0;return visSeed/4294967296};
const iconSource=(s)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
function sized(){
 if(!dimensionsDirty)return size;
 dimensionsDirty=false;
 const b=stage.getBoundingClientRect();
 W=Math.max(1,b.width);BH=Math.max(1,b.height);
 dpr=Math.min(devicePixelRatio||1,W<760?1.4:1.65,1920/W,1200/BH);
 const w=Math.max(1,Math.round(W*dpr)),h=Math.max(1,Math.round(BH*dpr));
 if(cn.width!==w||cn.height!==h){cn.width=w;cn.height=h;curtain.width=w;curtain.height=h;forceDraw=true;}
 const b0=place(), awardV=project(b0.x+b0.w*.5,b0.y+b0.h*.57), smallV=project(b0.x+b0.w*.5,b0.y+b0.h*.80);
 award.style.setProperty('--ax',awardV.x*100+'%');award.style.setProperty('--ay',awardV.y*100+'%');award.style.setProperty('--small-y',smallV.y*100+'%');
 if(plane)cn.style.transform=plane.css(W,BH);
 if(quadTitle){
    const a=quadTitle[0],b=quadTitle[1], ang=Math.atan2((b.y-a.y)*BH,(b.x-a.x)*W);
    $('marquee').style.transform=`translate(-50%,-50%) rotate(${ang}rad)`;
 }
 size={w,h};return size;
}
const place=()=>({x:rect.x*W,y:rect.y*BH,w:rect.w*W,h:rect.h*BH,cw:rect.w*W/5,rh:rect.h*BH/3});
function screenOpening(){
 const b=place(), a=project(b.x,b.y),z=project(b.x+b.w,b.y+b.h);
 return {x:a.x*W,y:a.y*BH,w:(z.x-a.x)*W,h:(z.y-a.y)*BH};
}
function center(c,r){
 const b=place();return {x:b.x+b.cw*(c+.5),y:b.y+b.rh*(r+.5)};
}
function load(url){
 return new Promise((resolve,reject)=>{
   if(!url){resolve(null);return;}
   let im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url;
 });
}
async function init(){
 const assets=Object.entries(D.passes).map(async([key,v])=>images[key]=await load(v));
 const arts=Object.entries(D.icons).map(async([key,v])=>icons[key]=await load(D.sprites?.[key]||iconSource(v)));
 await Promise.all(assets.concat(arts));
 if(images.base){cover.src=images.base.src;}
 try{gpu=BrassLight.open(bg,images);$('renderer').textContent='WebGL / live passes';}
 catch(e){fallbackLabel='2D / live passes';setup2D();}
 uploaded=true;forceDraw=true;$('spin').disabled=false;
}
function setup2D(){
 gpu=null;bg.style.display='none';
 if(!fall){fall=document.createElement('canvas');bg.before(fall);}
 $('renderer').textContent=fallbackLabel;forceDraw=true;
}
bg.addEventListener('webglcontextlost',e=>{e.preventDefault();setup2D()});
function paintCabinet(w,h,o){
 if(!uploaded)return;
 if(gpu){gpu(w,h,o);return;}
 if(!fall)return;
 if(fall.width!==w||fall.height!==h){fall.width=w;fall.height=h;}
 const c=fall.getContext('2d');c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);
 if(images.base)c.drawImage(images.base,0,0,w,h);
 c.globalCompositeOperation='screen';
 if(images.practical){c.globalAlpha=clamp(o.practical+.24*Math.max(0,o.chase));c.drawImage(images.practical,0,0,w,h);}
 if(images.accent&&o.burst>0){c.globalAlpha=clamp(o.burst*.72);c.drawImage(images.accent,0,0,w,h);}
 if(o.strike>.005){c.globalAlpha=o.strike*.65;const q=c.createRadialGradient(o.strikeX*w,o.strikeY*h,0,o.strikeX*w,o.strikeY*h,w*.26);q.addColorStop(0,'#ebb77558');q.addColorStop(1,'#ebb77500');c.fillStyle=q;c.fillRect(0,0,w,h);}
 if(o.burst>.004){c.globalAlpha=o.burst;const p=c.createRadialGradient(o.blastX*w,o.blastY*h,0,o.blastX*w,o.blastY*h,w*.41);p.addColorStop(0,'#e7551769');p.addColorStop(1,'#f30a0000');c.fillStyle=p;c.fillRect(0,0,w,h);}
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
function stopSamples(){
 for(const s of samples){try{s.stop()}catch(e){}}
 samples.clear();
}
function macro(key){
 if(!sound||!mix||!A.ready)return false;
 const arr=D.audio?.cues?.[key];
 if(!sprite||!arr||!arr.length||samples.size>=8)return false;
 const clip=arr[cueCursor++%arr.length], st=clip.start??clip[0], span=clip.duration??clip[1];
 if(!Number.isFinite(st)||!Number.isFinite(span)||span<=0)return false;
 const s=A.ctx.createBufferSource(),g=A.ctx.createGain();
 s.buffer=sprite;s.connect(g);g.gain.value=key==='blast'?.35:.45;g.connect(A.sfx);
 s.onended=()=>samples.delete(s);samples.add(s);s.start(0,st,span);
 return true;
}
function audio(){
 if(!sound)return;
 A.on=true;A.musOn=true;A.init();A.setVol(.57,.48);
 if(!audioPending&&!sprite&&D.audio?.url&&A.ready){
   audioPending=true;
   fetch(D.audio.url).then(r=>r.arrayBuffer()).then(buf=>A.ctx.decodeAudioData(buf)).then(x=>{sprite=x;}).catch(()=>{}).finally(()=>{audioPending=false;});
 }
}
function cue(name,original){
 if(sound&&(!macro(name)&&original))A.play(original,0);
}
function sceneUI(){
 const spec=F.specs[scene];
 $('hint').textContent=spec.hint;
 for(const b of $('scenes').children){b.setAttribute('aria-pressed',b.dataset.key===scene);}
}
function buttons(){
 $('spin').disabled=!uploaded||phase==='rolling'||phase==='nudging';
 $('spin').textContent=phase==='decide'?'Pay out':phase==='scoring'?'Skip animation':phase==='done'?'Replay spin':'Spin reels';
 $('nudge').disabled=scene!=='nudge'||phase!=='decide'||!R?.nudges;
 $('nudge').hidden=scene!=='nudge';
}
function reset(to=scene){
 scene=to;R=null;board=[];launchBoard=null;phase='ready';oldNudge=null;scoring=null;payout=null;show=null;award.hidden=true;sparks=[];flashes=[];floaters=[];patterns=[];gestures=[];titleFx=null;cellFlash.clear();
 H.G.heat=0;cabinetHeat=0;cabinetHeatTo=0;stopSamples();$('value').textContent='—';sceneUI();buttons();$('receipt').textContent='Choose Spin reels to deal this scene.';forceDraw=true;
}
function spin(){
 audio();
 if(phase==='decide'){score();return;}
 if(phase==='scoring'){if(payout){payout.d=0;}finish(true);return;}
 if(phase==='ready'||phase==='done'){
   const previous=board.length?board.map(col=>col.slice()):null;
   reset();launchBoard=previous;
   R=F.prepare(scene);board=F.keys(R);phase='rolling';spinStart=clock;stopMask=0;
   visSeed=(F.specs[scene].seed^0xabe1)>>>0;
   cue('relay','spin');$('receipt').textContent='Reels are turning.';buttons();
 }
}
function nudge(){
 if(!R||phase!=='decide'||scene!=='nudge'||!R.nudges)return;
 audio();oldNudge=board[4].slice();
 if(H.nudge(R,4,1)){
   board=F.keys(R);phase='nudging';nudgeStart=clock;gesture('nudge',4,1);cue('latch','nudge');buttons();
   $('receipt').textContent='Reel five nudged. The Coin now completes a Jackpot Line on the board.';
 }
}
function score(){
 if(!R||phase!=='decide')return;
 const res=H.score(R);if(!res)return;
 A.resetScore();lastChime=-1;
 scoring={res, i:0, next:clock+115, bombs:0, broken:0, returned:0, chimes:0, jackpots:0, cascade:false};
 phase='scoring';$('receipt').textContent='Paying out…';buttons();
}
function finish(skip=false){
 if(!scoring)return;
 const s=scoring, res=s.res, stats={bombs:0,broken:0,returned:0,jackpots:0};
 for(const ev of res.ev){
   if(ev.t==='boom')stats.bombs++;
   if(ev.t==='pat'&&ev.k==='line5')stats.jackpots++;
   if(ev.t==='destroy')stats[ev.tmp?'returned':'broken']++;
 }
 board=F.keys(R);scoring=null;phase='done';
 cabinetHeatTo=0;
 if(skip){cabinetHeat=0;show=null;award.hidden=true;sparks=[];flashes=[];floaters=[];patterns=[];gestures=[];titleFx=null;cellFlash.clear();forceDraw=true;stopSamples();}
 if(!payout)payout={start:clock-750,n:res.pay,d:0};
 $('value').textContent=dollar(res.pay);
 let detail=`${dollar(res.C)} Coins × ${Number(res.M.toFixed(2))} Mult = ${dollar(res.pay)}.`;
 if(stats.bombs)detail+=` ${stats.bombs} blasts · ${stats.broken} broken · ${stats.returned} back to the bag.`;
 if(stats.jackpots)detail+=' Jackpot Line scored.';
 $('receipt').textContent=detail;buttons();
}
function floatAt(text,c,r,col){
 if(reduced||floaters.length>15)return;
 const prior=floaters.findIndex(f=>f.c===c&&f.r===r&&clock-f.t<225);
 if(prior>=0)floaters.splice(prior,1);
 floaters.push({text,c,r,col,t:clock});
}
function scatter(p,count,color,range=1){
 if(reduced)return;
 for(let i=0;i<count&&sparks.length<108;i++){
   const angle=rnd()*Math.PI*2,speed=(.45+rnd()*.8)*100*range*W/920;
   sparks.push({x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,t:clock,l:360+rnd()*450,w:1+rnd()*3,c:color,angle});
 }
}
function gesture(kind,c,r){
 if(reduced)return;
 if(gestures.length>=28)gestures.shift();
 gestures.push(M.make(kind,clock,c,r,(rnd()*4294967296)>>>0));
}
function event(e){
 const s=scoring, P=place(), has=Number.isInteger(e.c)&&Number.isInteger(e.r);
 const p=has?center(e.c,e.r):{x:W*.5,y:BH*.63};
 const hit=(color,ms)=>{if(has)cellFlash.set(e.c*3+e.r,{t:clock,color,ms})};
 switch(e.t){
  case 'trig':
   if((board[e.c]?.[e.r]==='bomb'||board[e.c]?.[e.r]==='dynamite')&&e.depth===0){
     hit('#ffad60',290);gesture('fuse',e.c,e.r);return reduced?16:86;
   }
   return 10;
  case 'sym': case 'coin':
   if(e.n){
     hit(e.n>0?'#ffcf83':'#de7284',200);
     if((clock-lastChime)>45&&s.chimes<12){A.note('coin');s.chimes++;lastChime=clock;}
     if(e.t==='coin'||s.chimes%2===0) floatAt((e.n>0?'+':'−')+dollar(Math.abs(e.n)),e.c??2,e.r??1,'#ffdb96');
   }
   return reduced?10:Math.max(17,37/(1+s.i/38));
  case 'boom':{
   s.bombs++;const tune=FX.bomb;
   flashes.push({x:p.x,y:p.y,t:clock,l:485,col:'#f48b3b',r:Math.max(P.cw,P.rh)*1.73,level:tune.level});
   hit('#ffe3a8',390);gesture('boom',e.c,e.r);scatter(p,12,'#ffbb67',1.7);cue('blast','boom');
   titleFx={text:s.bombs===1?'POWDER IGNITES':'CHAIN REACTION',kind:'bomb',t:clock,l:880};
   return reduced?35:s.bombs===1?208:158;
  }
  case 'destroy':
   if(has&&board[e.c]){
     gesture(e.tmp?'return':'shatter',e.c,e.r);
     board[e.c][e.r]=null;
     if(s.bombs&&s.broken+s.returned<4)floatAt(e.tmp?'BACK TO BAG':'BROKEN',e.c,e.r,e.tmp?'#bdcaf1':'#ffbd87');
   }
   s[e.tmp?'returned':'broken']++;return reduced?8:37;
  case 'eat':
   if(has&&board[e.c])board[e.c][e.r]=null;
   return reduced?8:28;
  case 'xform':
   if(has&&board[e.c]){board[e.c][e.r]=e.k;gesture('morph',e.c,e.r);}
   return 24;
  case 'pat':{
   const sweep=S.make({...e,tint:H.TAGCOL[e.tag]},clock,reduced);
   patterns.push(sweep);
   sweep.label=e.n.toUpperCase();
   if(e.k==='line5'||e.k==='full')s.jackpots++;
   if(e.k==='vee'||e.k==='check'||e.k==='corner')s.cascade=true;
   return sweep.gap;
  }
  case 'mult':case 'xmult':
   if(Number.isFinite(e.M))cabinetHeatTo=clamp(Math.log10(Math.max(1,e.M))/2.2);
   if(e.t==='xmult'&&has&&e.n>1){gesture('mult',e.c,e.r);floatAt('×'+Number(e.n.toFixed(2)),e.c,e.r,'#fbc6ff');}
   A.note('mult');return reduced?12:e.t==='xmult'?118:65;
  case 'payout':{
   const kind=s.jackpots?'grand':s.cascade?'cascade':s.bombs?'powder':'clean';
   const tune=FX.ordinary;
   H.G.heat=s.jackpots?.73:s.bombs?.46:.16;
   payout={start:clock,n:e.pay,d:reduced?1:M.roll(kind)};
   award.dataset.kind=kind;award.dataset.total=dollar(e.pay);
   awardLabel.textContent={grand:'JACKPOT',cascade:'PATTERN CASCADE',powder:'POWDER CHAIN',clean:'PAID OUT'}[kind];
   awardTotal.textContent=reduced?dollar(e.pay):'$0';
   show=FXStage.make(kind,clock,F.specs[scene].seed,W<650,reduced);
   award.style.setProperty('--reveal',reduced?'1':'0');award.hidden=false;
   titleFx=null;
   if(!reduced&&kind==='grand'){A.fanfare();} else if(!reduced&&kind==='cascade'){A.pattern();}
   cue('coin',null);
   if(kind==='clean')scatter({x:W*.51,y:BH*.80},tune.particles,'#ffd182',.5);
   return payout.d+70;
  }
 }
 return 6;
}
for(const [k,s] of Object.entries(F.specs)){
 const btn=document.createElement('button');btn.className='scene';btn.dataset.key=k;
 const nn=document.createElement('span');nn.className='number';nn.textContent=String($('scenes').children.length+1).padStart(2,'0');
 const nm=document.createElement('span');nm.textContent=s.name;const desc=document.createElement('small');desc.textContent=s.eyebrow;
 btn.append(nn,nm,desc);btn.onclick=()=>reset(k);$('scenes').append(btn);
}
$('spin').onclick=spin;$('nudge').onclick=nudge;$('replay').onclick=()=>reset();
$('motion').setAttribute('aria-pressed',reduced);$('motion').onclick=()=>{
 reduced=!reduced;$('motion').setAttribute('aria-pressed',reduced);if(reduced){sparks=[];flashes=[];floaters=[];gestures=[];for(const p of patterns){p.reduced=true;p.at=clock;p.pre=0;p.move=0;p.hold=190;p.decay=180;p.end=clock+370;}if(payout)payout.d=0;if(show){show.reduced=true;award.style.setProperty('--scale','1');awardTotal.textContent=award.dataset.total||awardTotal.textContent;}}forceDraw=true;
};
$('lighting').onclick=()=>{live=!live;$('lighting').setAttribute('aria-pressed',live);$('lighting').textContent=live?'Live light':'Light passes muted';forceDraw=true;};
$('mix').hidden=!D.audio;
$('mix').onclick=()=>{mix=!mix;if(!mix)stopSamples();$('mix').setAttribute('aria-pressed',mix);$('mix').textContent=mix?'Mechanical layer on':'Classic audio only';};
$('sound').onclick=()=>{sound=!sound;$('sound').setAttribute('aria-pressed',sound);$('sound').textContent=sound?'Sound on':'Sound off';if(sound)audio();else{A.on=false;A.musOn=false;stopSamples();A.setVol(0,0);}};
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)stopSamples();});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,a,input,select,textarea'))return;
 if(e.code==='Space'&&!$('spin').disabled){e.preventDefault();spin();}
});
new ResizeObserver(()=>{dimensionsDirty=true;forceDraw=true;}).observe(stage);
H.G={heat:0};
reset();init().catch(err=>{$('renderer').textContent='Cabinet did not load';$('receipt').textContent='The cabinet assets could not load. Reload the preview to try again.';console.error(err)});
function box(x,y,w,h,r){
 const rr=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,rr);else ctx.rect(x,y,w,h);
}
function drawTile(k,x,y,w,h,highlight=0,color='#ffcc8a',blur=0){
 if(!k)return;
 const s=Math.min(w,h),cx=x+w/2,cy=y+h*.50;
 if(s<=0||y < -h||y>BH+h)return;
 const tint=map[k]||'#d9af95';
 ctx.save();
 const g=ctx.createRadialGradient(cx,cy+s*.1,0,cx,cy+s*.1,s*.56);
 g.addColorStop(0,rgba(highlight>.04?color:tint,.028+highlight*.23));
 g.addColorStop(.50,rgba(tint,.029+highlight*.11));g.addColorStop(1,rgba(tint,0));
 ctx.fillStyle=g;ctx.fillRect(cx-s*.72,cy-s*.68,s*1.44,s*1.36);
 const im=icons[k],pop=reduced?0:.084*highlight;
 const sz=s*.955*(1+pop);
 if(im){
   if(blur>0){
     ctx.globalAlpha=.20;ctx.drawImage(im,cx-sz/2,cy-sz/2+blur,sz,sz);
     ctx.globalAlpha=.25;ctx.drawImage(im,cx-sz/2,cy-sz/2-blur*.65,sz,sz);
   }
   ctx.globalAlpha=blur>0?.86:1;ctx.drawImage(im,cx-sz/2,cy-sz/2,sz,sz);
   if(highlight>.035){
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=highlight*.25;
    ctx.drawImage(im,cx-sz/2,cy-sz/2,sz,sz);
   }
 }else{
   ctx.font=`650 ${s*.32}px Georgia`;ctx.fillStyle=tint;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(short(k),cx,cy);
 }
 ctx.restore();
}
const atlas=Object.keys(map);
const idle=(c,r)=>['star','moon','coin','cherry','gear'][(c+r*2)%5];
function spinMotion(c){return M.reel(clock-spinStart,c,reduced);}
function painted(){
 const b=place(),{x,y,w,h,cw,rh}=b;
 const paintStrikes=patterns.map(s=>[s,S.sample(s,clock)]);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,BH);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 const shadow=ctx.createLinearGradient(0,y,0,y+h);
 shadow.addColorStop(0,'#090710');shadow.addColorStop(.16,'#1b112c');shadow.addColorStop(.53,'#210e2c');shadow.addColorStop(.92,'#0e0b1c');shadow.addColorStop(1,'#06070a');
 ctx.fillStyle=shadow;ctx.fillRect(x,y,w,h);
 for(let c=0;c<5;c++){
   const xx=x+c*cw;
   const shade=ctx.createLinearGradient(xx,y,xx+cw,y);shade.addColorStop(0,'#06030a9c');shade.addColorStop(.14,'#0e091b25');shade.addColorStop(.51,'#d0b3f112');shade.addColorStop(.78,'#35244117');shade.addColorStop(1,'#030107a7');
   ctx.fillStyle=shade;ctx.fillRect(xx,y,cw,h);
   ctx.strokeStyle='#8f70ba4e';ctx.lineWidth=Math.max(.7,W*.0009);
   if(c>0){ctx.beginPath();ctx.moveTo(xx,y);ctx.lineTo(xx,y+h);ctx.stroke();}
   ctx.save();ctx.beginPath();ctx.rect(xx+1,y,cw-2,h);ctx.clip();
   if(!board.length){
     for(let r=0;r<3;r++){drawTile(idle(c,r),xx,y+r*rh,cw,rh,.03);}
   }else if(phase==='rolling'){
     const m=spinMotion(c);const whole=Math.floor(m.offset), f=m.offset-whole;
     for(let i=-1;i<=3;i++){
       const v=i+whole;
       const fromStart=v-(10+3*c);
       const key=v>=0&&v<3?board[c][v]:fromStart>=0&&fromStart<3?(launchBoard?launchBoard[c][fromStart]:idle(c,fromStart)):M.stopKey(atlas,v,c,F.specs[scene].seed);
       drawTile(key,xx,y+(i-f)*rh,cw,rh,m.brake*.19,'#ffd69f',m.drive*Math.min(12,rh*.13));
     }
   }else if(phase==='nudging'&&c===4){
     const p=M.step(clock-nudgeStart,reduced);
     drawTile(board[c][0],xx,y+(p-1)*rh,cw,rh,reduced?0:.26,'#8ff3ff');
     for(let r=0;r<3;r++)drawTile(oldNudge[r],xx,y+(r+p)*rh,cw,rh,.12);
   }else{
     for(let r=0;r<3;r++){
       const key=board[c][r],cf=cellFlash.get(c*3+r);let glow=cf?fade(clock-cf.t,cf.ms):0, color=cf?.color||'#ffcc8a';
       if(live&&!reduced)for(const flash of flashes){
         const pp=center(c,r),dist=Math.hypot(pp.x-flash.x,pp.y-flash.y), f=fade(clock-flash.t,flash.l);
         const heat=Math.max(0,1-dist/(flash.r*1.40))*f;
         if(heat>glow){glow=heat;color=flash.col;}
       }
       for(const [strike,signal] of paintStrikes){
          const index=strike.cells.findIndex(([x,y])=>x===c&&y===r);
          if(index<0)continue;
          const hit=signal.hot[index];
          if(hit>glow){glow=hit;color='#'+strike.c.map(v=>v.toString(16).padStart(2,'0')).join('');}
       }
       drawTile(key,xx,y+r*rh,cw,rh,reduced?Math.min(glow,.32):glow,color);
     }
   }
   ctx.restore();
 }
 const glass=ctx.createLinearGradient(0,y,0,y+h);
 glass.addColorStop(0,'#09070dcc');glass.addColorStop(.11,'#150d2500');glass.addColorStop(.50,'#dcc7e108');glass.addColorStop(.84,'#200e2600');glass.addColorStop(1,'#0a0711cb');
 ctx.fillStyle=glass;ctx.fillRect(x,y,w,h);
 if(!reduced&&live){
   const gy=y+h*.28, gt=ctx.createLinearGradient(x,gy,x+w*.43,gy+h*.24);
   gt.addColorStop(0,'#efe4ff00');gt.addColorStop(.45,'#efe4ff07');gt.addColorStop(.49,'#e5caff0e');gt.addColorStop(.53,'#efe4ff04');gt.addColorStop(1,'#d7c0ed00');
   ctx.fillStyle=gt;ctx.fillRect(x,y,w,h);
 }
 ctx.restore();
 ctx.strokeStyle='#f6ba713d';ctx.lineWidth=Math.max(1,W*.0016);ctx.strokeRect(x-.5,y-.5,w+1,h+1);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 for(const cue of gestures)M.paint(ctx,cue,clock,center(cue.c,cue.r),Math.min(cw,rh),b);
 const crowd=1/(1+Math.max(0,patterns.length-1)*.36);
 for(let i=0;i<patterns.length;i++)S.draw(ctx,patterns[i],clock,center,Math.min(cw,rh),i===patterns.length-1?1:crowd);
 ctx.restore();
 if(!reduced&&live)for(const fl of flashes){
   const age=clock-fl.t, t=clamp(age/fl.l),rad=fl.r*out3(t)*.9+1;
   ctx.strokeStyle=rgba(fl.col,fade(age,fl.l)*.66);ctx.lineWidth=Math.max(1.2,W*.0042)*(1-t)+.6;
   ctx.beginPath();ctx.arc(fl.x,fl.y,rad,0,Math.PI*2);ctx.stroke();
   if(t<.48){ctx.strokeStyle=rgba('#ffe8b0',(1-t*2)*.45);ctx.lineWidth=ctx.lineWidth*.5;ctx.beginPath();ctx.arc(fl.x,fl.y,rad*.63,0,Math.PI*2);ctx.stroke();}
 }
 if(!reduced)for(const p of sparks){
   const age=(clock-p.t)/1000,a=fade(clock-p.t,p.l);
   ctx.save();ctx.translate(p.x+p.vx*age,p.y+p.vy*age+100*age*age);ctx.rotate(p.angle+age*5);
   ctx.fillStyle=rgba(p.c,a);ctx.fillRect(-p.w/2,-p.w/2,p.w,p.w*(1.5-age*.3));ctx.restore();
 }
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const f of floaters){
   const a=fade(clock-f.t,560);
   ctx.font=`750 ${clamp(W*.020,9,27)}px system-ui`;
   ctx.lineWidth=Math.max(2,W*.003);ctx.strokeStyle=rgba('#180d13',a*.85);ctx.fillStyle=rgba(f.col,a);
   const p=center(f.c,f.r), yy=p.y-rh*.36-(1-a)*rh*.14;
   const enter=clamp((clock-f.t)/160), scale=1+.18*Math.sin(enter*Math.PI);
   ctx.save();ctx.translate(p.x,yy);ctx.scale(scale,scale);ctx.strokeText(f.text,0,0);ctx.fillText(f.text,0,0);ctx.restore();
 }
 if(titleFx){
   const age=clock-titleFx.t, alpha=clamp(age/105)*fade(Math.max(0,age-titleFx.l*.66),titleFx.l*.34);
   const strikeCaption=titleFx.kind==='strike',captionY=strikeCaption?y+h*.947:y+h*.67;
   const fw=w*(strikeCaption?.67:.88), fh=clamp(W*(strikeCaption?.029:.064),22,strikeCaption?42:76);
   ctx.fillStyle=rgba('#21141d',alpha*.93);box(W*.5-fw*.5,captionY-fh*.5,fw,fh,6);ctx.fill();
   ctx.strokeStyle=rgba('#e6bb7b',alpha*.72);ctx.lineWidth=1;ctx.stroke();
   ctx.font=`500 ${clamp(W*(strikeCaption?.019:.035),12,strikeCaption?33:52)}px Georgia`;
   ctx.fillStyle=rgba('#ffe5ac',alpha);ctx.fillText(titleFx.text,W*.5,captionY,fw*.93);
 }
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=last?clamp(now-last,0,46):0;last=now;clock+=dt;
 if(!uploaded)return;
 const {w,h}=sized();
 let dynamic=phase==='rolling'||phase==='scoring'||phase==='nudging';
 if(!reduced&&live&&Math.abs(cabinetHeat-cabinetHeatTo)>.008){
   cabinetHeat+=(cabinetHeatTo-cabinetHeat)*(1-Math.exp(-dt*(cabinetHeatTo>cabinetHeat?.008:.0038)));
   dynamic=true;
 }else cabinetHeat=reduced||!live?0:cabinetHeatTo;
 A.tick(dt/1000);
 if(phase==='rolling'){
   let done=true;
   for(let c=0;c<5;c++){
     const m=spinMotion(c);
     if(m.done&&!(stopMask&(1<<c))){stopMask|=1<<c;gesture('stop',c,2);if(!reduced||c===4)cue('reel','stop');}
     if(!(reduced?m.done:m.finished))done=false;
   }
   if(done){phase='decide';buttons();$('receipt').textContent=scene==='nudge'?'The top row is one Coin short. Nudge reel five or pay the current board.':'Reels locked. Press Pay out to score this board.';}
 }else if(phase==='nudging'&&(reduced||clock-nudgeStart>=FX.nudge.shift)){phase='decide';buttons();}
 if(phase==='scoring'&&clock>=scoring.next){
   if(scoring.i>=scoring.res.ev.length)finish();
   else{const e=scoring.res.ev[scoring.i++];scoring.next=clock+event(e);}
 }
 if(payout){
   const p=payout.d?clamp((clock-payout.start)/payout.d):1;
   if(p<1){const format=dollar(payout.n*M.count(p));$('value').textContent=format;if(!reduced)awardTotal.textContent=format;dynamic=true;}
   else{$('value').textContent=dollar(payout.n);awardTotal.textContent=dollar(payout.n);payout=null;}
 }
 flashes=flashes.filter(o=>clock-o.t<o.l);sparks=sparks.filter(o=>clock-o.t<o.l);gestures=gestures.filter(o=>clock-o.at<o.life);
 for(const strike of patterns){
   const f=S.sample(strike,clock);
   for(let i=0;i<f.visits.length;i++){
     if(f.visits[i]<0||strike.shot.has(i))continue;
     strike.shot.add(i);
     const [c,r]=strike.cells[i];
     if(!strike.reduced){
       scatter(center(c,r),strike.hero?11:5,'#'+strike.c.map(v=>v.toString(16).padStart(2,'0')).join(''),strike.hero?1.62:.79);
       if(i>0)A.note('retrig');
     }
     if(i===0)A.pattern();
     if(i===f.visits.length-1){
       titleFx={text:strike.label,kind:'strike',t:clock,l:strike.hero?840:590};
       if(strike.hero)A.note('mult');
     }
   }
 }
 patterns=patterns.filter(o=>clock<o.end);floaters=floaters.filter(o=>clock-o.t<565);
 for(const [k,v] of cellFlash)if(clock-v.t>v.ms)cellFlash.delete(k);
 if(titleFx&&clock-titleFx.t>titleFx.l)titleFx=null;
 if(show&&clock-show.at>=show.duration){show=null;award.hidden=true;}
 if(show){
   const age=clock-show.at;
   const opacity=show.reduced?1:clamp(age/145)*clamp((show.duration-age)/420);
   const t=clamp(age/(show.big?284:216));
   const scale=show.reduced?1:1-.37*(1-out3(t))+.19*Math.sin(t*Math.PI)*(1-t*.36);
   award.style.setProperty('--reveal',opacity.toFixed(3));award.style.setProperty('--scale',scale.toFixed(3));
 }
 dynamic=dynamic||sparks.length||patterns.length||flashes.length||cellFlash.size||gestures.length||floaters.length||titleFx||show;
 const redraw=forceDraw||dynamic||dirty;
 if(redraw){painted();fx.setTransform(dpr,0,0,dpr,0,0);fx.clearRect(0,0,W,BH);FXStage.draw(fx,show,clock,screenOpening(),W,BH);forceDraw=false;dirty=!!dynamic;}
 if(redraw){
   let burst=0,blastX=.5,blastY=.57,chase=-1,practical=live?.83:0,spillTone=[.16,.061,.013],strikeTone=[.21,.087,.028];
   if(live&&!reduced){
     if(phase==='rolling')practical=.66+.065*Math.sin((clock-spinStart)/140);
     const tap=gestures.findLast(g=>g.kind==='stop'||g.kind==='nudge');
     if(tap){
       const p=center(tap.c,tap.r), a=project(p.x,p.y);
       const power=fade(clock-tap.at,tap.life);
       if(tap.kind==='stop'){chase=a.x;practical+=.12*power;}else{burst=.35*power;blastX=a.x;blastY=a.y;spillTone=[.019,.092,.145];}
     }
     for(const fl of flashes){const k=fade(clock-fl.t,fl.l)*fl.level;if(k>burst){burst=k;const pos=project(fl.x,fl.y);blastX=pos.x;blastY=pos.y;}}
     if(show){
       const reveal=FXStage.signal(show,clock);
       const a=clamp((clock-show.at)/1250);
       if(show.big){
         chase=.5-.48*Math.cos(a*Math.PI*2);
         practical+=reveal*.40;
       }
       if(reveal>burst){burst=reveal;const pos=project(W*.47,BH*.55);blastX=pos.x;blastY=pos.y;if(show.kind==='cascade')spillTone=[.029,.14,.14];}
     }
   }
   let strike=0,strikeX=.5,strikeY=.44;
   if(live&&!reduced)for(const sweep of patterns){
     const lamp=S.lamp(sweep,clock,center);
     if(lamp&&lamp.level>strike){
       strike=lamp.level;strikeTone=sweep.c.map(v=>.235*(v/255)**2.25);
       const pos=project(lamp.p.x,lamp.p.y);strikeX=pos.x;strikeY=pos.y;
       if(sweep.major&&lamp.travel)chase=strikeX;
     }
   }
   paintCabinet(w,h,{burst,blastX,blastY,chase,practical,strike,strikeX,strikeY,spillTone,strikeTone,cabinetHeat,time:live&&!reduced?clock/1000:-9});
 }
}
requestAnimationFrame(frame);
})();
