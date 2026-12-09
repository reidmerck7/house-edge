/* HOUSE EDGE — canvas renderer: room, cabinet, reels, symbols, strikes, particles (0.5.0 "Night Shift" machine)
   Presentation only. Nothing in this file reads or advances the game RNG (Math.random is used for looks). */
(function(){
const HE = globalThis.HE;
const G = HE.G = {W:0,H:0,dpr:1,t:0,heat:0,heatT:0,shake:0,zoom:1,zoomT:1,hitstop:0,flash:0,flashCol:'#fff',
  parts:[],pops:[],lines:[],coins:[],stamps:[],disp:null,cells:{},reel:null,hover:null,L:{},slow:0,dim:0,beat:0,bills:[],
  chase:0,rays:0,raysT:0,neon:null,banner:null,shiftAnim:{},sweep:0,rm:false};
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const easeOutBack=t=>{const c1=1.9,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const easeOut3=t=>1-Math.pow(1-t,3);
HE.ease={easeOutBack};
const FONT_D="'Limelight', 'Didot', Georgia, serif", FONT_U="'Outfit', 'Avenir Next', system-ui, sans-serif";
const EMOJI_F='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
G.FONT_D=FONT_D;
// Night Shift palette: obsidian + plum body, machined blue-dark steel, a warm metal lip, rose practicals, cyan pips.
const PAL={rose:'#ff3e8a',rose2:'#ff8cc0',cyan:'#27e3ff',cyan2:'#9ff4ff',gold:'#e8c66a',gold2:'#fff0b8',steel0:'#2a2d3e',steel1:'#151621',steel2:'#0b0b12',ink:'#07050a'};
G.PAL=PAL;
const RARCOL=[null,'#57e389','#5fb4ff',null];
const rmq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;
G.rm=!!(rmq&&rmq.matches);if(rmq&&rmq.addEventListener)rmq.addEventListener('change',()=>{G.rm=rmq.matches});

/* ---------- setup ---------- */
G.init = function(cv){
  G.cv=cv; G.cx=cv.getContext('2d');
  G.resize=()=>{
    G.phone=navigator.maxTouchPoints>0 && (innerWidth<=950||innerHeight<=550);
    const dpr=Math.min(window.devicePixelRatio||1,G.phone?(G.lite?1.15:1.5):2);
    const changed=G.W!==innerWidth||G.H!==innerHeight||G.dpr!==dpr;
    G.W=innerWidth;G.H=innerHeight;G.dpr=dpr;
    if(changed){
      cv.width=Math.round(G.W*dpr);cv.height=Math.round(G.H*dpr);
      cv.style.width=G.W+'px';cv.style.height=G.H+'px';
      clearSprites(TC);clearSprites(EC);roomStamp=-1;cabStatic=null;
    }
    G.layout();
  };
  addEventListener('resize',G.resize);
  // phones report the new size late after a rotation (iOS especially), so re-measure a few times as it settles
  const kick=()=>{G.resize();requestAnimationFrame(()=>G.resize());setTimeout(G.resize,200);setTimeout(G.resize,500);setTimeout(G.resize,1000)};
  addEventListener('orientationchange',kick);
  if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',kick);
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>G.resize());
  const omq=window.matchMedia&&matchMedia('(orientation: portrait)');if(omq&&omq.addEventListener)omq.addEventListener('change',kick);
  if(window.ResizeObserver)new ResizeObserver(()=>G.layout()).observe(document.getElementById('machine-space'));
  G.resize();
};
G.layout = function(){
  const R=HE.run, cols=R?R.cols:5, rows=R?R.rows:3, W=G.W, H=G.H;
  const space=document.getElementById('machine-space').getBoundingClientRect();
  if(space.width>0 && space.height>0){
    const gap=3, padX=12, padTop=space.height<300?40:52, padBot=16;
    const cs=Math.max(12,Math.floor(Math.min(150,
      (space.width-2*padX-16-gap*(cols-1))/cols,
      (space.height-padTop-padBot-10-gap*(rows-1))/rows)));
    const gw=cols*cs+(cols-1)*gap, gh=rows*cs+(rows-1)*gap;
    const w=gw+2*padX,h=gh+padTop+padBot;
    const cx=space.left+space.width/2,x=Math.round(cx-w/2),y=Math.round(space.top+(space.height-h)/2);
    G.L={compact:true,side:0,top:y,cs,gap,cols,rows,gx:x+padX,gy:y+padTop,gw,gh,cab:{x,y,w,h},cx,cy:y+padTop+gh/2,trayY:H-12,plateY:y+h,marH:padTop-12};
    cabStatic=null;HE.UI.onLayout(G.L);return;
  }
  const side = W>1180?236:W>900?196:0;
  const top=168, bottom=Math.max(84, H*.1);
  const availW=W-side*2-48, availH=H-top-bottom;
  const gap=Math.round(clamp(W/200,5,8));
  const padX=26, padTop=84, padBot=96;
  const cs=Math.floor(clamp(Math.min((availW-padX*2-gap*(cols-1))/cols,(availH-padTop-padBot-gap*(rows-1))/rows),54,170));
  const gw=cols*cs+(cols-1)*gap, gh=rows*cs+(rows-1)*gap;
  const cw=gw+padX*2, ch=gh+padTop+padBot;
  const cx=Math.round(W/2-cw/2), cy=Math.round(top+(availH-ch)/2);
  G.L={side,top,cs,gap,cols,rows,gx:cx+padX,gy:cy+padTop,gw,gh,cab:{x:cx,y:cy,w:cw,h:ch},cx:W/2,cy:cy+padTop+gh/2,trayY:H-96,
    plateY:cy+padTop+gh+22,marH:padTop-22};
  cabStatic=null;
  if(HE.UI&&HE.UI.onLayout) HE.UI.onLayout(G.L);
};
G.cellXY = (c,r) => ({x:G.L.gx+c*(G.L.cs+G.L.gap)+G.L.cs/2, y:G.L.gy+r*(G.L.cs+G.L.gap)+G.L.cs/2});
G.cellAt = (x,y) => {const L=G.L;const c=Math.floor((x-L.gx)/(L.cs+L.gap)),r=Math.floor((y-L.gy)/(L.cs+L.gap));
  if(c<0||r<0||c>=L.cols||r>=L.rows)return null;const lx=x-L.gx-c*(L.cs+L.gap),ly=y-L.gy-r*(L.cs+L.gap);if(lx>L.cs||ly>L.cs)return null;return{c,r}};
G.cellState = (c,r) => G.cells[c+','+r]||(G.cells[c+','+r]={pulse:0,hl:0,hlCol:'#fff',flip:0,shake:0,gone:0,glow:0,lx:0,ly:0,lunge:0,crack:0});

/* ---------- colour of the room: Midnight Deco -> Neon Overdrive (follows the live multiplier) ---------- */
G.heatCol = (h,a=1) => {
  if(h<.35){return `hsla(42,${lerp(70,80,h/.35)}%,${lerp(60,62,h/.35)}%,${a})`}
  if(h<.8){const t=(h-.35)/.45;const hue=lerp(42,-25,t);return `hsla(${(hue+360)%360},95%,62%,${a})`}
  return `hsla(${(G.t*140)%360},100%,62%,${a})`;
};
G.heatHue = h => h<.35?42:h<.8?(lerp(42,-25,(h-.35)/.45)+360)%360:(G.t*140)%360;

/* ---------- sprite caches ---------- */
const EC=new Map(), TC=new Map();
function clearSprites(cache){for(const canvas of cache.values()){canvas.width=1;canvas.height=1}cache.clear()}
function trimSprites(cache,max){
  if(cache.size<max)return;
  const oldest=cache.keys().next().value,canvas=cache.get(oldest);
  cache.delete(oldest);canvas.width=1;canvas.height=1;
}
// emoji with an optional baked drop shadow; rendered once per (glyph, size bucket)
G.emoji = function(ctx,e,x,y,size,alpha=1,shadow){
  const b=Math.max(16,Math.round(size/8)*8), key=e+'|'+b+(shadow?'|s':'');
  let c=EC.get(key);
  if(!c){trimSprites(EC,G.phone?120:420);c=document.createElement('canvas');const p=Math.ceil(b*1.5);c.width=c.height=p*2;const x2=c.getContext('2d');x2.scale(2,2);
    x2.font=`${b}px ${EMOJI_F}`;x2.textAlign='center';x2.textBaseline='middle';
    if(shadow){x2.shadowColor='rgba(0,0,0,.75)';x2.shadowBlur=b*.16;x2.shadowOffsetY=b*.07}
    x2.fillText(e,p/2,p/2+b*.06);EC.set(key,c)}
  const s=size/b, w=c.width/2*s;
  const a0=ctx.globalAlpha;ctx.globalAlpha=a0*alpha;ctx.drawImage(c,x-w/2,y-w/2,w,w);ctx.globalAlpha=a0;
};
function rr2(ctx,x,y,w,h,r){ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function rr(ctx,x,y,w,h,r){ctx.beginPath();rr2(ctx,x,y,w,h,r)}
G.rr=rr;
// chamfered (cut-corner) rectangle: the sharp, machined silhouette used across the cabinet
function cham(ctx,x,y,w,h,c){ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w-c,y);ctx.lineTo(x+w,y+c);ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x+c,y+h);ctx.lineTo(x,y+h-c);ctx.lineTo(x,y+c);ctx.closePath()}
G.cham=cham;
// soft light pool, cached per colour
function poolSprite(col){
  const key='pool|'+col;let c=TC.get(key);if(c)return c;
  c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,col);g.addColorStop(.35,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*.45)+')'));g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);TC.set(key,c);return c;
}
const hexA=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
G.hexA=hexA;
// glow ring around a cell, blurred once and cached per colour + size
function glowSprite(col,size){
  const S=Math.round(size), key='glow|'+col+'|'+S+'|'+G.dpr; let c=TC.get(key); if(c) return c;
  trimSprites(TC,G.phone?90:600);const P=34; c=document.createElement('canvas'); c.width=c.height=Math.ceil((S+P*2)*G.dpr);
  const x=c.getContext('2d'); x.scale(G.dpr,G.dpr); x.shadowColor=col; x.shadowBlur=22; x.strokeStyle=col; x.lineWidth=3; rr(x,P+2,P+2,S-4,S-4,S*.14); x.stroke(); x.shadowBlur=0;x.lineWidth=1.5;x.strokeStyle='rgba(255,255,255,.85)';x.stroke();
  c.pad=P; TC.set(key,c); return c;
}

/* ---------- symbols: no chunky tiles; each emoji sits in a tag-coloured light pool on the glass ---------- */
G.tile = function(ctx,s,cx,cy,size,o={}){
  const d=HE.SYM[s.k]; if(!d) return;
  const sc=o.scale||1, S=size*sc, x=cx-S/2, y=cy-S/2;
  ctx.save();
  if(o.alpha!=null) ctx.globalAlpha=o.alpha;
  const tag=d.tags&&d.tags[0], tcol=HE.TAGCOL[tag]||'#ffe28a';
  // enhancement backings
  if(s.e&&!o.blur){const E=HE.ENH[s.e];
    if(s.e=='holo'||s.e=='prism'){ctx.save();rr(ctx,x+S*.08,y+S*.08,S*.84,S*.84,S*.14);ctx.clip();
      const hg=ctx.createLinearGradient(x,y+((G.t*60)%S),x+S,y+S);for(let i=0;i<=4;i++)hg.addColorStop(i/4,`hsla(${(G.t*80+i*90)%360},100%,65%,${s.e=='prism'?.28:.17})`);
      ctx.fillStyle=hg;ctx.fillRect(x,y,S,S);ctx.restore()}
    else{const pa=s.e=='cursed'?.5:.34;ctx.drawImage(poolSprite(hexA(E.c,pa)),cx-S*.55,cy-S*.55,S*1.1,S*1.1)}
    if(s.e=='steel'){ctx.strokeStyle='rgba(214,226,240,.55)';ctx.lineWidth=Math.max(1.5,S*.02);rr(ctx,x+S*.09,y+S*.09,S*.82,S*.82,S*.14);ctx.stroke()}
  }
  // light pool in the symbol's first tag colour; flares on a pulse
  const flare=o.flare||0;
  if(!o.blur){ctx.drawImage(poolSprite(hexA(tcol,.26+flare*.5)),cx-S*(.5+flare*.15),cy-S*(.46+flare*.15),S*(1+flare*.3),S*(1+flare*.3))}
  // highlight ring
  if(o.hl>.02){const gs=glowSprite(o.hlCol||'#ffd75e',size),gw=(size+gs.pad*2)*sc,a=ctx.globalAlpha;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*Math.min(1,o.hl);ctx.drawImage(gs,cx-gw/2,cy-gw/2,gw,gw);ctx.globalAlpha=a;ctx.globalCompositeOperation='source-over'}
  // rarity: Deco corner brackets (green uncommon, blue rare, cycling legendary)
  if(d.r>0&&!o.blur&&S>34){const col=d.r==3?`hsl(${(G.t*120)%360},100%,68%)`:RARCOL[d.r];const k=S*.13,m=S*.07;
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.5,S*.022);ctx.lineCap='square';ctx.beginPath();
    ctx.moveTo(x+m,y+m+k);ctx.lineTo(x+m,y+m);ctx.lineTo(x+m+k,y+m);ctx.moveTo(x+S-m-k,y+m);ctx.lineTo(x+S-m,y+m);ctx.lineTo(x+S-m,y+m+k);ctx.stroke();
    if(d.r==3){ctx.moveTo(x+m,y+S-m-k);ctx.lineTo(x+m,y+S-m);ctx.lineTo(x+m+k,y+S-m);ctx.moveTo(x+S-m-k,y+S-m);ctx.lineTo(x+S-m,y+S-m);ctx.lineTo(x+S-m,y+S-m-k);ctx.stroke()}}
  // the symbol
  const flip=o.flip||0, fx=flip?Math.abs(Math.cos(flip*Math.PI)):1;
  if(!o.hidden){
    if(o.blur){ctx.save();ctx.translate(cx,cy);ctx.scale(1,1+o.blur*.55);G.emoji(ctx,d.e,0,0,S*.62,.42);ctx.restore();
      ctx.save();ctx.translate(cx,cy-S*.16*o.blur);ctx.scale(1,1+o.blur*.9);G.emoji(ctx,d.e,0,0,S*.62,.18);ctx.restore()}
    else if(fx<.999){ctx.save();ctx.translate(cx,cy-S*.03);ctx.scale(Math.max(.04,fx),1);G.emoji(ctx,d.e,0,0,S*.64,1,true);ctx.restore()}
    else G.emoji(ctx,d.e,cx,cy-S*.03,S*.64,1,true);
  } else {ctx.fillStyle='rgba(159,244,255,.18)';ctx.font=`${S*.42}px ${FONT_D}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',cx,cy)}
  if(o.blur){ctx.restore();return}
  // badges
  const bs=Math.max(10,S*.15);ctx.font=`800 ${bs}px ${FONT_U}`;ctx.textBaseline='middle';
  const val=HE.symVal(s);
  const chip=(t,col,bg)=>{ctx.textAlign='right';const tw=ctx.measureText(t).width+bs*.8,bx=x+S-tw-S*.05,by=y+S-bs*1.32-S*.04;
    ctx.fillStyle=bg;cham(ctx,bx,by,tw,bs*1.22,bs*.32);ctx.fill();ctx.fillStyle=col;ctx.fillText(t,x+S-S*.05-bs*.4,by+bs*.64)};
  if(s.g)chip('$'+HE.fmt(val)+'▲','#7dffb2','rgba(6,20,12,.86)');
  else if(!o.noVal&&val!=0&&S>58)chip((val<0?'-$':'$')+HE.fmt(Math.abs(val)),val<0?'#ff6b86':'#ffe28a','rgba(12,6,14,.8)');
  if(d.cd){const left=Math.max(0,d.cd-(s.cnt||0));ctx.fillStyle='rgba(12,6,14,.88)';ctx.beginPath();ctx.arc(x+S*.08+bs*.7,y+S*.08+bs*.7,bs*.72,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(255,215,94,.6)';ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle='#ffd75e';ctx.textAlign='center';ctx.fillText(left,x+S*.08+bs*.7,y+S*.08+bs*.75)}
  if(s.e){const E=HE.ENH[s.e];ctx.fillStyle=E.c;ctx.beginPath();ctx.arc(x+S-S*.1,y+S*.1+bs*.2,bs*.3,0,TAU);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1.5;ctx.stroke()}
  if(s.wildT||d.wild){ctx.font=`800 ${bs*.8}px ${FONT_U}`;ctx.textAlign='center';ctx.fillStyle=`hsl(${(G.t*200)%360},100%,75%)`;ctx.fillText('WILD',cx,y+S*.12)}
  ctx.restore();
};

/* ---------- reels ---------- */
// G.reel = {t, cols:[{stop,strip,done,land,held}], tension, speed}. Stops stagger 170 ms (0.3.0 timing).
G.startReels = function(board, keys, speed, tension){
  const cols=board.length; const R={t:0,cols:[],tension:tension>=0?tension:-1,speed};
  for(let c=0;c<cols;c++){const strip=[];for(let i=0;i<16;i++)strip.push(keys[Math.floor(Math.random()*keys.length)]||'coin');
    let stop=(.5+c*.17)/speed; if(c==tension) stop+=1.1/speed+(.6/speed);
    R.cols.push({stop,strip,done:false,land:0,held:false,pos:0,vel:0})}
  G.reel=R;
  if(HE.Audio&&HE.Audio.whir)HE.Audio.whir(cols);
};
G.slam = () => {const R=G.reel;if(!R)return;R.cols.forEach((c,i)=>{if(!c.done)c.stop=Math.min(c.stop,R.t+.05+i*.04)})};
G.reelHold = c => {if(G.reel&&G.reel.cols[c]){G.reel.cols[c].held=true;G.reel.cols[c].done=true;G.reel.cols[c].land=1;if(HE.Audio&&HE.Audio.whirDrop)HE.Audio.whirDrop()}};
// one real step of a Nudge: the column slides in from the direction it came and settles
G.nudgeAnim = (c,dir) => {G.shiftAnim[c]={t:0,dir};const L=G.L;G.lane(c,PAL.cyan,.5)};
const laneFx={};G.lane=(c,col,a)=>{laneFx[c]={col,a,t:0}};

/* ---------- popups, stamps, particles ---------- */
G.pop = (x,y,text,col='#ffd75e',size=26,life=1,o={}) => {
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];if(Math.abs(p.x-x)<60&&Math.abs(p.y-y)<size*.9){if(p.col==col||p.t>.25)G.pops.splice(i,1);else{y=p.y-size*1.05;break}}}
  G.pops.push(Object.assign({x,y,text,col,size,t:0,life,vy:-34},o));while(G.pops.length>18)G.pops.shift()};
// pattern names slam onto the glass in Deco letters
G.stamp = (text,col,big=false) => {G.stamps.length=Math.min(G.stamps.length,2);G.stamps.push({text,col,big,t:0,life:big?1.7:1.1})};
const PCAP=()=>G.phone?(G.lite?70:140):(G.lite?280:640);
const burstCount=n=>Math.min(G.phone?Math.ceil(n*(G.lite?.35:.65)):n,Math.max(0,PCAP()-G.parts.length));
G.spark = (x,y,n,col,spd=220,life=.7,size=3) => {n=burstCount(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,v=spd*(.3+Math.random()*.7);G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.3,t:0,life:life*(.6+Math.random()*.6),size:size*(.6+Math.random()*.8),col,type:'spark',g:420})}};
G.fountain = (x,y,n,col,spd=520) => {n=burstCount(n);for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*1.1,v=spd*(.45+Math.random()*.55);G.parts.push({x:x+(Math.random()-.5)*30,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:.9+Math.random()*.6,size:2+Math.random()*3,col,type:'spark',g:900})}};
G.shards = (x,y,n,cols,size) => {n=burstCount(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,v=120+Math.random()*260;G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160,t:0,life:.8+Math.random()*.4,size:size*(.08+Math.random()*.14),col:cols[i%cols.length],type:'shard',rot:Math.random()*TAU,vr:(Math.random()-.5)*14,g:1000})}};
// the paying icon pops: snap scale, a bright outline in the event colour, and a frame that punches outward
G.cellPop = (c,r,col) => {const s=G.cellState(c,r),p=G.cellXY(c,r);s.pulse=1;s.hl=1;s.hlCol=col;if(G.parts.length<PCAP()+20)G.parts.push({x:p.x,y:p.y,s:G.L.cs,t:0,life:.32,col,type:'frame'})};
G.ring = (x,y,col,r0,r1,life,w=4) => {if(G.parts.length<PCAP()+20)G.parts.push({x,y,t:0,life,col,type:'ring',r0,r1,w})};
G.confetti = (n) => {if(G.rm)return;n=burstCount(n);if(G.lite)n=Math.floor(n/2);for(let i=0;i<n;i++)G.parts.push({x:Math.random()*G.W,y:-20-Math.random()*200,vx:(Math.random()-.5)*80,vy:120+Math.random()*200,t:0,life:2.2+Math.random()*1.4,size:6+Math.random()*6,col:`hsl(${Math.random()*360},95%,62%)`,type:'conf',rot:Math.random()*TAU,vr:(Math.random()-.5)*10,g:60})};
// a bloom of sparks from a point: used for big wins (visual only, never a score)
G.firework = (x,y,hue) => {if(G.rm)return;const col=`hsl(${hue},100%,66%)`;G.ring(x,y,col,4,90,.7,5);G.spark(x,y,34,col,520,1,3);G.spark(x,y,10,'#fff',300,.5,2)};
G.flyEmoji = (e,x,y,tx,ty,life=.6,o={}) => G.parts.push(Object.assign({x,y,sx:x,sy:y,tx,ty,t:0,life,e,type:'fly'},o));
// a comet that carries an amount from its source to a meter; cb fires on arrival (display only)
G.streak = (x,y,tx,ty,col,life=.2,cb) => {G.parts.push({sx:x,sy:y,tx,ty,x,y,t:0,life,col,type:'streak',cb,bend:(Math.random()-.5)*.5})};
G.beam = (cells,col,label,big) => {G.lines.forEach((l,i)=>{if(G.lines.length-i>3)l.life=Math.min(l.life,l.t+.35)});G.lines.push({cells,col,label,t:0,life:1.6,big:!!big,hit:0})};
G.bump = (amt=.5) => {G.shake=Math.max(G.shake,G.rm?0:amt)};
G.punch = (z=.04) => {if(!G.rm)G.zoom=1+z};
G.flashScreen = (col,a=.5) => {G.flash=G.rm?Math.min(a,.12):a;G.flashCol=col};
// celebration state for the cabinet (chase lights, side neon, rays)
G.celebrate = (o) => {if(o.chase!=null)G.chase=Math.max(G.chase,o.chase);if(o.rays!=null)G.rays=Math.max(G.rays,o.rays);if(o.neon)G.neon={col:o.neon,t:0,life:o.life||1.6,cycle:!!o.cycle}};
G.setBanner = (text,col,life=2,o={}) => {G.banner=text?Object.assign({text,col,t:0,life},o):null};

/* ---------- winnings: light transfer instead of a pile of coins ---------- */
function moneyPoint(){const el=document.getElementById('money');if(!el)return{x:G.W/2,y:30};const b=el.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}}
G.drainCoins = function(){};
G.dropCoins = function(n,x,y,kind){
  const m=moneyPoint();n=Math.min(n,G.phone?(G.lite?10:18):40);
  const col=kind=='gem'?'#ff9cf0':'#ffd75e';
  for(let i=0;i<n;i++){const sx=x+(Math.random()-.5)*G.L.gw*.6,sy=y+(Math.random()-.5)*40;
    G.parts.push({sx,sy,tx:m.x+(Math.random()-.5)*20,ty:m.y,x:sx,y:sy,t:-i*.03,life:.55+Math.random()*.2,col,type:'streak',bend:(Math.random()-.5)*1.4,small:1})}
};

/* ---------- frame ---------- */
G.update = function(dt){
  G.t+=dt;
  const sdt = G.hitstop>0 ? 0 : dt; if(G.hitstop>0) G.hitstop-=dt;
  G.heat += (G.heatT-G.heat)*(1-Math.exp(-dt*(G.heatT>G.heat?6:.9)));
  G.shake=Math.max(0,G.shake-dt*2.8); G.zoom+=(G.zoomT-G.zoom)*(1-Math.exp(-dt*7)); G.flash=Math.max(0,G.flash-dt*2.4);
  G.chase=Math.max(0,G.chase-dt*.45); G.rays=Math.max(0,G.rays-dt*.35); G.sweep=(G.sweep+dt)%7;
  if(G.neon){G.neon.t+=dt;if(G.neon.t>=G.neon.life)G.neon=null}
  if(G.banner){G.banner.t+=dt;if(G.banner.t>=G.banner.life&&!G.banner.hold)G.banner=null}
  G.beat = HE.Audio?HE.Audio.beat:0;
  for(const k in G.cells){const s=G.cells[k];s.pulse=Math.max(0,s.pulse-sdt*3.6);s.hl=Math.max(0,s.hl-sdt*1.5);s.shake=Math.max(0,s.shake-sdt*3);s.flip=s.flip>0?Math.max(0,s.flip-sdt*2.6):0;s.lunge=Math.max(0,s.lunge-sdt*3.4);s.crack=Math.max(0,s.crack-sdt*1.4)}
  for(const c in G.shiftAnim){const a=G.shiftAnim[c];a.t+=sdt;if(a.t>.3)delete G.shiftAnim[c]}
  for(const c in laneFx){const f=laneFx[c];f.t+=dt;if(f.t>.6)delete laneFx[c]}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t+=sdt;
    if(p.type=='streak'&&p.t>=p.life&&p.cb){const cb=p.cb;p.cb=null;try{cb()}catch(e){}}
    if(p.t>=p.life){G.parts.splice(i,1);continue}
    if(p.type=='spark'||p.type=='shard'||p.type=='conf'){p.vy+=(p.g||0)*sdt;p.x+=p.vx*sdt;p.y+=p.vy*sdt;if(p.vr)p.rot+=p.vr*sdt}}
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t+=sdt;p.y+=p.vy*sdt;p.vy*=.94;if(p.t>=p.life)G.pops.splice(i,1)}
  for(let i=G.stamps.length-1;i>=0;i--){const p=G.stamps[i];p.t+=sdt;if(p.t>=p.life)G.stamps.splice(i,1)}
  for(let i=G.lines.length-1;i>=0;i--){const l=G.lines[i];l.t+=sdt;strikeHits(l);if(l.t>=l.life)G.lines.splice(i,1)}
  if(G.reel){const R=G.reel;R.t+=sdt;let all=true;let spinning=0;
    R.cols.forEach((c,i)=>{if(!c.done&&R.t>=c.stop){c.done=true;c.land=0;if(HE.Audio&&HE.Audio.whirDrop)HE.Audio.whirDrop();if(HE.UI)HE.UI.onReelStop(i)}
      if(c.done)c.land=Math.min(1,c.land+sdt/.26);else{all=false;spinning++}});
    if(HE.Audio&&HE.Audio.whirLevel)HE.Audio.whirLevel(spinning,R.tension>=0&&!R.cols[R.tension].done&&R.cols.filter(c=>!c.done).length==1);
    if(all&&R.cols.every(c=>c.land>=1)){G.reel=null;if(HE.Audio&&HE.Audio.whirStop)HE.Audio.whirStop();if(HE.UI)HE.UI.onReelsDone()}}
};
// strikes light each true cell as the head reaches it
function strikeHits(l){
  const n=l.cells.length;if(!n)return;
  const reached=n>6||n<2?Math.ceil(l.t/.04):Math.floor(Math.min(1,l.t/.28)*(n-1)+1e-6)+1;
  while(l.hit<n&&l.hit<reached){
    const [c,r]=l.cells[l.hit],s=G.cellState(c,r),p=G.cellXY(c,r);s.pulse=Math.max(s.pulse,1);s.hl=1;s.hlCol=l.col;
    if(!G.lite){G.spark(p.x,p.y,l.big?10:5,l.col,l.big?320:200,.45,2.5);G.ring(p.x,p.y,l.col,G.L.cs*.2,G.L.cs*(l.big?.95:.7),.35,l.big?5:3)}
    l.hit++;
  }
}

G.draw = function(){
  const ctx=G.cx, W=G.W, H=G.H, L=G.L, h=G.heat;
  ctx.setTransform(G.dpr,0,0,G.dpr,0,0);
  if(G.phone)drawPhoneRoom(ctx,h);else drawRoom(ctx,h);
  ctx.save();
  const sh=G.shake*12; ctx.translate((Math.random()-.5)*sh,(Math.random()-.5)*sh);
  ctx.translate(L.cx,L.cy);ctx.scale(G.zoom,G.zoom);ctx.translate(-L.cx,-L.cy);
  if(HE.run||G.showMachine){
    drawCabinet(ctx,h);
    drawGrid(ctx);
    drawGlass(ctx);
    drawControls(ctx);
  }
  drawLines(ctx);
  drawParts(ctx,false);
  drawStamps(ctx);
  drawPops(ctx);
  ctx.restore();
  drawParts(ctx,true);
  if(!G.phone)drawVignette(ctx,W,H,h);
  if(G.dim>0){ctx.fillStyle=`rgba(0,0,0,${G.dim*.45})`;ctx.fillRect(0,0,W,H)}
  if(G.flash>0){ctx.globalCompositeOperation='screen';ctx.fillStyle=G.flashCol;ctx.globalAlpha=G.flash;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
};

function drawVignette(ctx,W,H,h){
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(0,0,0,${.62-h*.15})`);ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
// The atmosphere can animate more slowly than the symbols and feedback on phones.
let roomCache=null,roomStamp=-1;
function drawPhoneRoom(ctx,h){
  const scale=G.lite?.5:.75,w=Math.ceil(G.W*scale),height=Math.ceil(G.H*scale);
  if(!roomCache)roomCache=document.createElement('canvas');
  if(roomCache.width!==w||roomCache.height!==height){roomCache.width=w;roomCache.height=height;roomStamp=-1}
  if(roomStamp<0||G.t-roomStamp>=(G.lite?1/10:1/18)){
    const c=roomCache.getContext('2d');c.setTransform(w/G.W,0,0,height/G.H,0,0);
    drawRoom(c,h);drawVignette(c,G.W,G.H,h);roomStamp=G.t;
  }
  ctx.drawImage(roomCache,0,0,G.W,G.H);
}
function drawRoom(ctx,h){
  const W=G.W,H=G.H,L=G.L;
  const bg=ctx.createLinearGradient(0,0,0,H);const hue=G.heatHue(h);
  bg.addColorStop(0,`hsl(${lerp(285,hue,h*.5)},${lerp(30,55,h)}%,${lerp(4,8,h)}%)`);bg.addColorStop(.7,`hsl(${lerp(300,hue+20,h*.5)},${lerp(34,60,h)}%,${lerp(6,11,h)}%)`);bg.addColorStop(1,'#050307');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  // floor glow under the cabinet
  if(L.cab){const fy=L.cab.y+L.cab.h;const fg=ctx.createRadialGradient(L.cx,fy,10,L.cx,fy,L.cab.w*.9);fg.addColorStop(0,hexA(PAL.rose,.10+h*.12));fg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fg;ctx.fillRect(0,fy-L.cab.w*.4,W,L.cab.w)}
  drawRays(ctx,h);
  drawBokeh(ctx,h);
  const sp=ctx.createRadialGradient(L.cx,(L.cab?L.cab.y:0)-60,20,L.cx,L.cy,Math.max(W,H)*.6);
  sp.addColorStop(0,`rgba(255,220,235,${.07+h*.05})`);sp.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sp;ctx.fillRect(0,0,W,H);
}
function drawRays(ctx,h){
  const amt=Math.max(h*.8,G.rays);if(amt<.04||!G.L.cab)return;
  const L=G.L, n=G.phone&&G.lite?14:28, R=Math.max(G.W,G.H)*1.2, rot=G.t*(.05+amt*.3);
  ctx.save();ctx.translate(L.cx,L.cab.y+L.cab.h*.45);ctx.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=rot+i/n*TAU,w=TAU/n*.36;
    ctx.fillStyle=`hsla(${(G.heatHue(Math.max(h,G.rays>.5?.9:h))+i*(amt>.8?13:0))%360},100%,62%,${(.02+amt*.09)*(1+G.beat*amt)})`;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a-w,a+w);ctx.closePath();ctx.fill()}
  ctx.restore();
}
const BS={};function bokehSprite(col){if(BS[col])return BS[col];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,`rgba(${col},1)`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(0,0,64,64);return BS[col]=c}
const BOK=Array.from({length:36},()=>({x:Math.random(),y:Math.random(),r:4+Math.random()*28,s:.2+Math.random()*.6,p:Math.random()*TAU,c:Math.random()<.3}));
function drawBokeh(ctx,h){
  if(G.lite&&h<.5)return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const b of BOK){const x=(b.x*G.W+Math.sin(G.t*b.s*.3+b.p)*40),y=((b.y*G.H-G.t*b.s*12)%G.H+G.H)%G.H;
    const sp=bokehSprite(b.c?'39,227,255':h>.8?'255,120,240':'255,62,138');ctx.globalAlpha=.035+h*.05;ctx.drawImage(sp,x-b.r,y-b.r,b.r*2,b.r*2)}
  ctx.restore();
}

/* ---------- cabinet: a static machined body cached per layout, with live practicals drawn on top ---------- */
let cabStatic=null,cabKey='';
function cabinetBody(c,L){
  const C=L.cab,k=L.compact?10:18,comp=L.compact;
  // case
  const bodyG=c.createLinearGradient(C.x,0,C.x+C.w,0);bodyG.addColorStop(0,'#1d1f2c');bodyG.addColorStop(.12,'#2b2e40');bodyG.addColorStop(.5,'#16171f');bodyG.addColorStop(.88,'#2b2e40');bodyG.addColorStop(1,'#14151d');
  c.fillStyle='rgba(0,0,0,.55)';cham(c,C.x-4,C.y+10,C.w+8,C.h+6,k);c.fill();
  c.fillStyle=bodyG;cham(c,C.x,C.y,C.w,C.h,k);c.fill();
  // brushed steel striations
  c.save();cham(c,C.x,C.y,C.w,C.h,k);c.clip();c.globalAlpha=.05;c.strokeStyle='#cfd6ff';c.lineWidth=1;
  for(let y=C.y;y<C.y+C.h;y+=3){c.beginPath();c.moveTo(C.x,y+.5);c.lineTo(C.x+C.w,y+.5+((y*7)%3-1));c.stroke()}c.restore();
  // bevel: lit top-left, shadowed bottom-right
  c.lineWidth=2;c.strokeStyle='rgba(190,200,255,.18)';c.beginPath();c.moveTo(C.x+1,C.y+C.h-k);c.lineTo(C.x+1,C.y+k);c.lineTo(C.x+k,C.y+1);c.lineTo(C.x+C.w-k,C.y+1);c.stroke();
  c.strokeStyle='rgba(0,0,0,.6)';c.beginPath();c.moveTo(C.x+C.w-1,C.y+k);c.lineTo(C.x+C.w-1,C.y+C.h-k);c.lineTo(C.x+C.w-k,C.y+C.h-1);c.lineTo(C.x+k,C.y+C.h-1);c.stroke();
  // warm metal lip around the whole face
  c.strokeStyle='rgba(232,198,106,.55)';c.lineWidth=1.2;cham(c,C.x+5,C.y+5,C.w-10,C.h-10,k-3);c.stroke();
  // marquee glass
  const mx=C.x+(comp?10:18),my=C.y+(comp?7:12),mw=C.w-(comp?20:36),mh=L.marH;
  const mg=c.createLinearGradient(0,my,0,my+mh);mg.addColorStop(0,'#1b0a1d');mg.addColorStop(.5,'#0c050e');mg.addColorStop(1,'#140716');
  c.fillStyle=mg;cham(c,mx,my,mw,mh,comp?5:9);c.fill();c.strokeStyle='rgba(255,62,138,.35)';c.lineWidth=1;c.stroke();
  // deco fan behind the marquee title
  if(!comp){c.save();cham(c,mx,my,mw,mh,9);c.clip();c.translate(C.x+C.w/2,my+mh+6);c.strokeStyle='rgba(232,198,106,.07)';c.lineWidth=2;
    for(let i=0;i<15;i++){const a=Math.PI+i/14*Math.PI;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*mw,Math.sin(a)*mw);c.stroke()}c.restore()}
  // screen bezel and recess
  const bx=L.gx-(comp?7:14),by=L.gy-(comp?7:14),bw=L.gw+(comp?14:28),bh=L.gh+(comp?14:28);
  const bz=c.createLinearGradient(0,by,0,by+bh);bz.addColorStop(0,'#0b0b12');bz.addColorStop(1,'#1c1d29');
  c.fillStyle=bz;cham(c,bx,by,bw,bh,comp?6:12);c.fill();
  c.strokeStyle='rgba(232,198,106,.7)';c.lineWidth=1.5;cham(c,bx+2,by+2,bw-4,bh-4,comp?5:10);c.stroke();
  c.strokeStyle='rgba(0,0,0,.8)';c.lineWidth=3;cham(c,bx+5,by+5,bw-10,bh-10,comp?4:8);c.stroke();
  c.fillStyle='#040306';cham(c,L.gx-(comp?3:6),L.gy-(comp?3:6),L.gw+(comp?6:12),L.gh+(comp?6:12),comp?3:6);c.fill();
  // console under the screen (desktop): the LED meter sits in this recess
  if(!comp){const cy=L.gy+L.gh+16,ch=C.y+C.h-cy-12;
    const cg=c.createLinearGradient(0,cy,0,cy+ch);cg.addColorStop(0,'#232536');cg.addColorStop(1,'#0e0f16');
    c.fillStyle=cg;cham(c,C.x+16,cy,C.w-32,ch,8);c.fill();c.strokeStyle='rgba(190,200,255,.12)';c.lineWidth=1;c.stroke();
    c.fillStyle='#050408';cham(c,C.x+C.w/2-176,cy+8,352,ch-16,6);c.fill();c.strokeStyle='rgba(39,227,255,.25)';c.stroke();
    // screws
    for(const sx of [C.x+28,C.x+C.w-28])for(const sy of [cy+12,cy+ch-12]){c.fillStyle='#3a3d52';c.beginPath();c.arc(sx,sy,3.2,0,TAU);c.fill();c.strokeStyle='#0a0a10';c.beginPath();c.moveTo(sx-2,sy);c.lineTo(sx+2,sy);c.stroke()}}
  // side neon housings
  if(!comp)for(const sx of [C.x+8,C.x+C.w-8]){c.fillStyle='#08080c';c.fillRect(sx-3,C.y+L.marH+26,6,C.h-L.marH-60)}
}
function drawCabinet(ctx,h){
  const L=G.L,C=L.cab;if(!C)return;
  const pad=40,dpr=G.dpr,key=[C.x,C.y,C.w,C.h,L.gx,L.gy,L.gw,L.gh,dpr].join(',');
  if(!cabStatic||cabKey!==key){cabKey=key;if(!cabStatic)cabStatic=document.createElement('canvas');
    cabStatic.width=Math.ceil((C.w+pad*2)*dpr);cabStatic.height=Math.ceil((C.h+pad*2)*dpr);
    const c=cabStatic.getContext('2d');c.setTransform(dpr,0,0,dpr,(pad-C.x)*dpr,(pad-C.y)*dpr);cabinetBody(c,L)}
  // outer heat glow
  const neon=G.neon, ncol=neon?(neon.cycle?`hsl(${(G.t*300)%360},100%,62%)`:neon.col):null;
  const glowCol=ncol||(h<.3?PAL.rose:G.heatCol(h));
  if(!G.lite){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=glowCol;ctx.lineJoin='round';cham(ctx,C.x-2,C.y-2,C.w+4,C.h+4,L.compact?10:18);
    const gr=18+h*40+G.beat*h*20+(neon?30:0);for(const [w,a] of [[gr*1.1,.04],[gr*.55,.07],[gr*.22,.12]]){ctx.globalAlpha=a*(h<.3&&!neon?.55:1);ctx.lineWidth=w;ctx.stroke()}ctx.restore()}
  ctx.drawImage(cabStatic,C.x-pad,C.y-pad,cabStatic.width/dpr,cabStatic.height/dpr);
  // side neon tubes (rose, or the celebration colour)
  if(!L.compact){const y0=C.y+L.marH+30,y1=C.y+C.h-34;
    for(const sx of [C.x+8,C.x+C.w-8]){
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
      const flick=.85+.15*Math.sin(G.t*31+sx)*(Math.random()<.02?1:0);
      if(neon&&!neon.cycle){// travelling pulse in the strike colour
        const u=(neon.t*1.8)%1;ctx.strokeStyle=ncol;
        for(const [w,a] of [[12,.12],[5,.35],[2,1]]){ctx.globalAlpha=a;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(sx,y0);ctx.lineTo(sx,y1);ctx.stroke()}
        ctx.fillStyle='#fff';ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(sx,lerp(y1,y0,u),4,0,TAU);ctx.fill();
      } else {
        const col=ncol||(h>.35?G.heatCol(h):PAL.rose);ctx.strokeStyle=col;
        // stepped practicals: segments
        const seg=6,sl=(y1-y0)/seg;
        for(let i=0;i<seg;i++){const on=G.chase>.05?((i+Math.floor(G.t*(8+G.chase*20)))%3!=0):true;if(!on)continue;
          for(const [w,a] of [[12,.09],[5,.28],[2,.95]]){ctx.globalAlpha=a*flick;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(sx,y0+i*sl+4);ctx.lineTo(sx,y0+(i+1)*sl-4);ctx.stroke()}}
      }
      ctx.restore()}
    // cyan pips along the console
    const py=L.gy+L.gh+52,n=6;
    for(let i=0;i<n;i++)for(const side of [-1,1]){const px=L.cx+side*(196+i*12);if(Math.abs(px-L.cx)>C.w/2-30)continue;
      const on=G.reel?((i+Math.floor(G.t*14))%n<2):(Math.sin(G.t*2+i)>.2);
      ctx.fillStyle=on?PAL.cyan:'rgba(39,227,255,.15)';if(on&&!G.lite){ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(px,py,5,0,TAU);ctx.fill();ctx.globalAlpha=1}
      ctx.beginPath();ctx.arc(px,py,1.8,0,TAU);ctx.fill()}
  }
  drawMarquee(ctx,h,ncol);
}
function drawMarquee(ctx,h,ncol){
  const L=G.L,C=L.cab,R=HE.run,comp=L.compact;
  const mx=C.x+(comp?10:18),my=C.y+(comp?7:12),mw=C.w-(comp?20:36),mh=L.marH;
  // chase bulbs top + bottom
  const nb=Math.max(10,Math.floor(mw/(comp?16:20))),speed=3+h*12+G.chase*22;
  for(let i=0;i<nb;i++){const bx=mx+8+i*(mw-16)/(nb-1);const on=G.chase>.6?(Math.floor(G.t*10)%2==i%2):((i+Math.floor(G.t*speed))%3==0);
    for(const by of [my+(comp?3.5:5),my+mh-(comp?3.5:5)]){
      const col=on?(ncol||(h<.3?'#ffe9a8':`hsl(${(G.heatHue(h)+i*(h>.8?20:0))%360},100%,72%)`)):'rgba(120,90,110,.35)';ctx.fillStyle=col;
      if(on&&!G.lite){ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(bx,by,comp?4:6,0,TAU);ctx.fill();ctx.globalAlpha=1}
      ctx.beginPath();ctx.arc(bx,by,comp?1.6:2.4,0,TAU);ctx.fill()}}
  // title / boss / win banner
  const B=G.banner, boss=R&&R.boss;
  let title='HOUSE EDGE',col=h<.3?'#ffe6a6':'#fff',glow=h<.3?'#ff7ab0':G.heatCol(h),sub=null;
  if(boss){title=HE.BOSS[boss].n.toUpperCase();col='#ff9fb2';glow='#ff2a55'}
  if(B){title=B.text;col=B.cycle?`hsl(${(G.t*260)%360},100%,78%)`:'#fff';glow=B.col||PAL.rose}
  const fs=Math.round(mh*(comp?.62:.6));
  const pulse=B?Math.min(1,B.t/.18):1, sc=B?lerp(1.5,1,easeOut3(pulse)):1;
  ctx.save();ctx.translate(C.x+C.w/2,my+mh/2+1);ctx.scale(sc,sc);
  ctx.font=`${fs}px ${FONT_D}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const blink=B&&B.blink?(Math.floor(B.t*8)%2?1:.55):1;
  if(!G.lite){ctx.globalAlpha=.55*blink;ctx.lineWidth=fs*.32;ctx.strokeStyle=glow;ctx.lineJoin='round';ctx.strokeText(title,0,0,mw-24);ctx.globalAlpha=1}
  ctx.lineWidth=Math.max(2,fs*.07);ctx.strokeStyle='rgba(20,4,14,.9)';ctx.strokeText(title,0,0,mw-24);
  ctx.fillStyle=col;ctx.globalAlpha=blink;ctx.fillText(title,0,0,mw-24);
  ctx.restore();
}

/* ---------- reel glass ---------- */
function drawGrid(ctx){
  const L=G.L, R=HE.run, B=G.disp, step=L.cs+L.gap;
  for(let c=0;c<L.cols;c++){
    const col=G.reel&&G.reel.cols[c];
    const x0=L.gx+c*step;
    // lane: a dark glass drum
    const wg=ctx.createLinearGradient(0,L.gy,0,L.gy+L.gh);wg.addColorStop(0,'#08060c');wg.addColorStop(.5,'#1a1020');wg.addColorStop(1,'#08060c');
    ctx.fillStyle=wg;ctx.fillRect(x0-L.gap/2,L.gy-3,L.cs+L.gap,L.gh+6);
    if(c>0){ctx.fillStyle='rgba(39,227,255,.16)';ctx.fillRect(x0-L.gap/2-.5,L.gy,1,L.gh)}
    const held=R&&R.held&&R.held.includes(c);
    const lf=laneFx[c];if(lf){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=hexA(lf.col,lf.a*(1-lf.t/.6)*.5);ctx.fillRect(x0-L.gap/2,L.gy,L.cs+L.gap,L.gh);ctx.restore()}
    ctx.save();ctx.beginPath();ctx.rect(x0-L.gap/2,L.gy-3,L.cs+L.gap,L.gh+6);ctx.clip();
    if(col&&!col.done){ // spinning strip: wind-up, blur, slow-down
      const R2=G.reel, t=R2.t, left=col.stop-t;
      const wind=t<.12?Math.sin(t/.12*Math.PI)*.22:0; // reels dip back before they go
      const v=t<.12?0:Math.min(1,(t-.12)/.12)*(left<.18?lerp(.35,1,left/.18):1);
      const tension=G.reel.tension==c&&left<1.6/R2.speed;
      const spd=tension?18:30;
      const travel=t<.12?-wind:(t-.12)*spd;
      const off=((travel%1)+1)%1, base=Math.floor(travel);
      for(let i=-1;i<=L.rows;i++){const k=col.strip[((i-base)%col.strip.length+col.strip.length*4)%col.strip.length];
        const y=L.gy+i*step+off*step+L.cs/2;
        G.tile(ctx,{k,g:0,cnt:0},x0+L.cs/2,y,L.cs,{noVal:1,blur:tension?.25:(G.rm?.2:v)})}
      // streaks of light down the glass
      if(!G.lite&&v>.5){ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const sy=L.gy+(((t*(900+i*170)+i*97+c*53)%(L.gh+120))-60);
        const sg=ctx.createLinearGradient(0,sy-50,0,sy+50);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,190,230,.10)');sg.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=sg;ctx.fillRect(x0,sy-50,L.cs,100)}ctx.globalCompositeOperation='source-over'}
      if(tension){ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,62,138,${.10+.08*Math.sin(G.t*18)})`;ctx.fillRect(x0-L.gap/2,L.gy,L.cs+L.gap,L.gh);ctx.globalCompositeOperation='source-over'}
    } else if(B){
      const land=col?col.land:1, bounce=col&&!col.held?(1-easeOutBack(land))*-L.cs*.42:0;
      const sa=G.shiftAnim[c], shiftY=sa?-sa.dir*step*(1-easeOutBack(Math.min(1,sa.t/.24))):0;
      for(let r=0;r<L.rows;r++){const s=B[c]&&B[c][r];const p=G.cellXY(c,r);const cs=G.cellState(c,r);
        // cell well (faint, so the board still reads as a grid)
        ctx.fillStyle='rgba(255,255,255,.018)';rr(ctx,p.x-L.cs/2+3,p.y-L.cs/2+3,L.cs-6,L.cs-6,L.cs*.12);ctx.fill();
        if(!s||cs.gone>=1){ctx.strokeStyle='rgba(159,244,255,.06)';ctx.lineWidth=1;ctx.stroke();continue}
        const hov=G.hover&&G.hover.c==c&&G.hover.r==r&&!G.reel;
        const pp=Math.min(1,cs.pulse),sc=1+.3*pp*pp+(hov?.04:0);
        const jx=cs.shake?(Math.random()-.5)*cs.shake*8:0;
        const lx=cs.lunge?cs.lx*Math.sin(cs.lunge*Math.PI)*L.cs*.35:0, ly=cs.lunge?cs.ly*Math.sin(cs.lunge*Math.PI)*L.cs*.35:0;
        const hidden=HE.run&&HE.run.boss=='blackout'&&!cs.revealed;
        G.tile(ctx,s,p.x+jx+lx,p.y+bounce+shiftY+ly,L.cs,{scale:sc*(1-cs.gone),hl:Math.max(cs.hl,hov?.45:0),hlCol:cs.hlCol,alpha:1-cs.gone*.5,hidden,flare:cs.pulse,flip:cs.flip});
        if(cs.crack>0){ctx.save();ctx.globalAlpha=cs.crack;ctx.strokeStyle='#ffd2a0';ctx.lineWidth=2;ctx.beginPath();
          const q=L.cs*.4;ctx.moveTo(p.x-q*.2,p.y-q);ctx.lineTo(p.x+q*.1,p.y-q*.3);ctx.lineTo(p.x-q*.25,p.y+q*.1);ctx.lineTo(p.x+q*.2,p.y+q*.9);ctx.moveTo(p.x+q*.1,p.y-q*.3);ctx.lineTo(p.x+q*.7,p.y-q*.1);ctx.stroke();ctx.restore()}
      }
    }
    ctx.restore();
    // held reel: a lit lock frame so the choice reads at a glance
    if(held){ctx.save();ctx.strokeStyle=PAL.cyan;ctx.lineWidth=2;ctx.shadowColor=PAL.cyan;ctx.shadowBlur=G.lite?0:12;cham(ctx,x0-2,L.gy-2,L.cs+4,L.gh+4,8);ctx.stroke();ctx.restore()}
    if(R&&(R.phase==='idle'||R.phase==='decide'||R.phase==='scoring')&&HE.auditCol(R)===c){
      ctx.strokeStyle='#ff8fa6';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);cham(ctx,x0-1,L.gy-1,L.cs+2,L.gh+2,8);ctx.stroke();ctx.setLineDash([]);
    }
  }
}
// curved-glass shading + a slow reflection sweep over the whole screen
function drawGlass(ctx){
  const L=G.L;const x=L.gx-L.gap/2,y=L.gy-3,w=L.gw+L.gap,h=L.gh+6;
  const sh=ctx.createLinearGradient(0,y,0,y+h);sh.addColorStop(0,'rgba(4,2,6,.78)');sh.addColorStop(.13,'rgba(4,2,6,0)');sh.addColorStop(.87,'rgba(4,2,6,0)');sh.addColorStop(1,'rgba(4,2,6,.78)');
  ctx.fillStyle=sh;ctx.fillRect(x,y,w,h);
  ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(x,y+h*.06,w,h*.05);
  if(!G.lite&&!G.rm&&G.sweep<1.2){const u=G.sweep/1.2,sx=lerp(x-w*.5,x+w*1.2,u);ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalCompositeOperation='lighter';
    const g=ctx.createLinearGradient(sx-80,0,sx+80,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,235,250,.06)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.transform(1,0,-.35,1,0,0);ctx.fillRect(sx-80+y*.35,y,160,h);ctx.restore()}
}

function drawControls(ctx){
  const R=HE.run, L=G.L; G.ctrl=[]; if(!R||G.reel) return;
  const mode=R.phase=='decide'&&R.nudges>0?'nudge':R.phase=='idle'&&R.board&&!HE.UI.busy?'hold':null;
  if(!mode) return;
  for(let c=0;c<L.cols;c++){const x=L.gx+c*(L.cs+L.gap)+L.cs/2;
    if(mode=='nudge'){
      for(const [dir,y] of [[-1,L.gy-(L.compact?12:9)],[1,L.gy+L.gh+(L.compact?13:9)]]){const hov=G.hoverCtrl&&G.hoverCtrl.c==c&&G.hoverCtrl.dir==dir;
        const bob=Math.sin(G.t*5+c)*1.5*dir;
        ctx.fillStyle=hov?'#c8faff':'rgba(39,227,255,.7)';if(!G.lite){ctx.shadowColor=PAL.cyan;ctx.shadowBlur=hov?16:6}
        const s=L.compact?8:11;ctx.beginPath();if(dir<0){ctx.moveTo(x-s,y+4+bob);ctx.lineTo(x,y-6+bob);ctx.lineTo(x+s,y+4+bob);ctx.lineTo(x,y+bob)}else{ctx.moveTo(x-s,y-4+bob);ctx.lineTo(x,y+6+bob);ctx.lineTo(x+s,y-4+bob);ctx.lineTo(x,y+bob)}ctx.closePath();ctx.fill();ctx.shadowBlur=0;
        G.ctrl.push({kind:'nudge',c,dir,x,y,r:L.compact?22:20})}
    } else {
      const y=L.gy+L.gh+(L.compact?13:9), held=R.held.includes(c), hov=G.hoverCtrl&&G.hoverCtrl.c==c;
      if(!held&&R.holds<=0)continue;
      const fs=L.compact?9:11;ctx.font=`800 ${fs}px ${FONT_U}`;ctx.textAlign='center';ctx.textBaseline='middle';
      const width=Math.min(L.compact?40:60,L.cs*.8),hh=L.compact?14:20;
      ctx.fillStyle=held?PAL.cyan:hov?'rgba(39,227,255,.35)':'rgba(39,227,255,.12)';cham(ctx,x-width/2,y-hh/2,width,hh,4);ctx.fill();
      ctx.strokeStyle=held?'#c8faff':'rgba(39,227,255,.6)';ctx.lineWidth=1;ctx.stroke();
      ctx.fillStyle=held?'#03141a':'#9ff4ff';ctx.fillText(held?'HELD':'HOLD',x,y+1);
      G.ctrl.push({kind:'hold',c,x,y,r:26})}
  }
}

/* ---------- strikes: a neon tube with a white-hot core, drawn through the real cells ---------- */
function drawLines(ctx){
  const L=G.L;
  const crowd=Math.min(1,2.5/Math.max(1,G.lines.length));
  for(const l of G.lines){
    const n=l.cells.length, fade=(l.t>l.life-.5?(l.life-l.t)/.5:1)*crowd;
    const pts=l.cells.map(([c,r])=>G.cellXY(c,r));
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
    if(n>1&&n<=6){
      const prog=Math.min(1,l.t/.28), segs=(n-1)*prog;
      const trace=()=>{ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<n;i++){if(i-1>segs)break;const t=Math.min(1,segs-(i-1));ctx.lineTo(lerp(pts[i-1].x,pts[i].x,t),lerp(pts[i-1].y,pts[i].y,t))}};
      const w=L.cs*(l.big?1.25:1);
      trace();ctx.strokeStyle=l.col;
      for(const [lw,a] of (G.lite?[[.18,.8]]:[[.5,.07],[.3,.16],[.17,.85]])){ctx.globalAlpha=fade*a;ctx.lineWidth=w*lw;ctx.stroke()}
      ctx.globalAlpha=fade;ctx.strokeStyle='#fff';ctx.lineWidth=w*.055+1;ctx.stroke();
      // the travelling head and, once drawn, a shimmer that rides the tube
      const head=(u)=>{const f=u*(n-1),i=Math.min(n-2,Math.floor(f)),t=f-i;return{x:lerp(pts[i].x,pts[i+1].x,t),y:lerp(pts[i].y,pts[i+1].y,t)}};
      if(prog<1){const p=head(prog);ctx.globalAlpha=1;ctx.drawImage(poolSprite('rgba(255,255,255,.95)'),p.x-w*.4,p.y-w*.4,w*.8,w*.8)}
      else if(!G.rm){const u=((l.t-.28)*1.4)%1,p=head(u);ctx.globalAlpha=fade*.8;ctx.drawImage(poolSprite(hexA(l.col,.9)),p.x-w*.3,p.y-w*.3,w*.6,w*.6)}
    } else {
      // wide matches: a box at each true cell, popping in order; no fabricated path
      const shown=Math.min(n,Math.ceil(l.t/.04));
      ctx.strokeStyle=l.col;
      for(let i=0;i<shown;i++){const p=pts[i],age=l.t-i*.04,s=1+Math.max(0,.25-age)*1.2,S=(L.cs+4)*s;
        ctx.beginPath();cham(ctx,p.x-S/2,p.y-S/2,S,S,S*.14);
        for(const [lw,a] of (G.lite?[[4,.9]]:[[16,.1],[8,.25],[3,.95]])){ctx.globalAlpha=fade*a;ctx.lineWidth=lw;ctx.stroke()}
        ctx.globalAlpha=fade*.8;ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.strokeStyle=l.col}
    }
    ctx.restore();
  }
}
function drawParts(ctx,screen){
  ctx.save();
  for(const p of G.parts){if(screen!==(p.type=='streak'||!!p.screen))continue;
    const u=Math.max(0,p.t)/p.life;if(p.t<0)continue;
    if(p.type=='spark'){ctx.globalCompositeOperation='lighter';ctx.fillStyle=p.col;ctx.globalAlpha=1-u;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1-u*.5),0,TAU);ctx.fill()}
    else if(p.type=='shard'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-u;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.col;ctx.beginPath();ctx.moveTo(-p.size/2,-p.size*.3);ctx.lineTo(p.size/2,-p.size*.4);ctx.lineTo(p.size*.1,p.size*.4);ctx.closePath();ctx.fill();ctx.restore()}
    else if(p.type=='frame'){ctx.globalCompositeOperation='lighter';const e=1-Math.pow(1-u,3),S=p.s*lerp(.96,1.22,e);ctx.strokeStyle=p.col;cham(ctx,p.x-S/2,p.y-S/2,S,S,S*.13);
      ctx.globalAlpha=(1-u)*.35;ctx.lineWidth=9;ctx.stroke();ctx.globalAlpha=(1-u);ctx.lineWidth=2.5;ctx.stroke();ctx.globalAlpha=(1-u)*.9;ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke()}
    else if(p.type=='ring'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-u;ctx.strokeStyle=p.col;ctx.lineWidth=p.w*(1-u)+1;ctx.beginPath();ctx.arc(p.x,p.y,lerp(p.r0,p.r1,1-Math.pow(1-u,3)),0,TAU);ctx.stroke()}
    else if(p.type=='conf'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,(1-u)*3);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.col;ctx.fillRect(-p.size/2,-p.size/4,p.size,p.size/2);ctx.restore()}
    else if(p.type=='fly'){const e=1-Math.pow(1-u,2);const x=lerp(p.sx,p.tx,e),y=lerp(p.sy,p.ty,e)-Math.sin(u*Math.PI)*(p.arc??60);
      if(p.ghost){ctx.globalCompositeOperation='lighter';ctx.drawImage(poolSprite(hexA(p.ghost,.7)),x-28,y-28,56,56);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.75*(1-u*.5)}else{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
      G.emoji(ctx,p.e,x,y,(p.size||34)*(1-u*.4))}
    else if(p.type=='streak'){const e=u<1?1-Math.pow(1-u,2.2):1;const mx=(p.sx+p.tx)/2+(p.ty-p.sy)*p.bend,my=(p.sy+p.ty)/2-(p.tx-p.sx)*p.bend;
      const at=t=>({x:(1-t)*(1-t)*p.sx+2*(1-t)*t*mx+t*t*p.tx,y:(1-t)*(1-t)*p.sy+2*(1-t)*t*my+t*t*p.ty});
      ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
      const tail=Math.max(0,e-.28),a=at(tail),b=at(e);const steps=6;
      ctx.strokeStyle=p.col;ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<=steps;i++){const q=at(lerp(tail,e,i/steps));ctx.lineTo(q.x,q.y)}
      const sw=p.small?3:3.2;ctx.globalAlpha=.14;ctx.lineWidth=sw*2.2;ctx.stroke();ctx.globalAlpha=.55;ctx.lineWidth=sw*.5;ctx.stroke();
      ctx.globalAlpha=.8;ctx.drawImage(poolSprite('rgba(255,255,255,.95)'),b.x-sw*1.5,b.y-sw*1.5,sw*3,sw*3)}}
  ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function drawStamps(ctx){
  const L=G.L;
  for(const s of G.stamps){const u=s.t/s.life,inT=Math.min(1,s.t/.16),a=u<.7?1:1-(u-.7)/.3;
    const sc=lerp(s.big?2.2:1.7,1,easeOut3(inT)),fs=(s.big?Math.min(64,L.cs*.5):Math.min(34,L.cs*.28))*sc;
    const y=s.big?L.cy:L.gy+Math.min(30,L.cs*.25);
    ctx.save();ctx.globalAlpha=a;ctx.font=`${Math.round(fs)}px ${FONT_D}`;ctx.textAlign='center';ctx.textBaseline='middle';
    const sp=s.big?`${Math.round(fs*.08)}px`:'0px';if('letterSpacing' in ctx)ctx.letterSpacing=sp;
    if(!G.lite){ctx.lineWidth=fs*.4;ctx.strokeStyle=s.col;ctx.globalAlpha=a*.35;ctx.lineJoin='round';ctx.strokeText(s.text,L.cx,y)}
    ctx.globalAlpha=a;ctx.lineWidth=Math.max(3,fs*.12);ctx.strokeStyle='rgba(10,3,10,.92)';ctx.strokeText(s.text,L.cx,y);
    const g=ctx.createLinearGradient(0,y-fs/2,0,y+fs/2);g.addColorStop(0,'#fff');g.addColorStop(.55,s.col);g.addColorStop(1,s.col);ctx.fillStyle=g;ctx.fillText(s.text,L.cx,y);
    if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    ctx.restore()}
}
function drawPops(ctx){
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of G.pops){const u=p.t/p.life,a=u<.75?1:1-(u-.75)/.25,sc=u<.1?lerp(.3,1.3,u/.1):u<.22?lerp(1.3,1,(u-.1)/.12):1;
    const fs=Math.round(p.size*sc);ctx.globalAlpha=a;ctx.font=`${fs}px ${FONT_D}`;
    if(p.glow&&!G.lite){ctx.globalAlpha=a*.3;ctx.lineWidth=p.size*.42;ctx.strokeStyle=p.col;ctx.lineJoin='round';ctx.strokeText(p.text,p.x,p.y);ctx.globalAlpha=a}
    ctx.lineWidth=Math.max(3,p.size*.17);ctx.strokeStyle='rgba(12,3,10,.92)';ctx.strokeText(p.text,p.x,p.y);
    const g=ctx.createLinearGradient(0,p.y-fs/2,0,p.y+fs/2);g.addColorStop(0,'#fff');g.addColorStop(.5,p.col);g.addColorStop(1,p.col);
    ctx.fillStyle=g;ctx.fillText(p.text,p.x,p.y)}
  ctx.restore();ctx.globalAlpha=1;
}
})();
