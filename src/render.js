/* HOUSE EDGE — canvas renderer: room, cabinet, reels, tiles, heat, particles, coin tray */
(function(){
const HE = globalThis.HE;
const G = HE.G = {W:0,H:0,dpr:1,t:0,heat:0,heatT:0,shake:0,zoom:1,zoomT:1,hitstop:0,flash:0,flashCol:'#fff',
  parts:[],pops:[],lines:[],coins:[],disp:null,cells:{},reel:null,hover:null,L:{},slow:0,dim:0,beat:0,bills:[]};
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const easeOutBack=t=>{const c1=1.9,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
HE.ease={easeOutBack};
const FONT_D="'Limelight', 'Didot', Georgia, serif", FONT_U="'Outfit', 'Avenir Next', system-ui, sans-serif";
const EMOJI_F='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
G.FONT_D=FONT_D;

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
      clearSprites(TC);clearSprites(CS);roomStamp=-1;
    }
    G.layout();
  };
  addEventListener('resize',G.resize);
  if(window.ResizeObserver)new ResizeObserver(()=>G.layout()).observe(document.getElementById('machine-space'));
  G.resize();
};
G.layout = function(){
  const R=HE.run, cols=R?R.cols:5, rows=R?R.rows:3, W=G.W, H=G.H;
  const space=document.getElementById('machine-space').getBoundingClientRect();
  if(space.width>0 && space.height>0){
    const gap=4, padX=12, padTop=space.height<300?52:69, padBot=31;
    const cs=Math.max(12,Math.floor(Math.min(138,
      (space.width-2*padX-20-gap*(cols-1))/cols,
      (space.height-padTop-padBot-16-gap*(rows-1))/rows)));
    const gw=cols*cs+(cols-1)*gap, gh=rows*cs+(rows-1)*gap;
    const w=gw+2*padX,h=gh+padTop+padBot;
    const cx=space.left+space.width/2,x=Math.round(cx-w/2),y=Math.round(space.top+(space.height-h)/2);
    G.L={compact:true,side:0,top:y,cs,gap,cols,rows,gx:x+padX,gy:y+padTop,gw,gh,cab:{x,y,w,h},cx,cy:y+padTop+gh/2,trayY:H-12,plateY:y+h};
    HE.UI.onLayout(G.L);return;
  }
  const side = W>1180?250:W>900?200:0;
  const top=172, bottom=Math.max(206, H*.22);
  const availW=W-side*2-60, availH=H-top-bottom;
  const gap=Math.round(clamp(W/180,6,10));
  const padX=34, padTop=94, padBot=44;
  const cs=Math.floor(clamp(Math.min((availW-padX*2-gap*(cols-1))/cols,(availH-padTop-padBot-gap*(rows-1))/rows),54,150));
  const gw=cols*cs+(cols-1)*gap, gh=rows*cs+(rows-1)*gap;
  const cw=gw+padX*2, ch=gh+padTop+padBot;
  const cx=Math.round(W/2-cw/2), cy=Math.round(top+(availH-ch)/2+6);
  G.L={side,top,cs,gap,cols,rows,gx:cx+padX,gy:cy+padTop,gw,gh,cab:{x:cx,y:cy,w:cw,h:ch},cx:W/2,cy:cy+padTop+gh/2,trayY:H-96,
    plateY:cy+ch+16};
  if(HE.UI&&HE.UI.onLayout) HE.UI.onLayout(G.L);
};
G.cellXY = (c,r) => ({x:G.L.gx+c*(G.L.cs+G.L.gap)+G.L.cs/2, y:G.L.gy+r*(G.L.cs+G.L.gap)+G.L.cs/2});
G.cellAt = (x,y) => {const L=G.L;const c=Math.floor((x-L.gx)/(L.cs+L.gap)),r=Math.floor((y-L.gy)/(L.cs+L.gap));
  if(c<0||r<0||c>=L.cols||r>=L.rows)return null;const lx=x-L.gx-c*(L.cs+L.gap),ly=y-L.gy-r*(L.cs+L.gap);if(lx>L.cs||ly>L.cs)return null;return{c,r}};
G.cellState = (c,r) => G.cells[c+','+r]||(G.cells[c+','+r]={pulse:0,hl:0,hlCol:'#fff',flip:0,shake:0,gone:0,glow:0});

/* ---------- colour of the room: Midnight Deco -> Neon Overdrive ---------- */
G.heatCol = (h,a=1) => {
  if(h<.35){const t=h/.35;return `hsla(${lerp(42,330,t*.0)},${lerp(70,80,t)}%,${lerp(60,62,t)}%,${a})`}
  if(h<.8){const t=(h-.35)/.45;const hue=lerp(42,320,t);return `hsla(${hue},95%,62%,${a})`}
  return `hsla(${(G.t*140)%360},100%,62%,${a})`;
};
G.heatHue = h => h<.35?42:h<.8?lerp(42,320,(h-.35)/.45):(G.t*140)%360;

/* ---------- emoji cache ---------- */
const EC=new Map();
function clearSprites(cache){
  for(const canvas of cache.values()){canvas.width=1;canvas.height=1}
  cache.clear();
}
function trimSprites(cache,max){
  if(cache.size<max)return;
  const oldest=cache.keys().next().value,canvas=cache.get(oldest);
  cache.delete(oldest);canvas.width=1;canvas.height=1;
}
G.emoji = function(ctx,e,x,y,size,alpha=1){
  const b=Math.max(16,Math.round(size/8)*8), key=e+'|'+b;
  let c=EC.get(key);
  if(!c){if(G.phone)trimSprites(EC,96);c=document.createElement('canvas');const p=Math.ceil(b*1.35);c.width=c.height=p*2;const x2=c.getContext('2d');x2.scale(2,2);
    x2.font=`${b}px ${EMOJI_F}`;x2.textAlign='center';x2.textBaseline='middle';x2.fillText(e,p/2,p/2+b*.06);EC.set(key,c)}
  const s=size/b, w=c.width/2*s;
  const a0=ctx.globalAlpha;ctx.globalAlpha=alpha;ctx.drawImage(c,x-w/2,y-w/2,w,w);ctx.globalAlpha=a0;
};

/* ---------- tiles ---------- */
const RIM=[['#fff3c4','#d9b25c','#7a5a22'],['#d6ffe9','#3ccf8a','#145c3c'],['#eaf6ff','#7cc4ff','#1d4f8a'],null];
function rr2(ctx,x,y,w,h,r){ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
G.rr=rr;
// Tile bodies are drawn once into an offscreen canvas per (rarity, enhancement, size)
// and reused every frame; legendary rims cycle through 12 cached hue frames.
const TC=new Map(), TPAD=6;
function tileSprite(kind,r,e,size){
  const S=Math.round(size), fr=kind=='base'&&r==3&&e!='steel'?Math.floor(G.t*8)%12:0, key=kind+'|'+r+'|'+(e||'')+'|'+S+'|'+G.dpr+'|'+fr;
  let c=TC.get(key); if(c) return c;
  trimSprites(TC,G.phone?80:600);
  c=document.createElement('canvas'); c.width=c.height=Math.ceil((S+TPAD*2)*G.dpr);
  const x=c.getContext('2d'); x.scale(G.dpr,G.dpr); x.translate(TPAD,TPAD);
  const rad=S*.16, ins=Math.max(3,S*.055);
  if(kind=='base'){
    x.fillStyle='rgba(0,0,0,.45)'; rr(x,2,5,S,S,rad); x.fill();
    let g;
    if(r==3){g=x.createLinearGradient(0,0,S,S);const h0=fr*30;for(let i=0;i<=6;i++)g.addColorStop(i/6,`hsl(${(h0+i*60)%360},95%,68%)`)}
    else{const cc=RIM[r];g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,cc[0]);g.addColorStop(.45,cc[1]);g.addColorStop(1,cc[2])}
    if(e=='steel'){g=x.createLinearGradient(0,0,S,S);g.addColorStop(0,'#f2f6fb');g.addColorStop(.5,'#8d9bb0');g.addColorStop(1,'#e3e9f2')}
    x.fillStyle=g; rr(x,0,0,S,S,rad); x.fill();
    const fg=x.createRadialGradient(S/2,S*.3,S*.05,S/2,S/2,S*.7);
    let f0='#3a2140',f1='#140916';
    if(e=='gild'){f0='#6b5112';f1='#2a1d06'} else if(e=='cursed'){f0='#4a1020';f1='#18050a'} else if(e=='lucky'){f0='#173d28';f1='#07160d'}
    fg.addColorStop(0,f0);fg.addColorStop(1,f1);
    x.fillStyle=fg; rr(x,ins,ins,S-ins*2,S-ins*2,rad*.75); x.fill();
    x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=1.5;rr(x,ins+1,ins+1,S-ins*2-2,S-ins*2-2,rad*.7);x.stroke();
  } else if(kind=='gloss'){
    const gl=x.createLinearGradient(0,0,0,S*.5);gl.addColorStop(0,'rgba(255,255,255,.18)');gl.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=gl;rr(x,ins,ins,S-ins*2,S*.42,rad*.7);x.fill();
  }
  TC.set(key,c); return c;
}
// soft glow ring around a tile, blurred once and cached per colour + size
function glowSprite(col,size){
  const S=Math.round(size), key='glow|'+col+'|'+S+'|'+G.dpr; let c=TC.get(key); if(c) return c;
  trimSprites(TC,G.phone?80:600);const P=34; c=document.createElement('canvas'); c.width=c.height=Math.ceil((S+P*2)*G.dpr);
  const x=c.getContext('2d'); x.scale(G.dpr,G.dpr); x.shadowColor=col; x.shadowBlur=24; x.strokeStyle=col; x.lineWidth=3; rr(x,P-1,P-1,S+2,S+2,S*.16); x.stroke(); x.shadowBlur=0; x.stroke();
  c.pad=P; TC.set(key,c); return c;
}
G.tile = function(ctx,s,cx,cy,size,o={}){
  const d=HE.SYM[s.k]; if(!d) return;
  const sc=o.scale||1, S=size*sc, x=cx-S/2, y=cy-S/2, rad=S*.16;
  ctx.save();
  if(o.alpha!=null) ctx.globalAlpha=o.alpha;
  const ins=Math.max(3,S*.055), base=tileSprite('base',d.r,s.e,size), bw=(size+TPAD*2)*sc;
  ctx.drawImage(base,cx-bw/2,cy-bw/2,bw,bw);
  if(s.e=='holo'||s.e=='prism'){ctx.save();rr(ctx,x+ins,y+ins,S-ins*2,S-ins*2,rad*.75);ctx.clip();
    const hg=ctx.createLinearGradient(x,y+((G.t*60)%S),x+S,y+S);for(let i=0;i<=4;i++)hg.addColorStop(i/4,`hsla(${(G.t*80+i*90)%360},100%,70%,${s.e=='prism'?.32:.2})`);
    ctx.fillStyle=hg;ctx.fillRect(x,y,S,S);ctx.restore()}
  // glow highlight (cached sprite, no live blur)
  if(o.hl>.02){const gs=glowSprite(o.hlCol||'#ffd75e',size),gw=(size+gs.pad*2)*sc,a=ctx.globalAlpha;ctx.globalAlpha=a*Math.min(1,o.hl);ctx.drawImage(gs,cx-gw/2,cy-gw/2,gw,gw);ctx.globalAlpha=a}
  // symbol
  if(!o.hidden) G.emoji(ctx,d.e,cx,cy-S*.02,S*.56,ctx.globalAlpha);
  else{ctx.fillStyle='rgba(255,255,255,.12)';ctx.font=`${S*.4}px ${FONT_D}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',cx,cy)}
  // gloss
  ctx.drawImage(tileSprite('gloss',0,null,size),cx-bw/2,cy-bw/2,bw,bw);
  // badges
  const bs=Math.max(11,S*.17);ctx.font=`700 ${bs}px ${FONT_U}`;ctx.textBaseline='middle';
  const val=HE.symVal(s);
  if(s.g){const t='$'+HE.fmt(val)+'▲';ctx.textAlign='right';const tw=ctx.measureText(t).width+bs*.7;
    ctx.fillStyle='rgba(20,10,5,.85)';rr(ctx,x+S-tw-ins*.6,y+S-bs*1.35-ins*.4,tw,bs*1.25,bs*.6);ctx.fill();
    ctx.fillStyle='#7dffb2';ctx.fillText(t,x+S-ins*.6-bs*.35,y+S-bs*.72-ins*.4)}
  else if(!o.noVal&&val!=0&&S>60){const t=(val<0?'-$':'$')+HE.fmt(Math.abs(val));ctx.textAlign='right';const tw=ctx.measureText(t).width+bs*.7;
    ctx.fillStyle='rgba(20,10,5,.78)';rr(ctx,x+S-tw-ins*.6,y+S-bs*1.35-ins*.4,tw,bs*1.25,bs*.6);ctx.fill();
    ctx.fillStyle=val<0?'#ff6b86':'#ffe28a';ctx.fillText(t,x+S-ins*.6-bs*.35,y+S-bs*.72-ins*.4)}
  if(d.cd){const left=Math.max(0,d.cd-(s.cnt||0));ctx.fillStyle='rgba(20,10,5,.85)';ctx.beginPath();ctx.arc(x+ins+bs*.75,y+ins+bs*.75,bs*.72,0,TAU);ctx.fill();
    ctx.fillStyle='#ffd75e';ctx.textAlign='center';ctx.fillText(left,x+ins+bs*.75,y+ins+bs*.8)}
  if(s.e){const E=HE.ENH[s.e];ctx.fillStyle=E.c;ctx.beginPath();ctx.arc(x+S-ins-bs*.45,y+ins+bs*.45,bs*.32,0,TAU);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1.5;ctx.stroke()}
  if(s.wildT||d.wild){ctx.font=`700 ${bs*.8}px ${FONT_U}`;ctx.textAlign='left';ctx.fillStyle=`hsl(${(G.t*200)%360},100%,75%)`;ctx.fillText('WILD',x+ins*1.6,y+S-bs*.85)}
  ctx.restore();
};

/* ---------- reels ---------- */
// G.reel = {t, cols:[{stop,slow,done,strip,off}], tension}
G.startReels = function(board, keys, speed, tension){
  const cols=board.length; const R={t:0,cols:[],tension:tension>=0?tension:-1,speed};
  for(let c=0;c<cols;c++){const strip=[];for(let i=0;i<14;i++)strip.push(keys[Math.floor(Math.random()*keys.length)]||'coin');
    let stop=(.5+c*.17)/speed; if(c==tension) stop+=1.1/speed+(.6/speed);
    R.cols.push({stop,strip,done:false,land:0,held:false})}
  G.reel=R;
};
G.slam = () => {const R=G.reel;if(!R)return;R.cols.forEach((c,i)=>{if(!c.done)c.stop=Math.min(c.stop,R.t+.05+i*.04)})};
G.reelHold = c => {if(G.reel&&G.reel.cols[c]){G.reel.cols[c].held=true;G.reel.cols[c].done=true;G.reel.cols[c].land=1}};

/* ---------- popups + particles ---------- */
G.pop = (x,y,text,col='#ffd75e',size=26,life=1,o={}) => {
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];if(Math.abs(p.x-x)<60&&Math.abs(p.y-y)<size*.9){if(p.col==col||p.t>.25)G.pops.splice(i,1);else{y=p.y-size*1.05;break}}}
  G.pops.push(Object.assign({x,y,text,col,size,t:0,life,vy:-38},o));while(G.pops.length>16)G.pops.shift()};
const PCAP=()=>G.phone?(G.lite?64:120):(G.lite?260:520);
const burstCount=n=>Math.min(G.phone?Math.ceil(n*(G.lite?.35:.65)):n,Math.max(0,PCAP()-G.parts.length));
G.spark = (x,y,n,col,spd=220,life=.7,size=3) => {n=burstCount(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,v=spd*(.3+Math.random()*.7);G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.3,t:0,life:life*(.6+Math.random()*.6),size:size*(.6+Math.random()*.8),col,type:'spark',g:420})}};
G.shards = (x,y,n,cols,size) => {n=burstCount(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,v=120+Math.random()*260;G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160,t:0,life:.9+Math.random()*.5,size:size*(.12+Math.random()*.18),col:cols[i%cols.length],type:'shard',rot:Math.random()*TAU,vr:(Math.random()-.5)*14,g:900})}};
G.ring = (x,y,col,r0,r1,life,w=4) => G.parts.push({x,y,t:0,life,col,type:'ring',r0,r1,w});
G.confetti = (n) => {n=burstCount(n);if(G.lite)n=Math.floor(n/2);for(let i=0;i<n;i++)G.parts.push({x:Math.random()*G.W,y:-20-Math.random()*200,vx:(Math.random()-.5)*80,vy:120+Math.random()*200,t:0,life:3+Math.random()*2,size:6+Math.random()*6,col:`hsl(${Math.random()*360},95%,62%)`,type:'conf',rot:Math.random()*TAU,vr:(Math.random()-.5)*10,g:60})};
G.flyEmoji = (e,x,y,tx,ty,life=.6) => G.parts.push({x,y,sx:x,sy:y,tx,ty,t:0,life,e,type:'fly'});
G.beam = (cells,col,label) => {G.lines.forEach((l,i)=>{if(G.lines.length-i>4)l.life=Math.min(l.life,l.t+.35)});G.lines.push({cells,col,label,t:0,life:1.6})};
G.bump = (amt=.5) => {G.shake=Math.max(G.shake,amt)};
G.punch = (z=.04) => {G.zoom=1+z};
G.flashScreen = (col,a=.5) => {G.flash=a;G.flashCol=col};

/* ---------- coin tray physics ---------- */
G.drainCoins = function(frac){const C=G.coins,n=Math.floor(C.length*frac);for(let i=0;i<n;i++){const c=C[Math.floor(Math.random()*C.length)];if(c.gone)continue;c.gone=G.t;c.vx=(G.W/2-c.x)*.8;c.vy=-900-Math.random()*700;c.sleep=0}};
G.dropCoins = function(n,x,y,kind){
  n=Math.min(n,G.phone?(G.lite?15:28):90);
  for(let i=0;i<n;i++){const r=kind=='gem'?7+Math.random()*3:9+Math.random()*4;
    G.coins.push({x:x+(Math.random()-.5)*40,y:y+(Math.random()-.5)*20,vx:(Math.random()-.5)*520,vy:-200-Math.random()*420,r,rot:Math.random()*TAU,vr:(Math.random()-.5)*10,kind:kind||'coin',a:1,born:G.t+i*.012,sleep:0})}
  const limit=G.phone?(G.lite?40:64):220;
  if(G.coins.length>limit)G.coins.splice(0,G.coins.length-limit);
};
function stepCoins(dt){
  const floor=G.H-8, wallL=8, wallR=G.W-8, C=G.coins;
  for(let i=C.length-1;i>=0;i--){const c=C[i];if(c.gone){c.vy-=400*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot+=12*dt;if(G.t-c.gone>1.6||c.y<-40)C.splice(i,1)}}
  for(const c of C){if(G.t<c.born||c.gone)continue;if(c.sleep>40)continue;c.vy+=1500*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot+=c.vr*dt;
    if(c.y>floor-c.r){c.y=floor-c.r;c.vy*=-.32;c.vx*=.8;c.vr*=.8;if(Math.abs(c.vy)<40)c.vy=0}
    if(c.x<wallL+c.r){c.x=wallL+c.r;c.vx*=-.5}if(c.x>wallR-c.r){c.x=wallR-c.r;c.vx*=-.5}}
  for(let it=0;it<(G.phone?1:2);it++)for(let i=0;i<C.length;i++){const a=C[i];if(G.t<a.born||a.gone)continue;const as=a.sleep>40;for(let j=i+1;j<C.length;j++){const b=C[j];if(G.t<b.born||b.gone||(as&&b.sleep>40))continue;
    const dx=b.x-a.x,dy=b.y-a.y,rr2=a.r+b.r;if(Math.abs(dx)>rr2||Math.abs(dy)>rr2)continue;const d2=dx*dx+dy*dy;if(d2>=rr2*rr2||d2==0)continue;
    const d=Math.sqrt(d2),o=(rr2-d)/2,nx=dx/d,ny=dy/d;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
    const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const imp=rv*.6;a.vx+=imp*nx;a.vy+=imp*ny;b.vx-=imp*nx;b.vy-=imp*ny}
    a.sleep=b.sleep=0}}
  for(const c of C){if(Math.abs(c.vx)+Math.abs(c.vy)<12)c.sleep++;else c.sleep=0;c.vx*=.995}
}
const CS=new Map();
function coinSprite(kind,r){const R=Math.round(r*2)/2,key=kind+'|'+R+'|'+G.dpr;let c=CS.get(key);if(c)return c;
  c=document.createElement('canvas');const P=Math.ceil(R+2);c.width=c.height=Math.ceil(P*2*G.dpr);const x=c.getContext('2d');x.scale(G.dpr,G.dpr);x.translate(P,P);
  if(kind=='gem'){x.fillStyle=`hsl(${(R*53)%360},90%,65%)`;x.beginPath();x.moveTo(0,-R);x.lineTo(R*.9,0);x.lineTo(0,R);x.lineTo(-R*.9,0);x.closePath();x.fill();x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.moveTo(0,-R);x.lineTo(R*.4,-R*.2);x.lineTo(-R*.2,-R*.2);x.fill()}
  else{const g=x.createRadialGradient(-R*.35,-R*.35,R*.1,0,0,R);g.addColorStop(0,'#fff6c8');g.addColorStop(.45,'#f4c542');g.addColorStop(1,'#9a6a12');
    x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,TAU);x.fill();x.strokeStyle='#7a5208';x.lineWidth=1.2;x.stroke();x.strokeStyle='rgba(255,240,180,.55)';x.beginPath();x.arc(0,0,R*.68,0,TAU);x.stroke()}
  c.P=P;CS.set(key,c);return c}
function drawCoin(ctx,c){const sp=coinSprite(c.kind,c.r),P=sp.P;
  if(c.kind=='gem'){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.rot);ctx.drawImage(sp,-P,-P,P*2,P*2);ctx.restore()}
  else ctx.drawImage(sp,c.x-P,c.y-P,P*2,P*2);
}

/* ---------- frame ---------- */
G.update = function(dt){
  G.t+=dt;
  const sdt = G.hitstop>0 ? 0 : dt; if(G.hitstop>0) G.hitstop-=dt;
  G.heat += (G.heatT-G.heat)*(1-Math.exp(-dt*(G.heatT>G.heat?6:.9)));
  G.shake=Math.max(0,G.shake-dt*2.6); G.zoom+=(G.zoomT-G.zoom)*(1-Math.exp(-dt*7)); G.flash=Math.max(0,G.flash-dt*2.2);
  G.beat = HE.Audio?HE.Audio.beat:0;
  for(const k in G.cells){const s=G.cells[k];s.pulse=Math.max(0,s.pulse-sdt*4);s.hl=Math.max(0,s.hl-sdt*1.6);s.shake=Math.max(0,s.shake-sdt*3)}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t+=sdt;if(p.t>=p.life){G.parts.splice(i,1);continue}
    if(p.type!='ring'&&p.type!='fly'){p.vy+=(p.g||0)*sdt;p.x+=p.vx*sdt;p.y+=p.vy*sdt;if(p.vr)p.rot+=p.vr*sdt}}
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t+=sdt;p.y+=p.vy*sdt;p.vy*=.94;if(p.t>=p.life)G.pops.splice(i,1)}
  for(let i=G.lines.length-1;i>=0;i--){const l=G.lines[i];l.t+=sdt;if(l.t>=l.life)G.lines.splice(i,1)}
  if(G.reel){const R=G.reel;R.t+=sdt;let all=true;R.cols.forEach((c,i)=>{if(!c.done&&R.t>=c.stop){c.done=true;c.land=0;if(HE.UI)HE.UI.onReelStop(i)}if(c.done)c.land=Math.min(1,c.land+sdt/.26);else all=false});
    if(all&&R.cols.every(c=>c.land>=1)){G.reel=null;if(HE.UI)HE.UI.onReelsDone()}}
  stepCoins(dt);
};

G.draw = function(){
  const ctx=G.cx, W=G.W, H=G.H, L=G.L, h=G.heat;
  ctx.setTransform(G.dpr,0,0,G.dpr,0,0);
  if(G.phone)drawPhoneRoom(ctx,h);else drawRoom(ctx,h);
  ctx.save();
  const sh=G.shake*14; ctx.translate((Math.random()-.5)*sh,(Math.random()-.5)*sh);
  ctx.translate(L.cx,L.cy);ctx.scale(G.zoom,G.zoom);ctx.translate(-L.cx,-L.cy);
  if(HE.run||G.showMachine){
    if(G.phone)drawPhoneCabinet(ctx,h);else drawCabinetFrame(ctx,h);
    drawGrid(ctx);drawControls(ctx);
  }
  drawLines(ctx);
  drawParts(ctx);
  drawPops(ctx);
  ctx.restore();
  if(!G.phone)drawTray(ctx,W,H);
  for(const c of G.coins) if(G.t>=c.born) drawCoin(ctx,c);
  if(!G.phone)drawVignette(ctx,W,H,h);
  if(G.dim>0){ctx.fillStyle=`rgba(0,0,0,${G.dim*.45})`;ctx.fillRect(0,0,W,H)}
  if(G.flash>0){ctx.globalCompositeOperation='screen';ctx.fillStyle=G.flashCol;ctx.globalAlpha=G.flash;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
};

function drawTray(ctx,W,H){
  const tg=ctx.createLinearGradient(0,H-110,0,H);tg.addColorStop(0,'rgba(0,0,0,0)');tg.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=tg;ctx.fillRect(0,H-110,W,110);
}
function drawVignette(ctx,W,H,h){
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(0,0,0,${.6-h*.15})`);ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}

// The atmosphere can animate more slowly than the symbols and feedback.
let roomCache=null,roomStamp=-1;
function drawPhoneRoom(ctx,h){
  const scale=G.lite?.5:.75,w=Math.ceil(G.W*scale),height=Math.ceil(G.H*scale);
  if(!roomCache)roomCache=document.createElement('canvas');
  if(roomCache.width!==w||roomCache.height!==height){
    roomCache.width=w;roomCache.height=height;roomStamp=-1;
  }
  if(roomStamp<0||G.t-roomStamp>=(G.lite?1/10:1/18)){
    const c=roomCache.getContext('2d');c.setTransform(w/G.W,0,0,height/G.H,0,0);
    drawRoom(c,h);drawTray(c,G.W,G.H);drawVignette(c,G.W,G.H,h);roomStamp=G.t;
  }
  ctx.drawImage(roomCache,0,0,G.W,G.H);
}
function drawRoom(ctx,h){
  const W=G.W,H=G.H,L=G.L;
  // room
  const bg=ctx.createLinearGradient(0,0,0,H);
  const hue=G.heatHue(h);
  bg.addColorStop(0,`hsl(${lerp(300,hue,h*.6)},${lerp(35,60,h)}%,${lerp(5,9,h)}%)`);bg.addColorStop(1,`hsl(${lerp(320,hue+40,h*.6)},${lerp(40,70,h)}%,${lerp(8,14,h)}%)`);
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  drawRays(ctx,h);
  drawBokeh(ctx,h);
  // spotlight
  const sp=ctx.createRadialGradient(L.cx,L.cab.y-40,20,L.cx,L.cy,Math.max(W,H)*.6);
  sp.addColorStop(0,`rgba(255,235,190,${.10+h*.05})`);sp.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sp;ctx.fillRect(0,0,W,H);
}
function drawRays(ctx,h){
  const L=G.L, n=G.phone&&G.lite?14:28, R=Math.max(G.W,G.H)*1.2, rot=G.t*(.03+h*.25);
  ctx.save();ctx.translate(L.cx,L.cab.y+L.cab.h*.45);ctx.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=rot+i/n*TAU,w=TAU/n*.38;
    const col=h<.3?`rgba(232,198,106,${.035+h*.05})`:`hsla(${(G.heatHue(h)+i*(h>.8?13:0))%360},100%,60%,${(.03+h*.10)*(1+G.beat*h*1.2)})`;
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a-w,a+w);ctx.closePath();ctx.fill()}
  ctx.restore();
}
const BS={};function bokehSprite(col){if(BS[col])return BS[col];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,`rgba(${col},1)`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(0,0,64,64);return BS[col]=c}
const BOK=Array.from({length:40},()=>({x:Math.random(),y:Math.random(),r:4+Math.random()*30,s:.2+Math.random()*.6,p:Math.random()*TAU}));
function drawBokeh(ctx,h){
  if(G.lite&&h<.5)return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const b of BOK){const x=(b.x*G.W+Math.sin(G.t*b.s*.3+b.p)*40),y=((b.y*G.H-G.t*b.s*14)%G.H+G.H)%G.H;
    const sp=bokehSprite(h<.3?'255,210,140':h>.8?'255,120,240':'255,90,200');ctx.globalAlpha=.05+h*.06;ctx.drawImage(sp,x-b.r,y-b.r,b.r*2,b.r*2)}
  ctx.globalAlpha=1;
  ctx.restore();
}

let cabinetCache=null,cabinetStamp=-1,cabinetLayout=null,cabinetBoss=null;
function drawPhoneCabinet(ctx,h){
  const L=G.L,C=L.cab,boss=HE.run&&HE.run.boss,pad=50,dpr=G.dpr;
  if(!cabinetCache)cabinetCache=document.createElement('canvas');
  const w=Math.ceil((C.w+pad*2)*dpr),height=Math.ceil((C.h+pad*2)*dpr);
  if(cabinetCache.width!==w||cabinetCache.height!==height){
    cabinetCache.width=w;cabinetCache.height=height;cabinetStamp=-1;
  }
  if(L!==cabinetLayout||boss!==cabinetBoss||cabinetStamp<0||G.t-cabinetStamp>=(G.lite?.14:.085)){
    const c=cabinetCache.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,height);
    c.setTransform(dpr,0,0,dpr,(pad-C.x)*dpr,(pad-C.y)*dpr);
    drawCabinetFrame(c,h);cabinetStamp=G.t;cabinetLayout=L;cabinetBoss=boss;
  }
  ctx.drawImage(cabinetCache,C.x-pad,C.y-pad,w/dpr,height/dpr);
}
function drawCabinetFrame(ctx,h){
  const L=G.L, C=L.cab, R=HE.run;
  // outer glow
  ctx.save();const gr=30+h*50+G.beat*h*30;
  // stepped deco frame
  const step=14;
  const path=(x,y,w,hh,s)=>{ctx.beginPath();ctx.moveTo(x+s,y);ctx.lineTo(x+w-s,y);ctx.lineTo(x+w-s,y+s*.5);ctx.lineTo(x+w-s*.5,y+s*.5);ctx.lineTo(x+w-s*.5,y+s);ctx.lineTo(x+w,y+s);ctx.lineTo(x+w,y+hh-s);ctx.lineTo(x+w-s*.5,y+hh-s);ctx.lineTo(x+w-s*.5,y+hh-s*.5);ctx.lineTo(x+w-s,y+hh-s*.5);ctx.lineTo(x+w-s,y+hh);ctx.lineTo(x+s,y+hh);ctx.lineTo(x+s,y+hh-s*.5);ctx.lineTo(x+s*.5,y+hh-s*.5);ctx.lineTo(x+s*.5,y+hh-s);ctx.lineTo(x,y+hh-s);ctx.lineTo(x,y+s);ctx.lineTo(x+s*.5,y+s);ctx.lineTo(x+s*.5,y+s*.5);ctx.lineTo(x+s,y+s*.5);ctx.closePath()};
  const gg=ctx.createLinearGradient(C.x,C.y,C.x+C.w,C.y+C.h);gg.addColorStop(0,'#fff0b8');gg.addColorStop(.25,'#c9a24a');gg.addColorStop(.5,'#f7e3a0');gg.addColorStop(.75,'#9a7428');gg.addColorStop(1,'#e8c66a');
  path(C.x-8,C.y-8,C.w+16,C.h+16,step+4);ctx.globalCompositeOperation='lighter';ctx.strokeStyle=h<.3?'rgba(232,198,106,1)':G.heatCol(h,1);ctx.lineJoin='round';
  for(const [w,a] of [[gr*1.1,.05],[gr*.6,.08],[gr*.28,.12]]){ctx.globalAlpha=a*(h<.3?.7:1);ctx.lineWidth=w;ctx.stroke()}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=gg;ctx.fill();ctx.restore();
  // body
  const bodyG=ctx.createLinearGradient(0,C.y,0,C.y+C.h);bodyG.addColorStop(0,'#1d0f1f');bodyG.addColorStop(1,'#0b050c');
  ctx.fillStyle=bodyG;path(C.x,C.y,C.w,C.h,step);ctx.fill();
  ctx.strokeStyle='rgba(232,198,106,.5)';ctx.lineWidth=1.5;path(C.x+6,C.y+6,C.w-12,C.h-12,step-4);ctx.stroke();
  // marquee
  const mx=C.x+20,my=C.y+(L.compact?6:14),mw=C.w-40,mh=L.compact?Math.min(32,L.gy-my-30):42;
  const mg=ctx.createLinearGradient(0,my,0,my+mh);mg.addColorStop(0,'#2a1430');mg.addColorStop(1,'#12081a');ctx.fillStyle=mg;rr(ctx,mx,my,mw,mh,8);ctx.fill();
  const nb=Math.max(10,Math.floor(mw/22));
  for(let i=0;i<nb;i++){const bx=mx+8+i*(mw-16)/(nb-1);const on=((i+Math.floor(G.t*(4+h*14)))%3==0);
    for(const by of [my+5,my+mh-5]){ctx.fillStyle=on?(h<.3?'#ffe9a8':`hsl(${(G.heatHue(h)+i*20)%360},100%,70%)`):'rgba(120,90,60,.45)';
      if(on){ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(bx,by,6,0,TAU);ctx.fill();ctx.globalAlpha=1}ctx.beginPath();ctx.arc(bx,by,2.6,0,TAU);ctx.fill()}}
  ctx.font=`${Math.round(mh*.52)}px ${FONT_D}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const title=R&&R.boss?HE.BOSS[R.boss].n.toUpperCase():document.title.toUpperCase();
  ctx.shadowColor=R&&R.boss?'#ff2a55':(h<.3?'#ffcf6a':G.heatCol(h));ctx.shadowBlur=14+h*16;ctx.fillStyle=R&&R.boss?'#ff8fa6':(h<.3?'#ffe6a6':'#fff');
  ctx.fillText(title,C.x+C.w/2,my+mh/2+1,mw-12);ctx.shadowBlur=0;
  // grid recess
  ctx.fillStyle='#07030a';rr(ctx,L.gx-10,L.gy-10,L.gw+20,L.gh+20,12);ctx.fill();
  ctx.strokeStyle='rgba(232,198,106,.35)';ctx.lineWidth=2;rr(ctx,L.gx-10,L.gy-10,L.gw+20,L.gh+20,12);ctx.stroke();
}

function drawGrid(ctx){
  const L=G.L, R=HE.run, B=G.disp;
  for(let c=0;c<L.cols;c++){
    const col=G.reel&&G.reel.cols[c];
    // reel window
    const x0=L.gx+c*(L.cs+L.gap);
    const wg=ctx.createLinearGradient(0,L.gy,0,L.gy+L.gh);wg.addColorStop(0,'#160b18');wg.addColorStop(.5,'#22112a');wg.addColorStop(1,'#160b18');
    ctx.fillStyle=wg;rr(ctx,x0-3,L.gy-3,L.cs+6,L.gh+6,10);ctx.fill();
    if(R&&R.held&&R.held.includes(c)&&!G.reel){ctx.strokeStyle='#7ff0ff';ctx.lineWidth=2.5;ctx.setLineDash([6,5]);rr(ctx,x0-5,L.gy-5,L.cs+10,L.gh+10,12);ctx.stroke();ctx.setLineDash([])}
    if(R&&(R.phase==='idle'||R.phase==='decide'||R.phase==='scoring')&&HE.auditCol(R)===c){
      ctx.strokeStyle='#ff8fa6';ctx.lineWidth=3;rr(ctx,x0-3,L.gy-3,L.cs+6,L.gh+6,10);ctx.stroke();
    }
    ctx.save();rr(ctx,x0-3,L.gy-3,L.cs+6,L.gh+6,10);ctx.clip();
    if(col&&!col.done){ // spinning strip
      const R2=G.reel, spd=(L.cs+L.gap)*(26+(col.stop-R2.t<.5?-12:0)), off=(R2.t*spd)%((L.cs+L.gap));
      const slowing=G.reel.tension==c&&col.stop-R2.t<1.6/R2.speed;
      for(let i=-1;i<=L.rows;i++){const k=col.strip[(i+Math.floor(R2.t*26)+20)%col.strip.length];const y=L.gy+i*(L.cs+L.gap)+off+L.cs/2;
        ctx.globalAlpha=slowing?.9:.55;G.tile(ctx,{k,g:0,cnt:0},x0+L.cs/2,y,L.cs,{noVal:1,scale:slowing?1:.96});ctx.globalAlpha=1}
      // motion blur streaks
      const bl=ctx.createLinearGradient(0,L.gy,0,L.gy+L.gh);bl.addColorStop(0,'rgba(10,5,12,.85)');bl.addColorStop(.18,'rgba(10,5,12,0)');bl.addColorStop(.82,'rgba(10,5,12,0)');bl.addColorStop(1,'rgba(10,5,12,.85)');ctx.fillStyle=bl;ctx.fillRect(x0-3,L.gy-3,L.cs+6,L.gh+6);
      if(slowing){ctx.strokeStyle=`rgba(255,80,160,${.5+.5*Math.sin(G.t*18)})`;ctx.lineWidth=4;rr(ctx,x0-1,L.gy-1,L.cs+2,L.gh+2,10);ctx.stroke()}
    } else if(B){
      const land=col?col.land:1, bounce=col&&!col.held?(1-easeOutBack(land))*-L.cs*.55:0;
      for(let r=0;r<L.rows;r++){const s=B[c]&&B[c][r];const p=G.cellXY(c,r);const cs=G.cellState(c,r);
        if(!s||cs.gone>=1){ctx.strokeStyle='rgba(232,198,106,.08)';ctx.lineWidth=1;rr(ctx,p.x-L.cs/2+4,p.y-L.cs/2+4,L.cs-8,L.cs-8,10);ctx.stroke();continue}
        const sc=1+cs.pulse*.16+(G.hover&&G.hover.c==c&&G.hover.r==r&&!G.reel?.04:0);
        const jx=cs.shake?(Math.random()-.5)*cs.shake*8:0;
        const hidden=HE.run&&HE.run.boss=='blackout'&&!cs.revealed;
        G.tile(ctx,s,p.x+jx,p.y+bounce,L.cs,{scale:sc*(1-cs.gone),hl:Math.max(cs.hl,G.hover&&G.hover.c==c&&G.hover.r==r?.5:0),hlCol:cs.hlCol,alpha:1-cs.gone*.5,hidden})}
    }
    ctx.restore();
  }
}

function drawControls(ctx){
  const R=HE.run, L=G.L; G.ctrl=[]; if(!R||G.reel) return;
  const mode=R.phase=='decide'&&R.nudges>0?'nudge':R.phase=='idle'&&R.board&&!HE.UI.busy?'hold':null;
  if(!mode) return;
  for(let c=0;c<L.cols;c++){const x=L.gx+c*(L.cs+L.gap)+L.cs/2;
    if(mode=='nudge'){
      for(const [dir,y] of [[-1,L.gy-(L.compact?17:22)],[1,L.gy+L.gh+(L.compact?18:26)]]){const hov=G.hoverCtrl&&G.hoverCtrl.c==c&&G.hoverCtrl.dir==dir;
        ctx.fillStyle=hov?'#7ff0ff':'rgba(127,240,255,.55)';ctx.shadowColor='#7ff0ff';ctx.shadowBlur=hov?14:4;
        ctx.beginPath();if(dir<0){ctx.moveTo(x-12,y+5);ctx.lineTo(x,y-6);ctx.lineTo(x+12,y+5)}else{ctx.moveTo(x-12,y-5);ctx.lineTo(x,y+6);ctx.lineTo(x+12,y-5)}ctx.closePath();ctx.fill();ctx.shadowBlur=0;
        G.ctrl.push({kind:'nudge',c,dir,x,y,r:L.compact?22:20})}
    } else {
      const y=L.gy+L.gh+(L.compact?18:26), held=R.held.includes(c), hov=G.hoverCtrl&&G.hoverCtrl.c==c;
      if(!held&&R.holds<=0)continue;
      ctx.font=`700 12px ${FONT_U}`;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=held?'#7ff0ff':hov?'rgba(127,240,255,.9)':'rgba(127,240,255,.45)';
      const width=Math.min(52,L.cs);rr(ctx,x-width/2,y-10,width,20,10);ctx.fill();ctx.fillStyle='#0b0510';ctx.fillText(held?'HELD':'HOLD',x,y+1);
      G.ctrl.push({kind:'hold',c,x,y,r:26})}
  }
}

function drawLines(ctx){
  const L=G.L;
  const crowd=Math.min(1,2.5/Math.max(1,G.lines.length));
  for(const l of G.lines){const prog=Math.min(1,l.t/.28),fade=(l.t>l.life-.5?(l.life-l.t)/.5:1)*crowd;
    const pts=l.cells.map(([c,r])=>G.cellXY(c,r));
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;ctx.lineCap='round';ctx.lineJoin='round';
    const segs=(pts.length-1)*prog;
    const trace=()=>{ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++){if(i-1>segs)break;const t=Math.min(1,segs-(i-1));ctx.lineTo(lerp(pts[i-1].x,pts[i].x,t),lerp(pts[i-1].y,pts[i].y,t))}};
    ctx.strokeStyle=l.col;
    if(pts.length>1&&!(l.cells.length>6)){trace();for(const [w,a] of [[.42,.12],[.26,.25],[.16,.9]]){ctx.globalAlpha=fade*a;ctx.lineWidth=L.cs*w;ctx.stroke()}
      if(crowd>=1){ctx.globalAlpha=fade;ctx.strokeStyle='#fff';ctx.lineWidth=L.cs*.05;ctx.stroke()}}
    else{ctx.beginPath();for(const p of pts)rr2(ctx,p.x-L.cs/2-2,p.y-L.cs/2-2,L.cs+4,L.cs+4,14);for(const [w,a] of [[16,.12],[9,.25],[4,.9]]){ctx.globalAlpha=fade*a;ctx.lineWidth=w;ctx.stroke()}}
    ctx.restore();
  }
}
function drawParts(ctx){
  ctx.save();
  for(const p of G.parts){const u=p.t/p.life;
    if(p.type=='spark'){ctx.globalCompositeOperation='lighter';ctx.fillStyle=p.col;ctx.globalAlpha=1-u;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1-u*.5),0,TAU);ctx.fill()}
    else if(p.type=='shard'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-u;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.col;ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.6);ctx.restore()}
    else if(p.type=='ring'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-u;ctx.strokeStyle=p.col;ctx.lineWidth=p.w*(1-u)+1;ctx.beginPath();ctx.arc(p.x,p.y,lerp(p.r0,p.r1,1-Math.pow(1-u,3)),0,TAU);ctx.stroke()}
    else if(p.type=='conf'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,(1-u)*3);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.col;ctx.fillRect(-p.size/2,-p.size/4,p.size,p.size/2);ctx.restore()}
    else if(p.type=='fly'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;const e=1-Math.pow(1-u,2);const x=lerp(p.sx,p.tx,e),y=lerp(p.sy,p.ty,e)-Math.sin(u*Math.PI)*60;G.emoji(ctx,p.e,x,y,34*(1-u*.4))}}
  ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function drawPops(ctx){
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of G.pops){const u=p.t/p.life,a=u<.75?1:1-(u-.75)/.25,sc=u<.12?lerp(.4,1.25,u/.12):u<.25?lerp(1.25,1,(u-.12)/.13):1;
    ctx.globalAlpha=a;ctx.font=`${p.bold?'':''}${Math.round(p.size*sc)}px ${FONT_D}`;
    if(p.glow&&!G.lite){ctx.globalAlpha=a*.28;ctx.lineWidth=p.size*.42;ctx.strokeStyle=p.col;ctx.lineJoin='round';ctx.strokeText(p.text,p.x,p.y);ctx.globalAlpha=a}
    ctx.lineWidth=Math.max(3,p.size*.16);ctx.strokeStyle='rgba(15,5,12,.9)';ctx.strokeText(p.text,p.x,p.y);
    ctx.fillStyle=p.col;ctx.fillText(p.text,p.x,p.y)}
  ctx.restore();ctx.globalAlpha=1;
}
})();
