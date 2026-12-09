/* HOUSE EDGE — UI: flow, HUD, scoring playback (the juice), modals, input, saving */
(function(){
const HE=globalThis.HE, G=HE.G, A=HE.Audio, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const UI=HE.UI={busy:false,speed:1,musicFloor:0,targeting:null};
const META_KEY='house-edge-balanced-042-meta', RUN_KEY='house-edge-balanced-042-run';
const fmt=HE.fmt, $m=n=>'$'+fmt(n), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
let R=null;

/* ---------- meta + saving ---------- */
const defMeta=()=>({tokens:0,unl:{sym:[],rel:[]},mach:['classic'],maxStake:0,ach:{},seen:{},runs:0,wins:0,best:0,favor:0,set:{speed:1,sfx:.8,mus:.5,autopay:false}});
HE.meta=(()=>{try{const m=JSON.parse(localStorage.getItem(META_KEY)||'null');if(m){const d=defMeta();return Object.assign(d,m,{set:Object.assign(d.set,m.set||{}),unl:Object.assign(d.unl,m.unl||{})})}}catch(e){}return defMeta()})();
const M=HE.meta;
HE.saveMeta=()=>{try{localStorage.setItem(META_KEY,JSON.stringify(M))}catch(e){}};
const saveRun=()=>{if(!R||R.vs||R.phase=='scoring'||R.phase=='over'||R.phase=='won')return;try{localStorage.setItem(RUN_KEY,HE.serialize(R))}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!UI.busy)saveRun()});
const clearRun=()=>{try{localStorage.removeItem(RUN_KEY)}catch(e){}};
HE.loadRun=()=>{try{const s=localStorage.getItem(RUN_KEY);return s?HE.deserialize(s):null}catch(e){return null}};
const seen=(kind,k)=>{if(!M.seen[kind+':'+k]){M.seen[kind+':'+k]=1}};
UI.speed=M.set.speed||1;

/* ---------- small helpers ---------- */
const rc=r=>HE.RARITY[r].c;
const toast=(html,col)=>{const t=document.createElement('div');t.className='toast deco';t.innerHTML=html;if(col)t.style.color=col;$('#toasts').appendChild(t);setTimeout(()=>t.remove(),3200)};
UI.toast=toast;
const symDesc=s=>{const d=HE.SYM[s.k||s];return d.d};
const fitTip=(kind,k,inst)=>HE.Readout&&R?HE.Readout.tip(kind,k,inst,kind=='rel'&&inst?R.relics.indexOf(inst):null):'';
function tipFor(kind,k,inst){return tipBase(kind,k,inst)+(['sym','rel','pact','fort','act','chip'].includes(kind)&&k!='empty'?fitTip(kind,k,inst):'')}
function tipBase(kind,k,inst){
  if(kind=='sym'){const d=HE.SYM[k];let x=`<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:${rc(d.r)}">${HE.RARITY[d.r].n}</div><div class=tt>${d.tags.join(' · ')}${d.wild?' · WILD':''} · ${d.v>=0?'+':''}${d.v} coins</div><div class=tipd>${d.d}</div>`;
    if(inst){if(inst.g)x+=`<div class=tipd style="color:#7dffb2;margin-top:6px">Grown +${fmt(inst.g)} coins</div>`;if(inst.e)x+=`<div class=tipd style="color:${HE.ENH[inst.e].c};margin-top:6px">${HE.ENH[inst.e].n}: ${HE.ENH[inst.e].d}</div>`;if(d.cd)x+=`<div class=tipd style="margin-top:6px">Countdown: ${Math.max(0,d.cd-(inst.cnt||0))} to go</div>`}
    return x}
  if(kind=='rel'){const d=HE.REL[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:${rc(d.r)}">${HE.RARITY[d.r].n} relic</div><div class=tipd style="margin-top:6px">${d.d}</div>${inst&&d.show&&d.show(inst,R)?`<div class=tipd style="color:var(--cyan);margin-top:6px">Now: ${d.show(inst,R)}</div>`:''}`}
  if(kind=='act'){const d=HE.ACT[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:var(--cyan)">Active · charge ${d.ch} spins</div><div class=tipd style="margin-top:6px">${d.d}</div><div class=tt style="margin-top:6px">${d.when=='decide'?'Use after the reels land, before paying out.':'Use between spins.'}</div>`}
  if(kind=='fort'){const d=HE.FORT[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:var(--gold)">Fortune · one use</div><div class=tipd style="margin-top:6px">${d.d}</div>`}
  if(kind=='pat'){const p=HE.PAT.find(p=>p.k==k);const lv=R?R.patLv[k]||0:0;return `<div class=tn>${p.n}</div><div class=tt>Level ${lv+1}</div><div class=tipd>${patHelp[k]}</div>`}
  if(kind=='pact'&&k=='empty')return `<div class=tn>Pact slot</div><div class=tipd style="margin-top:6px">Empty. Strike a deal at the Crossroads door. Pacts are powerful, permanent, and always cost you something.</div>`;
  if(kind=='pact'){const d=HE.PACT[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:#ff6b86">Pact · can't be sold</div><div class=tipd style="margin-top:6px">${d.d}</div><div class=tipd style="margin-top:6px;color:#ff8fa6"><b>The price:</b> ${d.cost}</div>`}
  if(kind=='chip'){const d=HE.CHIP[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:var(--gold)">Chip · one wager</div><div class=tipd style="margin-top:6px">${d.d}</div><div class=tt style="margin-top:6px">Click it between spins to put it on the table for your next spin.</div>`}
  if(kind=='mev'){const d=HE.MEV[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tr style="color:${d.good?'#7dffb2':'#ff6b86'}">Machine Event · ${d.good?'lucky':'unlucky'}</div><div class=tipd style="margin-top:6px">${d.d}</div>`}
  if(kind=='boss'){const d=HE.BOSS[k];return `<div class=tn>${d.e} ${d.n}</div><div class=tipd style="margin-top:6px">${HE.bossRule(R,k)}</div>`}
  return '';
}
const patHelp={line3:'3 in a row horizontally, sharing a tag.',line4:'4 in a row horizontally, sharing a tag.',line5:'5 in a row: the whole reel set. Big money.',col:'A full column sharing a tag.',diag:'A diagonal across every row sharing a tag.',vee:'A V shape across 5 reels sharing a tag.',corner:'All four corners share a tag.',check:'Every other square (checkerboard) shares a tag.',full:'The entire board shares a tag. Multiplies Mult!'};
UI.tipFor=tipFor;
const tip=$('#tip');
function inspectElement(el,x,y){
  const [k,v,i]=el.dataset.tip.split(':');
  const inst=k=='rel'?R?.relics[+i]:k=='sym'&&i!=null?R?.bag.find(s=>s.u==+i):null;
  showTip(tipFor(k,v,inst),x,y);
}
function showTip(html,x,y){tip.innerHTML=html;tip.hidden=false;const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=clamp(x+16,6,innerWidth-w-6)+'px';tip.style.top=clamp(y+16,6,innerHeight-h-6)+'px'}
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  const el=e.target.closest('[data-tip]');
  if(el){inspectElement(el,e.clientX,e.clientY);return}
  if(e.target===G.cv&&R&&$('#modal').hidden){
    G.hover=G.cellAt(e.clientX,e.clientY);G.hoverCtrl=hitCtrl(e.clientX,e.clientY);
    G.cv.style.cursor=UI.targeting||G.hoverCtrl?'pointer':'default';
    const s=G.hover&&G.disp&&G.disp[G.hover.c]&&G.disp[G.hover.c][G.hover.r];
    if(s&&!G.reel&&!(R.boss=='blackout'&&R.phase=='decide')){showTip(tipFor('sym',s.k,s),e.clientX,e.clientY);return}
  }
  tip.hidden=true;
});
// A stationary press reveals item details without buying or consuming the item.
let touchPress=null, inspectedTarget=null;
function cancelPress(){if(touchPress)clearTimeout(touchPress.timer);touchPress=null}
document.addEventListener('pointerdown',e=>{
  tip.hidden=true;inspectedTarget=null;cancelPress();
  if(e.pointerType==='mouse')return;
  const el=e.target.closest('[data-tip]');
  if(!el)return;
  touchPress={x:e.clientX,y:e.clientY,id:e.pointerId,timer:setTimeout(()=>{
    inspectElement(el,e.clientX,e.clientY);inspectedTarget=el;
  },430)};
});
document.addEventListener('pointermove',e=>{
  if(touchPress&&e.pointerId===touchPress.id&&Math.hypot(e.clientX-touchPress.x,e.clientY-touchPress.y)>9)cancelPress();
});
document.addEventListener('pointercancel',cancelPress);
document.addEventListener('pointerup',cancelPress);
document.addEventListener('contextmenu',e=>{if(touchPress||inspectedTarget)e.preventDefault()});
document.addEventListener('click',e=>{
  if(inspectedTarget&&inspectedTarget.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();inspectedTarget=null;return}
  const el=e.target.closest('.prow[data-tip],.bsym[data-tip]:not([data-u]),#casino [data-tip],#rival [data-tip],#relicbar .pact[data-tip],#chipon [data-tip],#mev[data-tip]');
  if(el&&G.L.compact)inspectElement(el,e.clientX,e.clientY);
},true);
document.addEventListener('scroll',()=>{cancelPress();tip.hidden=true},true);
function hitCtrl(x,y){
  if(G.reel||UI.busy||!G.ctrl)return null;
  return G.ctrl.find(c=>Math.abs(x-c.x)<=Math.min(c.r,(G.L.cs+G.L.gap)/2) && Math.abs(y-c.y)<=c.r) || null;
}

/* ---------- display board ---------- */
function syncDisp(){G.disp=R&&R.board?R.board.map(col=>col.map(s=>s?{u:s.u,k:s.k,g:s.g,cnt:s.cnt,e:s.e,temp:s.temp,wildT:s.wildT}:null)):null}
UI.syncDisp=syncDisp;
function resetCells(){for(const k in G.cells)delete G.cells[k]}

/* ---------- HUD ---------- */
UI.onLayout=L=>{
  const sb=$('#scorebar'),bt=$('#spinbtn');
  if(L.compact){sb.style.top='';bt.style.top='';$('#relicbar').style.top=''}
  else{sb.style.top=L.plateY+'px';bt.style.top=(L.cab.y+L.cab.h+12)+'px';$('#relicbar').style.top=Math.max(80,L.cab.y-64)+'px'}
  const eventBadge=$('#mev');
  eventBadge.style.left=L.cx+'px';
  eventBadge.style.top=(L.compact?L.cab.y+4:L.gy-16)+'px';
  eventBadge.style.maxWidth=Math.max(32,L.cab.w-8)+'px';
  $('#bigpay').style.top=L.cy+'px';$('#bigpay').style.left=L.cx+'px';
  $$('.side').forEach(s=>{s.style.top=L.compact?'':Math.max(150,L.cab.y)+'px'});
};
// tiny drawings of each pattern's shape for the paytable (5x3 reference board)
const PATSHAPE={line3:[[0,1],[1,1],[2,1]],line4:[[0,1],[1,1],[2,1],[3,1]],line5:[[0,1],[1,1],[2,1],[3,1],[4,1]],col:[[2,0],[2,1],[2,2]],
  diag:[[0,0],[1,1],[2,2]],vee:[[0,0],[1,1],[2,2],[3,1],[4,0]],corner:[[0,0],[4,0],[0,2],[4,2]],check:[...Array(15).keys()].map(i=>[i%5,Math.floor(i/5)]).filter(([c,r])=>(c+r)%2==0),
  full:[...Array(15).keys()].map(i=>[i%5,Math.floor(i/5)])};
function patGlyph(k){const on=new Set((PATSHAPE[k]||[]).map(([c,r])=>c+','+r));let h='';
  for(let r=0;r<3;r++)for(let c=0;c<5;c++)h+=`<rect x="${c*6}" y="${r*6}" width="5" height="5" rx="1" class="${on.has(c+','+r)?'on':''}"/>`;
  return `<svg class=pg viewBox="0 0 29 17" aria-hidden="true">${h}</svg>`}
function patRow(p){const v=HE.patVal(R,p.k),lv=R.patLv[p.k]||0;
  return `<div class=prow id="pt-${p.k}" data-tip="pat:${p.k}">${patGlyph(p.k)}<span class=pn>${p.n}${lv?`<span class=lv>Lv${lv+1}</span>`:''}</span><span class="pv ${p.x?'x':''}">${p.x?'×'+v:'+'+v}</span></div>`}
let moneyShown=0;
function renderHUD(){
  if(!R) return;
  renderRig();
  $('#table-toggle').textContent=R.vs?'Rival / table':'Paytable';
  const rent=HE.rent(R);
  $('#casinolbl').textContent=R.endless?`Endless · Casino ${ROMAN[Math.floor(R.shift/3)]||Math.floor(R.shift/3)+1}`:`Casino ${ROMAN[Math.floor(R.shift/3)]} of III`;
  const between=['bossreward','doors','shop','event','eventdone','vault','chapel','crossroads'].includes(R.phase);
  const boss=between?(HE.isBossShift(R.shift)?R.bosses[Math.floor(R.shift/3)]:null):R.boss;
  $('#casino').innerHTML=(between?'<span style="opacity:.7">Next: </span>':'')+(boss?`<span style="color:#ff8fa6" data-tip="boss:${boss}">${HE.BOSS[boss].e} ${HE.BOSS[boss].n}</span>`:`Shift ${R.shift%3+1} of 3`);
  $('#pips').innerHTML=between?'':Array.from({length:R.spinsPer},(_,i)=>`<i class="${i<R.spin?'on':''}"></i>`).join('');
  $('#rent').textContent=$m(rent);
  const earnNow=PB&&PB.earn0!=null?PB.earn0:R.earn, left=R.spinsPer-R.spin+(PB?1:0), need=rent-earnNow-R.credit;
  const rn=$('#rentnote');
  if(between){rn.textContent=`Earn it in ${boss=='slowclock'?5:HE.T.spins} spins${R.credit?' · '+$m(R.credit)+' covered':''}`;rn.className=''}
  else if(need<=0){rn.textContent=`Tonight ${$m(earnNow+R.credit)} · Covered ✓`;rn.className='ok'}else{rn.textContent=`Tonight ${$m(earnNow+R.credit)} · need ${$m(need)} · ${left} spin${left==1?'':'s'}`;rn.className=left<=2?'bad':''}
  {const have=earnNow+R.credit,f=between?0:clamp(have/Math.max(1,rent),0,1),bar=$('#rentbar');if(bar){bar.style.setProperty('--f',f.toFixed(3));bar.classList.toggle('done',!between&&have>=rent);bar.hidden=between}}
const rule=$('#rule-status'), ruleTxt=$('#rule-copy'), moveCap=$('#audit-move');
    const playing=R.phase==='idle'||R.phase==='decide'||R.phase==='scoring';
    const cap=playing?HE.auditCol(R):-1, seal=playing?HE.stakeRule(R):-1;
    const ruleText=[cap>=0?'Reel '+(cap+1)+' · '+HE.auditLimit(R)+' Coin cap':'',seal>=0?'Reel '+(seal+1)+' · House Seal':''].filter(Boolean).join(' / ');
    if(ruleTxt.textContent!==ruleText)ruleTxt.textContent=ruleText;
    rule.hidden=!ruleText;
    $('#pips').hidden=!!ruleText;
    moveCap.hidden=cap<0||R.phase!=='decide'||UI.busy;
    moveCap.disabled=!HE.canMoveAudit(R);
    const btnText=R.auditMoved?'Cap moved':'Move cap · 1 Nudge';
    if(moveCap.textContent!==btnText)moveCap.textContent=btnText;
    moveCap.setAttribute('aria-label',btnText+(cap>=0?' (to reel '+((cap+1)%R.cols+1)+')':''));
  // relic bar
  const slots=HE.slots(R);let h='';
  for(let i=0;i<slots;i++){const rel=R.relics[i];
    if(rel){const d=HE.REL[rel.k],sh=d.show?d.show(rel,R):'';h+=`<div class="relic ${i===R.disabled?'off':''}" style="--rc:${rc(d.r)}" data-i="${i}" data-tip="rel:${rel.k}:${i}">${d.e}${sh?`<span class=rs>${sh}</span>`:''}</div>`}
    else h+=`<div class=rslot></div>`}
  h+='<div class=rdiv></div>';
  for(let i=0;i<HE.pslots(R);i++){const k=R.pacts[i];h+=k?`<div class="relic pact" data-tip="pact:${k}">${HE.PACT[k].e}</div>`:`<div class="rslot pact" data-tip="pact:empty"></div>`}
  $('#relicbar').innerHTML=h;
  // paytable
  $('#paytable').innerHTML=HE.PAT.map(patRow).join('');
  // active
  const a=R.active;if(a){const d=HE.ACT[a.k],p=Math.round(a.ch/d.ch*100);
    $('#actbox').innerHTML=`<div class="actbox ${a.ch>=d.ch?'ready':''} ${UI.targeting?'targeting':''}" id=act data-tip="act:${a.k}"><div class=ring style="--p:${p}"><span>${d.e}</span></div><div style="text-align:left"><div class=an>${d.n}</div><div class=ad>${a.ch>=d.ch?(UI.targeting?'Pick a target…':'Ready · use item'):`Charging ${a.ch}/${d.ch}`}</div></div></div>`}
  else $('#actbox').innerHTML='<div class=ad style="text-align:center;color:var(--dim)">None</div>';
  let fh='';for(let i=0;i<HE.fslots(R);i++){const k=R.forts[i];fh+=k?`<div class=fort data-f="${i}" data-tip="fort:${k}">${HE.FORT[k].e}</div>`:`<div class="fort empty"></div>`}
  $('#forts').innerHTML=fh;
  let ch='';for(let i=0;i<HE.cslots(R);i++){const k=R.chips[i];ch+=k?`<div class=chip data-c="${i}" data-tip="chip:${k}">${HE.CHIP[k].e}</div>`:`<div class="chip empty"></div>`}
  $('#chips').innerHTML=ch;
  $('#chipon').innerHTML=R.chipOn?`ON THE TABLE<br><span data-tip="chip:${R.chipOn}">${HE.CHIP[R.chipOn].e} ${HE.CHIP[R.chipOn].n}</span>`:'';
  $('#nudges').textContent=R.nudges;$('#holds').textContent=R.holds;$('#bagn').textContent=R.bag.length;
  $('#speedbtn').textContent='Speed '+UI.speed+'×';
  if(!R.mev)$('#mev').hidden=true;
  // spin button
  const b=$('#spinbtn');b.classList.remove('pulse');
  if(G.reel){b.textContent='Stop reels';b.disabled=false}
  else if(R.phase=='idle'&&!UI.busy){b.textContent='Spin';b.disabled=false}
  else if(R.phase=='decide'&&!UI.busy){b.textContent='Pay out';b.disabled=false;b.classList.add('pulse')}
  else if(UI.busy && PB){b.textContent='Skip ▸▸';b.disabled=false}
  else{b.textContent='· · ·';b.disabled=true}
  if(HE.VS&&HE.VS.active)HE.VS.renderPanel();
}
UI.renderHUD=renderHUD;
const plateT={c:0,m:0},plateTxt={c:'',m:''};
function setPlates(C,Mu,pop){const ct=fmt(C),mt=Mu>=100?fmt(Mu):(Math.round(Mu*100)/100).toString();
  if(ct!==plateTxt.c){plateTxt.c=ct;$('#cval').textContent=ct}if(mt!==plateTxt.m){plateTxt.m=mt;$('#mval').textContent=mt}
  // restarting the CSS pop forces a layout pass, so do it at most ~8 times a second per plate
  if(pop&&G.t-plateT[pop]>.12){plateT[pop]=G.t;const el=pop=='c'?$('#pc'):$('#pm');el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}}
function bumpMoney(){const m=$('#money');m.classList.remove('bump');void m.offsetWidth;m.classList.add('bump')}

/* ---------- spinning ---------- */
let heartT=null;
UI.spin=function(){
  if(!R||R.phase!='idle'||UI.busy||!$('#modal').hidden) return;
  A.init(); const held=R.held.slice();
  if(!HE.deal(R)) return;
  UI.busy=true; resetCells(); syncDisp(); $('#bigpay').hidden=true;
  A.resetScore(); A.play('spin'); setPlates(0,1);
  // near miss: all but the last reel already share a tag in some row
  let tension=-1; const C=R.cols;
  if(HE.lastReelTease(R))tension=C-1;
  if(tension<0&&HE.findPatterns(R).some(p=>p.k=='line5'||p.k=='full'||p.k=='check'))tension=C-1;
  if(held.length==C) tension=-1;
  showMev();
  G.startReels(R.board,R.bag.map(s=>s.k),UI.speed,tension);
  held.forEach(c=>G.reelHold(c));
  renderHUD();
};
function showMev(announce=true){const el=$('#mev');const m=R&&R.mev;if(!m){el.hidden=true;return}const d=HE.MEV[m.k];
  el.innerHTML=`${d.e} ${d.n.toUpperCase()}${m.p>1?' ×2!':''}${m.k=='audit'&&m.n?' −'+$m(m.n):''}`;el.dataset.tip='mev:'+m.k;el.style.setProperty('--mc',d.good?'#7dffb2':'#ff6b86');
  el.hidden=false;el.classList.remove('show');if(!announce)return;
  void el.offsetWidth;el.classList.add('show');
  A.play(d.good?'open':'error');G.flashScreen(d.good?'#7dffb2':'#ff2a40',.18);G.bump(.2);if(m.k=='audit')bumpMoney()}
UI.onReelStop=i=>{A.play('stop',i);const L=G.L,p=G.cellXY(i,R.rows-1);G.spark(p.x,p.y+L.cs/2,7,'#ffe6a6',150,.4,2);
  if(!G.lite)G.ring(p.x,L.gy+L.gh,'rgba(255,230,166,.8)',4,L.cs*.45,.25,3);G.lane(i,'#ffe6a6',.35);
  if(G.reel&&G.reel.tension==i+1){G.dim=1;A.play('heart');clearInterval(heartT);heartT=setInterval(()=>A.play('heart'),620);G.zoomT=1.05}};
UI.onReelsDone=()=>{
  clearInterval(heartT);G.dim=0;G.zoomT=1;UI.busy=false;
  if(R.phase!='decide')return;
  const pats=HE.findPatterns(R);if(pats.some(p=>p.k=='line5')){G.flashScreen('#fff3c4',.3);G.bump(.35)}
  renderHUD();
  const act=R.active&&R.active.ch>=HE.ACT[R.active.k].ch&&HE.ACT[R.active.k].when=='decide';
  if(M.set.autopay||(!R.nudges&&!act&&!HE.rigTargetOptions(R).length)) setTimeout(()=>{if(R&&R.phase=='decide'&&!UI.busy)UI.payout()},260/UI.speed);
};

/* ---------- scoring playback: engine events -> the square-by-square count ----------
   Each event replays the engine's real order and sources: the square reacts, its amount appears,
   a streak carries the amount into COINS or MULT, and that meter ticks on arrival. Visual only. */
let PB=null;
UI.payout=function(){
  if(!R||R.phase!='decide'||UI.busy)return;
  UI.targeting=null; syncDisp();
  const earnBefore=R.earn;
  const res=HE.score(R); if(!res)return;
  UI.busy=true; UI.moneyHold=moneyShown; PB={earn0:earnBefore,ev:res.ev,i:0,wait:.12,res,ff:1,pay:null,C:0,M:1,seqC:0,seqM:0,shownC:0,shownM:1,combo:0,firstX:true};
  setPlates(0,1); setCombo(0); $('#scorebar').classList.add('live'); document.body.classList.add('scoring'); renderHUD();
};
const cellP=(c,r)=>c!=null&&r!=null?G.cellXY(c,r):{x:G.L.cx,y:G.L.cy};
function relicP(i){const el=$(`#relicbar .relic[data-i="${i}"]`);if(!el)return{x:G.L.cx,y:G.L.top};const b=el.getBoundingClientRect();return{x:b.left+b.width/2,y:b.bottom+16}}
function srcP(e){if(e.rel!=null)return relicP(e.rel);if(e.c==null){const q=plateP('m');return{x:q.x,y:q.y-G.L.cs*.55,free:1}}return cellP(e.c,e.r)}
function dcell(c,r){return G.disp&&G.disp[c]&&G.disp[c][r]}
function heatFrom(Mu){G.heatT=clamp(Math.log10(Math.max(1,Mu))/2.2,0,1)}
function plateP(k){const el=$(k=='c'?'#pc':'#pm');const b=el.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}}
// carry an amount into a meter; the meter only shows a value once it arrives, and never goes backwards in the event order
let seqN=0;
function feed(k,val,p,col){
  const seq=++seqN;
  const land=()=>{if(!PB)return;if(k=='c'){if(seq<PB.seqC)return;PB.seqC=seq;PB.shownC=val}else{if(seq<PB.seqM)return;PB.seqM=seq;PB.shownM=val}
    setPlates(PB.shownC,PB.shownM,k)};
  if(PB.ff>1||G.L.cs<30){land();return}
  const q=plateP(k);G.streak(p.x,p.y,q.x+(Math.random()-.5)*30,q.y,col,.17/Math.min(2,UI.speed),land);
}
function setCombo(n){const el=$('#combo');if(!el)return;if(!n){el.classList.remove('on');el.querySelector('b').textContent='0';return}
  el.classList.add('on');el.querySelector('b').textContent=n;el.classList.remove('kick');void el.offsetWidth;el.classList.add('kick');
  el.style.setProperty('--cc',n>=24?'#ff3ea5':n>=12?'#b17dff':n>=6?'#27e3ff':'#ffd75e')}
function hit(){PB.combo++;setCombo(PB.combo)}
function play(e){
  const L=G.L,cs=L.cs;
  switch(e.t){
    case 'trig':{const s=G.cellState(e.c,e.r);s.pulse=Math.max(s.pulse,.7);s.revealed=true;if(e.cd){A.play('xform')}return e.depth?.05:.07}
    case 'sym':{if(!e.n)return .02;const p=cellP(e.c,e.r),pos=e.n>0;G.cellPop(e.c,e.r,pos?'#ffd75e':'#ff6b86');
      G.pop(p.x,p.y-cs*.36,(pos?'+$':'-$')+fmt(Math.abs(e.n)),pos?'#ffe28a':'#ff6b86',28+Math.min(18,Math.log10(Math.abs(e.n)+1)*7),.85,{glow:18});
      A.note('coin');PB.C=e.C;feed('c',e.C,p,pos?'#ffd75e':'#ff6b86');hit();return .16}
    case 'coin':{const p=cellP(e.c,e.r);if(e.c!=null)G.cellPop(e.c,e.r,'#ffd75e');G.pop(p.x,p.y-cs*.36,'+$'+fmt(e.n),'#ffe28a',34,1,{glow:22});A.note('coin');
      PB.C=e.C;feed('c',e.C,p,'#ffd75e');G.spark(p.x,p.y,5,'#ffd75e',160,.4,2);hit();return .2}
    case 'mult':{const p=srcP(e);if(e.rel!=null)fireRelic(e.rel);else if(e.c!=null)G.cellPop(e.c,e.r,'#ff6ac0');
      G.pop(p.x,p.y-(e.rel!=null||p.free?0:cs*.3),`+${fmtM(e.n)} Mult`,'#ff7ac8',30,1,{glow:22});A.note('mult');PB.M=e.M;feed('m',e.M,p,'#ff6ac0');heatFrom(e.M);hit();return .2}
    case 'xmult':{const p=srcP(e);if(e.rel!=null)fireRelic(e.rel);else if(e.c!=null)G.cellPop(e.c,e.r,'#c89bff');
      G.pop(p.x,p.y-(e.rel!=null||p.free?0:cs*.3),`×${fmtM(e.n)}${e.lab?' '+e.lab:''}`,'#d6b4ff',48,1.3,{glow:32});
      A.xmult(e.n);PB.M=e.M;feed('m',e.M,p,'#c89bff');heatFrom(e.M);G.hitstop=.08;G.bump(.35);G.punch(.035);G.flashScreen('#b17dff',.12);
      G.ring(p.x,p.y,'#c89bff',10,cs*1.5,.6,7);if(!G.lite)G.ring(p.x,p.y,'#ffffff',6,cs*.9,.4,3);G.celebrate({neon:'#b17dff',life:.7});hit();
      const first=PB.firstX;PB.firstX=false;return first?.5:.38}
    case 'grow':{if(e.c!=null){const d=dcell(e.c,e.r);if(d)d.g=(d.g||0)+e.n;const p=cellP(e.c,e.r);G.pop(p.x+cs*.25,p.y+cs*.15,'+'+fmt(e.n),'#7dffb2',16,.7);G.spark(p.x,p.y,4,'#7dffb2',90,.4,2)}A.play('grow');return .09}
    case 'destroy':{const s=G.cellState(e.c,e.r),p=cellP(e.c,e.r),d=dcell(e.c,e.r);s.gone=1;
      if(d&&e.tmp){// temporary blast: a cool ghost goes back to the bag
        const bb=$('#bagbtn').getBoundingClientRect(),tx=bb.width?bb.left+bb.width/2:G.L.cx,ty=bb.width?bb.top:G.H;
        G.flyEmoji(HE.SYM[d.k].e,p.x,p.y,tx,ty,.6,{ghost:'#27e3ff',arc:90});G.pop(p.x,p.y-cs*.3,'↩ BAG','#7ff0ff',16,.7);G.spark(p.x,p.y,8,'#7ff0ff',160,.45,2);G.ring(p.x,p.y,'#7ff0ff',cs*.2,cs*.6,.3,2)}
      else{// permanent break: warm shards, the piece drops away
        G.shards(p.x,p.y,18,['#ffb04a','#e8c66a','#fff3c4','#7a3a10'],cs);if(d)G.flyEmoji(HE.SYM[d.k].e,p.x,p.y,p.x+(Math.random()-.5)*cs,p.y+cs*2.2,.55,{arc:-20});
        G.ring(p.x,p.y,'#ffb04a',cs*.15,cs*.75,.35,4)}
      if(G.disp[e.c])G.disp[e.c][e.r]=null;A.play('destroy');G.bump(.12);return .17}
    case 'boom':{const p=cellP(e.c,e.r);G.ring(p.x,p.y,'#ffb04a',10,cs*2.1,.5,10);G.ring(p.x,p.y,'#fff3c4',6,cs*1.2,.3,4);G.spark(p.x,p.y,30,'#ffb04a',420,.6,4);
      G.flashScreen('#ff9a3a',.18);G.bump(.5);G.hitstop=.05;A.play('boom');return .25}
    case 'eat':{const p=cellP(e.c,e.r),f=cellP(e.fc,e.fr),d=dcell(e.c,e.r);G.cellState(e.c,e.r).gone=1;
      const es=G.cellState(e.fc,e.fr),dx=p.x-f.x,dy=p.y-f.y,dl=Math.hypot(dx,dy)||1;es.lx=dx/dl;es.ly=dy/dl;es.lunge=1;es.pulse=1;
      if(d)G.flyEmoji(HE.SYM[d.k].e,p.x,p.y,f.x,f.y,.3,{arc:12,size:30});
      if(G.disp[e.c])G.disp[e.c][e.r]=null;G.pop(f.x,f.y-cs*.45,'CHOMP','#ffb04a',22,.7,{glow:14});G.spark(f.x+dx/dl*cs*.3,f.y+dy/dl*cs*.3,8,'#ffb04a',160,.4,2);A.play('eat');return .26}
    case 'spawn':{const p=cellP(e.c,e.r),b=$('#bagbtn').getBoundingClientRect();G.flyEmoji(HE.SYM[e.k].e,p.x,p.y,b.width?b.left+b.width/2:G.L.cx,b.width?b.top:G.H,.6,{ghost:'#7dffb2'});G.spark(p.x,p.y,8,'#7dffb2',140,.4,2);A.play('spawn');return .12}
    case 'xform':{const d=dcell(e.c,e.r);if(d){d.k=e.k;d.g=0;d.cnt=0}const p=cellP(e.c,e.r),s=G.cellState(e.c,e.r);s.flip=1;s.pulse=1;
      G.spark(p.x,p.y,16,'#7ff0ff',220,.55,3);G.pop(p.x,p.y-cs*.4,HE.SYM[e.k].n+'!','#7ff0ff',18);A.play('xform');return .3}
    case 'enh':{const d=dcell(e.c,e.r);if(d)d.e=e.e;const p=cellP(e.c,e.r),col=HE.ENH[e.e].c;G.spark(p.x,p.y,14,col,200,.6,3);G.ring(p.x,p.y,col,cs*.2,cs*.75,.4,3);G.cellState(e.c,e.r).pulse=1;A.play('xform');return .2}
    case 'retrig':{const p=cellP(e.c,e.r),s=G.cellState(e.c,e.r);G.pop(p.x,p.y+cs*.32,'↻','#7ff0ff',24,.6);s.hl=.8;s.hlCol='#7ff0ff';if(!G.lite)G.ring(p.x,p.y,'#7ff0ff',cs*.35,cs*.55,.3,3);A.note('retrig');return .07}
    case 'pat':{const col=HE.TAGCOL[e.tag]||'#fff',big=e.k=='line5'||e.k=='full';
      G.beam(e.cells,col,null,big);if(big)G.stamp(e.n.toUpperCase()+'!',col,true);else G.setBanner(e.n.toUpperCase(),col,1.1);A.pattern();flashPat(e.k);
      if(big){G.flashScreen(col,.32);G.bump(.45);G.confetti(70);A.fanfare();PB.jackpot=1;G.celebrate({chase:1,rays:.9,neon:col,life:1.8});G.setBanner(e.n.toUpperCase()+'!',col,1.8,{blink:1})}
      else G.celebrate({chase:.45,neon:col,life:.8});
      return big?.6:.38}
    case 'lvl':{G.stamp(e.k=='all'?'ALL PATTERNS LEVEL UP!':`${HE.PAT.find(p=>p.k==e.k).n} LEVEL UP!`,'#7dffb2');A.play('open');renderPaytable();return .3}
    case 'relic':{return .03}
    case 'boss':{const p=cellP(e.c,e.r);G.pop(p.x,p.y,`${e.lab} ${e.n<0?'-':''}${fmt(Math.abs(e.n))}`,'#ff4d6d',26,1.3,{glow:16});
      if(e.C!=null){PB.C=e.C;feed('c',e.C,p,'#ff4d6d')}if(e.c!=null)G.cellState(e.c,e.r).shake=1;A.play('error');G.bump(.3);return .45}
    case 'toss':{G.stamp(e.win?'COIN TOSS ×2!':'COIN TOSS ×0.75',e.win?'#7dffb2':'#ff6b86',true);A.play(e.win?'open':'error');return .5}
    case 'detonate':{const p=cellP(e.c,e.r);G.ring(p.x,p.y,'#ffb04a',10,cs*2,.5,10);G.spark(p.x,p.y,24,'#ffb04a',380,.6,4);A.play('boom');return .2}
    case 'mev':{const d=HE.MEV[e.k];G.stamp(`${d.e} ${d.n.toUpperCase()}`,d.good?'#7dffb2':'#ff6b86');return .35}
    case 'pmod':{G.stamp(e.lab,e.win?'#7dffb2':'#ff6b86',true);A.play(e.win?'open':'error');if(e.win){G.bump(.3);G.flashScreen('#7dffb2',.15)}else{G.bump(.4);G.flashScreen('#ff2a40',.2)}return .6}
    case 'payout':return payoutFx(e);
  }
  return .05;
}
const fmtM=n=>n>=100?fmt(n):(Math.round(n*100)/100).toString();
function curC(){return PB?PB.C:0}
function curM(){return PB&&PB.M||1}
const relT={};function fireRelic(i){if(G.t-(relT[i]||0)<.15)return;relT[i]=G.t;const el=$(`#relicbar .relic[data-i="${i}"]`);if(el){el.classList.remove('fire');void el.offsetWidth;el.classList.add('fire')}}
function flashPat(k){const el=$('#pt-'+k);if(el){el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}}
function renderPaytable(){if(R)$('#paytable').innerHTML=HE.PAT.map(patRow).join('')}
const TIERS=['','NICE','BIG WIN','HUGE WIN','MEGA WIN','LEGENDARY WIN'];
const TIERCOL=['#ffe28a','#ffe28a','#ff7ac8','#ff3ea5','#b17dff','#ffffff'];
function payoutFx(e){
  G.stamps.length=0;
G.pops.length=0;G.lines.forEach(l=>l.life=Math.min(l.life,l.t+.3));
  const pay=e.pay, per=Math.max(1,HE.rent(R)/R.spinsPer), ratio=pay/per;
  let tier=pay<=0?0:ratio<.6?0:ratio<1.6?1:ratio<4?2:ratio<12?3:ratio<40?4:5;
  if(PB.jackpot)tier=Math.max(tier,4);
  const L=G.L;
  PB.seqC=PB.seqM=Infinity;PB.shownC=e.C;PB.shownM=e.M;setPlates(e.C,e.M);
  const label=PB.jackpot?'JACKPOT!':TIERS[tier];
  const bp=$('#bigpay');bp.hidden=false;bp.className='t'+tier+(pay>0?'':' zero');void bp.offsetWidth;bp.classList.add('show');
  bp.querySelector('.tier').textContent=label;
  bp.querySelector('.tier').style.color=tier>=4?'':TIERCOL[tier];
  PB.pay={from:0,to:pay,t:0,dur:.55+tier*.35,tier};
  bp.querySelector('.num').textContent='$0';
  if(pay>0){A.payout(tier);
    if(tier>=1)G.setBanner(label,tier>=4?'#ff3ea5':TIERCOL[tier],.9+tier*.6,{blink:tier>=2,cycle:tier>=4});
    G.celebrate({chase:Math.min(1,.35+tier*.22),rays:tier>=3?.6+tier*.1:0,neon:tier>=2?(tier>=4?'#fff':TIERCOL[tier]):null,cycle:tier>=4,life:.9+tier*.5});
    if(tier>=2&&!G.rm){const a=plateP('c'),b=plateP('m');G.fountain(a.x,a.y,18+tier*6,'#ffd75e');G.fountain(b.x,b.y,18+tier*6,'#ff7ac8')}}
  else A.play('error');
  if(tier>=3){G.confetti(40+tier*25);G.flashScreen(tier>=4?'#ffffff':'#ffd75e',.3);G.bump(.3+tier*.1);G.punch(.03)}
  if(tier>=4){A.fanfare();if(!G.rm){const C=L.cab;for(let i=0;i<4+tier*2;i++)setTimeout(()=>G.firework(C.x+Math.random()*C.w,C.y+Math.random()*C.h*.5,Math.random()*360),180+i*190)}}
  heatFrom(Math.max(e.M,1));
  PB.tier=tier;
  return .9+tier*.45;
}
UI.update=function(dt){
  // money roll-up
  if(R){const tgt=UI.moneyHold!=null?UI.moneyHold:R.money;if(moneyShown!==tgt){const d=tgt-moneyShown;moneyShown=Math.abs(d)<1?tgt:moneyShown+d*Math.min(1,dt*7);$('#money').textContent=$m(moneyShown)}}
  if(!PB)return;
  if(PB.pay){const p=PB.pay;p.t+=dt*PB.ff;const u=Math.min(1,p.t/p.dur);const v=p.to*(1-Math.pow(1-u,3));$('#bigpay .num').textContent=$m(v);if(Math.random()<.5&&u<1)A.clink()}
  if(G.hitstop>0)return;
  PB.wait-=dt*PB.ff;
  while(PB&&PB.wait<=0){
    if(PB.i>=PB.ev.length){finishPlayback();break}
    const e=PB.ev[PB.i++];const accel=e.t=='payout'?1:1/(1+PB.i/22);PB.wait+=play(e)*accel/UI.speed;
  }
};
function finishPlayback(){
  const res=PB.res,pay=PB.pay?PB.pay.to:0,tier=PB.tier||0;PB=null;UI.busy=false;setTimeout(()=>{if(!PB)UI.moneyHold=null},pay>0?420:0);
  $('#scorebar').classList.remove('live');document.body.classList.remove('scoring');setCombo(0);
  // the win transfers as light into Savings instead of piling up
  if(pay>0){const bp=$('#bigpay').getBoundingClientRect();G.dropCoins(Math.round(6+tier*6),bp.width?bp.left+bp.width/2:G.L.cx,bp.width?bp.top+bp.height*.6:G.L.cy,tier>=4?'gem':'coin');A.play('whoosh')}
  setTimeout(()=>{if(!PB){const b=$('#bigpay');b.classList.add('out');setTimeout(()=>{if(!PB)b.hidden=true},260)}},500);
  G.heatT=Math.min(G.heatT,.25);setTimeout(()=>{if(!PB)G.heatT=0},1800);
  syncDisp();setTimeout(bumpMoney,450);if(!R.vs)checkAch(res);if(HE.VS&&HE.VS.active)HE.VS.onPayout(res);
  renderHUD();saveRun();
  if(R.phase=='pick'){const run=R;setTimeout(()=>{if(R===run&&R.phase==='pick')openPick()},250)}
}
function checkAch(res){const got=HE.achCheck(R,M,res);for(const k of got){M.ach[k]=1;const a=HE.ACH.find(a=>a.k==k);let extra='';
  if(a.un){const [t,key]=a.un;const list=M.unl[t];if(!list.includes(key))list.push(key);extra=` · Unlocked ${t=='sym'?HE.SYM[key].e+' '+HE.SYM[key].n:HE.REL[key].e+' '+HE.REL[key].n}`}
  toast(`🏆 ${a.n}${extra}`,'#7dffb2');A.play('open')}if(got.length)HE.saveMeta()}

/* ---------- modal plumbing ---------- */
const modal=$('#modal'),mbox=modal.querySelector('.mbox');
function openModal(html,onBind,room){closeSheets();relpop.hidden=true;const mk=(room||'')+'|'+html.slice(0,90),keep=!modal.hidden&&mbox.dataset.k===mk?mbox.scrollTop:0;mbox.dataset.k=mk;setRoom(room);mbox.innerHTML=html;modal.hidden=false;tip.hidden=true;mbox.scrollTop=keep;if(onBind)onBind(mbox);if(HE.Readout)HE.Readout.fill(mbox);renderHUD()}
function closeModal(){modal.hidden=true;mbox.innerHTML='';setRoom('');renderHUD()}
UI.openModal=openModal;UI.closeModal=closeModal;
/* ---------- rooms as places (0.5.0, presentation only) ---------- */
const rscene=$('#roomscene'),rfx=$('#roomfx');
const SCENE={
  shop:()=>`<div class=sc-awn></div><div class="sc-bulbs">${'<i></i>'.repeat(9)}</div><div class=sc-floor></div>`,
  alley:()=>`<div class=sc-brick></div><div class=sc-rain></div><div class=sc-lamp></div><div class=sc-fog></div><div class=sc-puddle></div>`,
  vault:()=>`<div class=sc-plate></div><div class=sc-ring><i></i></div><div class=sc-vglow></div>`,
  chapel:()=>`<div class=sc-rays></div><div class=sc-arch></div><div class=sc-motes>${'<i></i>'.repeat(14)}</div>`,
  hall:()=>`<div class=sc-hall></div><div class=sc-spots>${'<i></i>'.repeat(5)}</div><div class=sc-carpet></div>`,
  route:()=>`<div class=sc-map></div><svg class=sc-fork viewBox="0 0 400 300" preserveAspectRatio="none"><path d="M200 300V190M200 190L60 40M200 190V20M200 190L340 40"/></svg>`,
  rig:()=>`<div class=sc-peg></div><div class=sc-lampr></div>`,
  crossroads:()=>`<div class=sc-smoke></div><div class=sc-road></div><div class=sc-candles>${'<i><b></b></i>'.repeat(7)}</div>`};
function setRoom(k){k=k||'';if((modal.dataset.room||'')==k){mbox.classList.remove('enter');return}
  if(k)modal.dataset.room=k;else delete modal.dataset.room;rscene.innerHTML=k&&SCENE[k]?SCENE[k]():'';mbox.classList.toggle('enter',!!k);mbox.classList.toggle('deco',!k)}
const RFX={
  shop:{t:1350,h:()=>`<div class=fx-shutter><div class=fx-open>OPEN</div><div class=fx-handle></div></div>`},
  alley:{t:1400,h:()=>`<div class=fx-rain></div><div class=fx-neon><span>🌙</span><b>BACK ALLEY</b></div><div class=fx-fog></div>`},
  vault:{t:1450,h:()=>`<div class=fx-vlight></div><div class=fx-vdoor><div class=fx-bolts></div><div class=fx-wheel><i></i><i></i><i></i></div></div>`},
  chapel:{t:1500,h:()=>`<div class=fx-rays></div><div class=fx-arch></div><div class=fx-bloom></div>`},
  hall:{t:1500,h:()=>`<div class=fx-hall>${'<i></i>'.repeat(6)}</div><div class=fx-sign>${[...'INTERMISSION'].map((c,i)=>`<span style="--d:${.15+i*.055}s">${c}</span>`).join('')}</div>`},
  route:{t:1450,h:()=>`<svg class=fx-road viewBox="0 0 400 300"><path class=r0 d="M200 300V180"/><path class=r1 d="M200 180L70 50"/><path class=r2 d="M200 180V40"/><path class=r3 d="M200 180L330 50"/></svg><div class=fx-rsigns>${Object.values(HE.ROUTE).map((r,i)=>`<span style="--i:${i}">${r.e}</span>`).join('')}</div>`},
  rig:{t:1400,h:()=>`<div class=fx-sparks>${Array.from({length:22},(_,i)=>`<i style="--a:${i*16.4-170}deg;--l:${90+(i*37)%120}px;--d:${(i%5)*.05}s"></i>`).join('')}</div><div class=fx-torch></div><div class=fx-stamp>RIGGING BENCH</div>`},
  crossroads:{t:1500,h:()=>`<svg class=fx-sigil viewBox="0 0 200 200"><circle cx=100 cy=100 r=78 /><path d="M34 166L166 34M34 34L166 166" /></svg><div class=fx-cands>${[0,1,2,3,4].map(i=>`<i style="--a:${-90+i*72}deg;--d:${.1+i*.14}s"><b></b></i>`).join('')}</div><div class=fx-red></div>`}};
function roomEntrance(k,then){
  if(G.rm||!RFX[k]){then();return}
  rfx.className='rfx-'+k;rfx.innerHTML=RFX[k].h();rfx.hidden=false;A.play('room'+k);
  let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(tm);then();rfx.classList.add('out');setTimeout(()=>{rfx.hidden=true;rfx.innerHTML='';rfx.className=''},420)};
  const tm=setTimeout(fin,RFX[k].t);rfx.onclick=fin}
UI.roomEntrance=roomEntrance;
const symCard=(k,extra='',cls='')=>{const d=HE.SYM[k];seen('sym',k);return `<div class="card ${cls}" style="--rc:${rc(d.r)}" ${extra}><div class=rar>${HE.RARITY[d.r].n}</div><div class=em>${d.e}</div><div class=nm>${d.n}</div><div class=tags>${d.tags.join(' · ')}${d.wild?' · WILD':''} · ${d.v>=0?'+':''}${d.v} coins</div><div class=desc>${d.d}</div>${HE.Readout?HE.Readout.card('sym',k):''}`};
const relCard=(k,extra='',cls='')=>{const d=HE.REL[k];seen('rel',k);return `<div class="card ${cls}" style="--rc:${rc(d.r)}" ${extra}><div class=rar>${HE.RARITY[d.r].n} relic</div><div class=em>${d.e}</div><div class=nm>${d.n}</div><div class=desc>${d.d}</div>${HE.Readout?HE.Readout.card('rel',k):''}`};
UI.symCard=symCard;UI.relCard=relCard;

/* ---------- pick a symbol ---------- */
function openPick(){
  if(!R||R.phase!='pick')return;
  const ch=R.choices||HE.pickChoices(R);
  openModal(`<h2>Add a Symbol</h2><p class=sub>It goes into your Bag (${R.bag.length} symbols) and can show up on any spin.</p>
   <div class=cards>${ch.map(k=>symCard(k,`data-pk="${k}"`)+(R.rigcraft?.offerShift===R.shift&&R.rigcraft.offerSpin===R.spin&&R.rigcraft.offer===k?'<div class=rig-label>Draft Focus</div>':'')+'</div>').join('')}</div>
   <div class=row><button class="btn" id=skipb>Skip (+1 Reroll)</button><button class="btn" id=rerb ${R.rerolls?'':'disabled'}>Reroll (${R.rerolls})</button></div>`,b=>{
    b.querySelectorAll('[data-pk]').forEach(el=>el.onclick=()=>{A.play('buy');const r=HE.takePick(R,el.dataset.pk);closeModal();after(r)});
    b.querySelector('#skipb').onclick=()=>{A.play('click');const r=HE.skipPick(R);closeModal();after(r)};
    b.querySelector('#rerb').onclick=()=>{A.play('dice');HE.rerollPick(R);if(HE.rigcraftOn(R)&&R.rigcraft)saveRun();openPick()};
  });
  function after(r){saveRun();renderHUD();if(r=='rent')setTimeout(openRent,200)}
}

/* ---------- rent ---------- */
function openRent(){
  if(HE.VS&&HE.VS.active&&!HE.VS.rentReady(R)){HE.VS.waitForRival(openRent);return}
  const I=HE.rentInfo(R),rent=I.rent,short=I.short;
  A.play('rent');
  const relRow=short>0&&I.canBail&&!I.afford&&R.relics.length?`<div class=sect>Sell relics to afford the bailout</div><div class=row>${R.relics.map((rel,i)=>`<button class="btn sm" data-sell="${i}" data-tip="rel:${rel.k}:${i}">${HE.REL[rel.k].e} Sell ${$m(HE.relSell(R,i))}</button>`).join('')}</div>`:'';
  const wf=R.forts.indexOf('windfall');
  const vs=HE.VS&&HE.VS.active?HE.VS.rentBanner(R):'';
  openModal(`<div style="font-size:70px">🕴️</div><h2>The Collector</h2><p class=sub>End of shift. Rent comes out of <b>tonight's take</b>.</p>${vs}
   <div class=statgrid style="grid-template-columns:1fr 1fr 1fr"><div><span class=lbl>Rent</span><b>${$m(rent)}</b></div><div><span class=lbl>Tonight's take</span><b style="color:${short>0?'var(--red)':'var(--green)'}">${$m(I.earn+I.credit)}</b></div><div><span class=lbl>Savings</span><b>${$m(R.money)}</b></div></div>
   ${short>0?`<p style="color:var(--red);font-weight:700">You're ${$m(short)} short tonight.</p>`:`<p style="color:var(--green);font-weight:700">Covered. You keep ${$m(R.money-rent+Math.min(rent,I.credit))} in savings.</p>`}
   ${short>0&&wf>=0?`<div class=row style="margin-top:10px"><button class="btn" id=wfb>💸 Use Windfall</button></div>`:''}
   ${short>0&&I.canBail?`<p class=sub style="margin:10px 0 0">The House will take savings instead, at <b>3× the shortfall</b>. Once per Casino.</p><div class=row style="margin-top:8px"><button class="btn pink" id=bailb ${I.afford?'':'disabled'}>🏦 Dip into savings: ${$m(I.bailCost)}</button></div>`:''}
   ${short>0&&!I.canBail?`<p class=sub style="margin:10px 0 0">You already dipped into savings this Casino.</p>`:''}
   ${relRow}
   <div class=row style="margin-top:18px"><button class="btn ${short>0?'':'go'} big" id=payb data-def>${short>0?'Face the music':'Pay '+$m(rent)}</button></div>`,b=>{
    b.querySelectorAll('[data-sell]').forEach(el=>el.onclick=()=>{HE.sellRelic(R,+el.dataset.sell);A.play('buy');openRent()});
    const w=b.querySelector('#wfb');if(w)w.onclick=()=>{HE.useFort(R,R.forts.indexOf('windfall'));A.play('buy');openRent()};
    const bl=b.querySelector('#bailb');if(bl)bl.onclick=()=>finish(true);
    b.querySelector('#payb').onclick=()=>finish(false);
    function finish(bail){const r=HE.payRent(R,bail);closeModal();if(HE.VS&&HE.VS.active)HE.VS.afterRent(R,r,()=>cont(r));else cont(r)}
    function cont(r){
      if(r.bust){A.play('bust');G.bump(.8);G.flashScreen('#ff2a40',.5);setTimeout(()=>endRun(false),900);return}
      A.play('buy');G.drainCoins(.6);
      if(r.interest)toast(`📈 Interest: +${$m(r.interest)}`,'#7dffb2');
      if(r.net)toast('🥅 The Safety Net caught you! Rent waived. The Net is gone.','#7dffb2');
      if(r.heist)toast(`🦹 The Heist takes its cut: −${$m(r.heist)}`,'#ff6b86');
      if(r.rotted&&r.rotted.length)toast(`🍖 Gluttony: ${r.rotted.map(k=>HE.SYM[k].e).join(' ')} rotted away`,'#ff6b86');
      if(r.won){setTimeout(()=>endRun(true),400);return}
      if(r.bailed)toast('🏦 Savings raided. The House always gets paid.','#ff7ac8');
      saveRun();if(r.wasBoss){A.play('open');toast('🏆 Boss beaten!','#ffd75e');setTimeout(openBossReward,300)}else openDoors()}
  });
}
UI.openRent=openRent;

/* ---------- boss reward ---------- */
function openBossReward(){
  const L=R.rewards||[];
  openModal(`<h2>The House Pays Out</h2><p class=sub>You beat ${HE.BOSS[R.bosses[Math.floor((R.shift-1)/3)]].n}. Take one reward.</p>
   <div class=cards>${L.map((o,i)=>o.expand?`<div class=card style="--rc:#ffffff;background:linear-gradient(180deg,#3a2a08,#120814)" data-rw="${i}"><div class=rar style="color:#fff">ULTRA RARE</div><div class=em>${o.expand=='reel'?'↔️':'↕️'}</div><div class=nm>${o.expand=='reel'?'Add a Reel':'Add a Row'}</div><div class=desc>Physically expand your machine to ${o.expand=='reel'?R.cols+1+'×'+R.rows:R.cols+'×'+(R.rows+1)}. More symbols every spin, longer lines. Once per run.</div></div>`:relCard(o.rel,`data-rw="${i}"`)+'</div>').join('')}</div>
   <div id=rwmsg></div>`,b=>{
    b.querySelectorAll('[data-rw]').forEach(el=>el.onclick=()=>{const r=HE.takeReward(R,+el.dataset.rw);
      if(r=='full'){b.querySelector('#rwmsg').innerHTML=`<p style="color:var(--red)">Your relic bar is full. Sell one first:</p><div class=row>${R.relics.map((rel,i)=>`<button class="btn sm" data-sell="${i}">${HE.REL[rel.k].e} Sell ${$m(HE.relSell(R,i))}</button>`).join('')}</div>`;
        b.querySelectorAll('[data-sell]').forEach(s=>s.onclick=()=>{HE.sellRelic(R,+s.dataset.sell);A.play('buy');openBossReward()});return}
      syncDisp();resetCells();
      if(R.expanded&&el.querySelector('.em').textContent.match(/↔|↕/)){A.fanfare();G.confetti(120);G.flashScreen('#fff',.6);G.layout();toast('🎰 MACHINE EXPANDED!','#fff')}else A.play('buy');
      saveRun();closeModal();openDoors()});
  });
}


/* Keep workshop and reel device controls in the cabinet's existing modal/panel. */
const RIGPLAIN={guide:'Before you nudge this reel, see which symbol would slide in. Free, every time.',
  brake:'Between spins, keep one symbol on this reel in place for 1 Hold. The rest of the reel redraws.',
  fuse:'Once per Shift, after the reels land, arm a Bomb, Dynamite or Volcano on this reel so it goes off before everything else.'};
function rigTags(){const counts={};for(const s of R.bag)for(const tag of HE.SYM[s.k].tags)counts[tag]=(counts[tag]||0)+1;
  return {counts,tags:HE.rigFocuses(R).sort((a,b)=>(counts[b]||0)-(counts[a]||0))}}
function openRigWorkshop(){
  const {counts,tags}=rigTags();
  if(!tags.length)return false;
  const radio=(name,val,inner,cls,checked,style='')=>`<label class="${cls}" style="${style}"><input type=radio name="${name}" value="${val}" ${checked?'checked':''}>${inner}</label>`;
  openModal(`<div class="rsign rig">Rigging Bench<small>one-time setup · first intermission</small></div>
    <p class="evtext host">Before the next Shift you rig your machine. Make three choices. They stay for the rest of the run.</p>
    <div class=rig-step><div class=rig-n>1</div><div class=rig-body><div class=rig-h>Pick a specialty</div><p class=rig-p>The tag you want more of. Your Bag count is shown on each.</p>
      <div class=rig-chips>${tags.map((t,i)=>radio('rig-focus',t,`<b>${t}</b><i>${counts[t]||0}</i>`,'rig-chip',i==0,`--tc:${HE.TAGCOL[t]}`)).join('')}</div>
      <p class=rig-explain id=rig-fx></p></div></div>
    <div class=rig-step><div class=rig-n>2</div><div class=rig-body><div class=rig-h>Pick a device</div><p class=rig-p>A gadget bolted onto one reel. You use it from the panel beside the machine.</p>
      <div class="cards rig-devs">${Object.entries(HE.RIGS).map(([k,d])=>radio('rig-kind',k,`<span class="em">${d.icon}</span><span class="nm">${d.name}</span><span class="desc">${RIGPLAIN[k]||d.desc}</span>`,'card rig-option',k==='guide')).join('')}</div></div></div>
    <div class=rig-step><div class=rig-n>3</div><div class=rig-body><div class=rig-h>Pick the reel it goes on</div><p class=rig-p>Reels are numbered left to right.</p>
      <div class=rig-reels>${Array.from({length:R.cols},(_,c)=>radio('rig-reel',c,`<span>${c+1}</span>`,'rig-reel',c==Math.floor(R.cols/2))).join('')}</div></div></div>
    <div class=rig-sum id=rig-sum></div>
    <div class="row"><button class="btn go big" id="rig-install">Fit the rig ▸</button></div>`,b=>{
      const val=n=>b.querySelector(`[name=${n}]:checked`)?.value;
      const upd=()=>{const f=val('rig-focus'),k=val('rig-kind'),c=+val('rig-reel');
        b.querySelector('#rig-fx').innerHTML=`<b style="color:${HE.TAGCOL[f]}">${f}</b> specialty: the first symbol draft of every Shift always includes a ${f} symbol, and the Shop stocks one ${f} symbol at 20% off.`;
        b.querySelector('#rig-sum').innerHTML=`Fitting <b>${HE.RIGS[k].icon} ${HE.RIGS[k].name}</b> on <b>Reel ${c+1}</b> with a <b style="color:${HE.TAGCOL[f]}">${f}</b> specialty.`;
        b.querySelectorAll('.rig-reel').forEach((el,i)=>el.classList.toggle('dev',i===c));b.querySelectorAll('.rig-reel span').forEach((el,i)=>el.dataset.d=i===c?HE.RIGS[k].icon:'')};
      b.querySelectorAll('input[type=radio]').forEach(el=>el.onchange=()=>{A.play('click');upd()});upd();
      b.querySelector('#rig-install').onclick=()=>{
        if(!HE.rigSet(R,val('rig-focus'),val('rig-kind'),+val('rig-reel')))return;
        A.play('lock');G.flashScreen('#ffd75e',.2);saveRun();openDoors();
      };
    },'rig');
  return true;
}
function renderRig(){
  const hub=$('#rig-hub'), q=HE.rigcraftOn(R)&&R.rigcraft;
  hub.hidden=!q;
  if(!q)return;
  const d=HE.RIGS[q.kind];
  const ready=HE.rigTargetOptions(R).length>0;
  const canCancel=(q.pin&&R.phase==='idle')||(q.armed&&R.phase==='decide');
  const status=q.kind==='guide'?'Inspect a nudge on this reel.':
    q.kind==='brake'?(q.pin?'Cell '+(q.pin.r+1)+' pinned.':'Pin one cell between spins.'):
    q.firedShift===R.shift?'Spent this shift.':q.armed?'Blast armed.':'Arm a landed blast after Spin.';
  hub.querySelector('.rig-name').textContent=d.icon+' '+d.name+' · Reel '+(q.c+1);
  hub.querySelector('.rig-note').textContent=q.focus+' focus · '+status;
  const b=hub.querySelector('#rig-action');
  b.hidden=q.kind==='guide';b.textContent=canCancel?(q.pin?'Review pin':'Review fuse'):(q.kind==='brake'?'Choose a pin':'Arm a blast');
  b.disabled=UI.busy||(!ready&&!canCancel);
}
function openRigAction(){
  const q=R&&R.rigcraft;
  if(!q||UI.busy)return;
  const existing=R.phase==='idle'?q.pin:R.phase==='decide'?q.armed:null, opts=HE.rigTargetOptions(R);
  if(!existing&&!opts.length)return;
  const d=HE.RIGS[q.kind];
  openModal('<h2>'+d.icon+' '+d.name+' · Reel '+(q.c+1)+'</h2><p class="sub">'+d.desc+'</p><div class="row rig-targets">'+
    (existing?'<button class="btn" id="rig-clear">'+(q.kind==='brake'?'Release pin · refund Hold':'Disarm fuse')+'</button>':
      opts.map(({s,r})=>'<button class="btn" data-rig-row="'+r+'">'+HE.SYM[s.k].e+' '+HE.SYM[s.k].n+' · Row '+(r+1)+'</button>').join(''))+
    '</div><div class="row"><button class="btn go" id="rig-return">Back to machine</button></div>',b=>{
      b.querySelector('#rig-return').onclick=closeModal;
      const clear=b.querySelector('#rig-clear');
      if(clear)clear.onclick=()=>{HE.rigCancel(R);saveRun();closeModal()};
      b.querySelectorAll('[data-rig-row]').forEach(el=>el.onclick=()=>{if(HE.rigTarget(R,+el.dataset.rigRow)){A.play('click');saveRun();closeModal()}});
    });
}

/* ---------- doors ---------- */
const DOORS={shop:{e:'🛒',n:'The Shop',d:'Relics, symbols, fortunes, and symbol removal.'},alley:{e:'🌙',n:'Back Alley',d:'Something strange is waiting. Could be good. Could be very bad.'},
  vault:{e:'🔒',n:'The Vault',d:'A free relic. But the next shift\'s rent is 50% higher.'},crossroads:{e:'🕯️',n:'The Crossroads',d:'A stranger with a contract. Sign a Pact: huge power, permanent price.'},chapel:{e:'⛪',n:'The Chapel',d:'Cleanse your Bag: remove up to 2 symbols for free.'}};
function bossBrief(k,title){
      if(!k)return '';
      const b=HE.BOSS[k];
      return `<div class=route-notice><b>${title} · ${b.e} ${b.n}</b><p>${HE.bossRule(R,k)}</p><p>${HE.bossTips(R,k).map((tip,i)=>'<b>'+(i+1)+'.</b> '+tip).join(' &nbsp; ')}</p></div>`;
    }
    function openRoute(){
      A.play('door');
      const boss=HE.bossAt(R,R.shift+1);
      const fx=r=>[r.rent==1?'Normal rent':r.rent<1?`Rent −${Math.round((1-r.rent)*100)}%`:`Rent +${Math.round((r.rent-1)*100)}%`,r.nudge?`${r.nudge>0?'+':'−'}${Math.abs(r.nudge)} Nudge`:'',r.hold?`${r.hold>0?'+':'−'}${Math.abs(r.hold)} Hold`:''].filter(Boolean).map(t=>`<em class="${/−\d+%|\+\d Nudge|\+\d Hold/.test(t)?'g':/\+\d+%|−\d (Nudge|Hold)/.test(t)?'b':''}">${t}</em>`).join('');
      const cards=Object.entries(HE.ROUTE).map(([k,r])=>
        `<button type=button data-route="${k}"><span class=rt-e>${r.e}</span><strong>${r.n}</strong><span class=rt-fx>${fx(r)}</span><small>${r.d}</small><span class=rt-q><span>Next Shift<b>${$m(HE.rentAt(R,R.shift,r))}</b></span><span>Boss Shift<b>${$m(HE.rentAt(R,R.shift+1,r))}</b></span></span></button>`).join('');
      openModal(`<div class="rsign route">Choose a Route<small>for the next two Shifts</small></div>
        <p class="evtext host">The road to the boss forks. Your route sets the rent and your Nudges and Holds for the next Shift and the boss Shift. After the boss it ends.</p>
        ${bossBrief(boss,'BOSS IN ONE SHIFT')}
        <div class=route-cards>${cards}</div><p class=sub>Rent quotes are before any Vault or Pact changes.</p>`,b=>{
        b.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>{if(!HE.chooseRoute(R,el.dataset.route))return;A.play('open');saveRun();openDoors()});
      },'route');
    }
// one entrance per screen per intermission; the door hall skips its own when the bench or route already played one this intermission
function intro(kind,fn){const at=R.shift+':'+(R.seed||''),seen=UI._intros||(UI._intros={});seen[at]=seen[at]||{};
  if(seen[at][kind]||(kind=='hall'&&(seen[at].rig||seen[at].route))){fn();return}seen[at][kind]=1;roomEntrance(kind,fn)}
function doorInfo(k){
  const vaultRent=$m(HE.rentAt({...R,rentMul:{...R.rentMul,[R.shift]:1.5}},R.shift));
  return ({shop:[`Buy relics, symbols, Fortunes and Chips, or cut a symbol from your Bag.`,`Spends your Savings (${$m(R.money)}).`],
    alley:[`A random encounter: a deal, a gamble or a gift.`,`Some choices cost money or add Junk. Most let you walk away.`],
    vault:[`One free Uncommon or Rare relic.`,`Next Shift's rent rises 50%: ${$m(HE.rentAt(R,R.shift))} → ${vaultRent}.`],
    crossroads:[`Choose 1 of 2 Pacts: strong, permanent effects.`,`Every Pact has a permanent price. Slots used: ${R.pacts.length}/${HE.pslots(R)}.`],
    chapel:[`Remove up to 2 symbols from your Bag, free.${R.pacts.length?' Or break a Pact.':''}`,`Free.`]})[k]}
function openDoors(){
  if(HE.rigcraftOn(R)&&R.shift>=1&&!R.rigcraft&&rigTags().tags.length){intro('rig',openRigWorkshop);return}
  if(HE.routePending(R)){intro('route',openRoute);return}
  intro('hall',openDoorsNow);
}
function openDoorsNow(){
  const route=HE.routeFor(R,R.shift);
  const D=HE.doors(R);const boss=HE.isBossShift(R.shift)?(R.bosses[Math.floor(R.shift/3)]||null):null;
  A.play('door');
  const next=`${R.endless?'Endless':'Casino '+ROMAN[Math.floor(R.shift/3)]}, Shift ${R.shift%3+1}`;
  openModal(`<div class="rsign hall">Intermission<small>between Shifts</small></div>
   <div class=steps><span class=on><b>1</b> Pick one door</span><i>›</i><span><b>2</b> Use the room</span><i>›</i><span><b>3</b> ${next} · rent ${$m(HE.rentAt(R,R.shift))}</span></div>
   <p class=sub>You get one door. The others close until the next intermission.</p>
   ${route?'<p class=sub>On the <b class=gold>'+route.n+'</b> route through the boss. '+route.d+'</p>':''}
   ${bossBrief(boss,'HIGH ROLLER SHIFT NEXT')|| (HE.soloRules(R)?bossBrief(HE.bossAt(R,R.shift+1),'BOSS IN ONE SHIFT'):'')}
   <div class="cards doors">${D.map(k=>{const [g,c]=doorInfo(k);return `<div class="card door" style="--rc:${k=='shop'?'#e8c66a':k=='vault'?'#4cb8ff':k=='chapel'?'#4fe39a':k=='crossroads'?'#ff3a5a':'#b17dff'}" data-door="${k}"><div class=door-lite></div><div class=em>${DOORS[k].e}</div><div class=nm>${DOORS[k].n}</div><div class=dg><b>You get</b>${g}</div><div class=dc><b>It costs</b>${c}</div><div class=knob></div></div>`}).join('')}</div>`,b=>{
    b.querySelectorAll('[data-door]').forEach(el=>el.onclick=()=>{const k=el.dataset.door;A.play('open');HE.enterDoor(R,k);saveRun();roomEntrance(k,openRoom)});
  },'hall');
}
function openRoom(){({shop:openShop,event:openEvent,vault:openVault,chapel:openChapel,crossroads:openCrossroads})[R.phase]?.()}
const pactCard=(k,extra='')=>{const d=HE.PACT[k];return `<div class="card pactcard" ${extra}><div class=rar style="color:#ff6b86">Pact</div><div class=em>${d.e}</div><div class=nm>${d.n}</div><div class=desc>${d.d}</div><div class=cost>The price: ${d.cost}</div>${HE.Readout?HE.Readout.card('pact',k):''}</div>`};
UI.pactCard=pactCard;UI.openDoors=openDoors;UI.openRoom=openRoom;
function openCrossroads(){
  const L=R.pactOffer||[];A.play('boss');G.flashScreen('#ff2a40',.25);
  openModal(`<div class="rsign xr">The Crossroads</div><div class=stranger><i>🕯️</i><span>🕴️</span><i>🕯️</i></div><p class="evtext host">A stranger in a red suit taps a contract. "Sign one. It's free. Today."</p>
   <div class=cards>${L.map(k=>pactCard(k,`data-pk="${k}"`)).join('')}</div>
   <p class=sub>Pacts take their own slots (${R.pacts.length}/${HE.pslots(R)} used), can't be sold, and last the whole run. The Chapel can break one.</p>
   <div class=row><button class=btn id=xl data-def>Walk away</button></div>`,b=>{
    b.querySelectorAll('[data-pk]').forEach(el=>el.onclick=()=>{if(HE.takePact(R,el.dataset.pk)){A.fanfare();G.flashScreen('#ff2a40',.5);G.bump(.6);toast(`😈 You signed ${HE.PACT[el.dataset.pk].e} ${HE.PACT[el.dataset.pk].n}.`,'#ff6b86');leave()}else A.play('error')});
    b.querySelector('#xl').onclick=leave},'crossroads');
}
function leave(){if(HE.VS&&HE.VS.active&&!HE.VS.shiftReady(R)){HE.VS.waitBoss(leave);return}HE.leaveRoom(R);(R.shiftNews||[]).forEach((t,i)=>setTimeout(()=>toast(t,'#ffd75e'),300+i*500));closeModal();syncDisp();G.layout();renderHUD();saveRun();if(R.boss)bossIntro()}
function bossIntro(){A.play('boss');G.flashScreen('#ff2a40',.3);
  openModal(`<div style="font-size:84px">${HE.BOSS[R.boss].e}</div><h2 style="color:#ff8fa6">${HE.BOSS[R.boss].n}</h2>${bossBrief(R.boss,'RULE & COUNTERS')}${R.bossBy&&R.bosses[Math.floor(R.shift/3)]==R.boss?`<p style="color:#ff8fa6;font-weight:700">Hand-picked for you by ${R.bossBy}.</p>`:''}<p class=sub>Survive this High Roller shift to claim a boss reward.</p><button class="btn go big" id=bb data-def>Bring it on</button>`,b=>{b.querySelector('#bb').onclick=closeModal})}

/* ---------- shop ---------- */
function openShop(){
  const S=R.shop, tk=(kind,i)=>R.taken[HE.takenKey(R,kind,i)], own=k=>R.vs&&R.relics.some(r=>r.k==k);
  const pr=(p,kind,i,k)=>tk(kind,i)?`<div class="price no">TAKEN by ${HE.VS&&HE.VS.rname||'rival'}</div>`:kind=='rels'&&own(k)&&!S[kind][i].sold?`<div class="price no">OWNED</div>`:`<div class="price ${R.money<p?'no':''}">${$m(p)}</div>`;
  const cl=(it,kind,i)=>it.sold||tk(kind,i)?'sold':'';
  openModal(`<div class="rsign shop">The Shop<small>open all night</small></div><div class=till><span>Savings</span><b>${$m(R.money)}</b><span>Next rent</span><b class=dim>${$m(HE.rent(R))}</b><em>earned during the Shift</em></div>
   <div class="cards shop shelf">${S.rels.map((it,i)=>relCard(it.k,`data-buy="rels:${i}"`,cl(it,'rels',i))+pr(it.p,'rels',i,it.k)+'</div>').join('')}${S.forts.map((it,i)=>`<div class="card ${cl(it,'forts',i)}" style="--rc:${HE.FORT[it.k].vs?'#ff4d6d':'#e8c66a'}" data-buy="forts:${i}"><div class=rar style="color:${HE.FORT[it.k].vs?'#ff6b86':'var(--gold)'}">${HE.FORT[it.k].vs?'Sabotage':'Fortune cookie'}</div><div class=em>${HE.FORT[it.k].e}</div><div class=nm>${HE.FORT[it.k].n}</div><div class=desc>${HE.FORT[it.k].d}</div>${HE.Readout?HE.Readout.card('fort',it.k):''}${pr(it.p,'forts',i)}</div>`).join('')}${(S.acts||[]).map((it,i)=>`<div class="card ${cl(it,'acts',i)}" style="--rc:#7ff0ff" data-buy="acts:${i}"><div class=rar style="color:var(--cyan)">Active · replaces ${R.active?HE.ACT[R.active.k].e:'—'}</div><div class=em>${HE.ACT[it.k].e}</div><div class=nm>${HE.ACT[it.k].n}</div><div class=desc>${HE.ACT[it.k].d} <i>Charges in ${HE.ACT[it.k].ch} spins.</i></div>${HE.Readout?HE.Readout.card('act',it.k):''}${pr(it.p,'acts',i)}</div>`).join('')}${(S.chips||[]).map((it,i)=>`<div class="card chipcard ${cl(it,'chips',i)}" style="--rc:#ffd75e" data-buy="chips:${i}"><div class=rar style="color:var(--gold)">Chip</div><div class=em>${HE.CHIP[it.k].e}</div><div class=nm>${HE.CHIP[it.k].n}</div><div class=desc>${HE.CHIP[it.k].d}</div>${HE.Readout?HE.Readout.card('chip',it.k):''}${pr(it.p,'chips',i)}</div>`).join('')}</div>
   <div class="cards shop shelf">${S.syms.map((it,i)=>symCard(it.k,`data-buy="syms:${i}"`,cl(it,'syms',i))+(it.focus?'<div class=rig-label>Focus · 20% off</div>':'')+pr(it.p,'syms',i)+'</div>').join('')}</div>
   <div class=row><button class=btn id=rmv ${R.money<HE.removePrice(R)?'disabled':''}>✂️ Cut a symbol · ${$m(HE.removePrice(R))}</button><button class=btn id=rrl ${R.money<HE.rerollPrice(R)?'disabled':''}>🔄 Restock · ${$m(HE.rerollPrice(R))}</button><button class="btn go" id=lv data-def>Step outside ▸</button></div>
   ${R.relics.length?`<div class=row style="margin-top:12px"><span class=lbl style="display:inline">Pawn counter</span>${R.relics.map((rel,i)=>`<button class="btn sm" data-sell="${i}" data-tip="rel:${rel.k}:${i}">${HE.REL[rel.k].e} ${$m(HE.relSell(R,i))}</button>`).join('')}</div>`:''}`,b=>{
    b.querySelectorAll('[data-buy]').forEach(el=>el.onclick=()=>{const [kind,i]=el.dataset.buy.split(':');const key=HE.takenKey(R,kind,+i);const r=HE.buy(R,kind,+i);
      if(r===true){A.play('buy');G.dropCoins(4,G.L.cx,G.L.plateY);if(HE.VS&&HE.VS.active)HE.VS.onBuy(key);openShop()}else if(r=='taken'){A.play('error');toast('Your rival already grabbed that one.','#ff6b86')}else if(r=='owned'){A.play('error');toast('You already own that relic.','#ff6b86')}else if(r=='full'){A.play('error');toast(kind=='rels'?'Relic bar is full. Sell one below.':kind=='chips'?'Chip slots are full. Play one first.':'Fortune slots are full.','#ff6b86')}else{A.play('error');el.animate([{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'none'}],{duration:220})}});
    b.querySelector('#rrl').onclick=()=>{if(HE.buy(R,'reroll')){A.play('dice');openShop()}else A.play('error')};
    b.querySelector('#rmv').onclick=()=>{if(R.money<HE.removePrice(R)){A.play('error');return}bagPicker('Cut which symbol?',u=>{if(HE.removeSym(R,u)){A.play('destroy');G.bump(.2)}openShop()},openShop,s=>!HE.SYM[s.k].noRemove,'Back to the counter','','shop')};
    b.querySelectorAll('[data-sell]').forEach(el=>el.onclick=()=>{HE.sellRelic(R,+el.dataset.sell);A.play('buy');openShop()});
    b.querySelector('#lv').onclick=leave;
  },'shop');
}
UI.openShop=openShop;

/* ---------- event / vault / chapel ---------- */
function openEvent(){
  const E=HE.EVENTS[R.event];const o=HE.eventOpts(R);
  openModal(`<div class="rsign alley"><span>${E.e}</span></div><h2>${E.n}</h2><p class="evtext host">${E.d}</p><div class=opts>${o.map((x,i)=>`<button class=btn data-o="${i}" ${x.ok===false?'disabled':''}>${x.t}</button>`).join('')}</div>`,b=>{
    b.querySelectorAll('[data-o]').forEach(el=>el.onclick=()=>{const msg=HE.eventChoose(R,+el.dataset.o);A.play('open');renderHUD();
      openModal(`<div class="rsign alley"><span>${E.e}</span></div><h2>${E.n}</h2><p class="evtext host">${msg}</p><button class="btn go big" id=ct data-def>Back to the floor ▸</button>`,b2=>b2.querySelector('#ct').onclick=leave,'alley')});
  },'alley');
}
function openVault(){
  const k=R.vaultRel;
  openModal(`<div class="rsign vault">The Vault</div><p class="evtext host">One deposit box, already unlocked. What's inside is yours to take. The House will notice.</p>
   <div class="cards pedestal">${k?relCard(k)+'</div>':'<p>The vault is empty.</p>'}</div><div class=stencil>⚠ Take it and next shift's rent becomes ${$m(HE.rentAt({...R,rentMul:{...R.rentMul,[R.shift]:1.5}},R.shift))}</div><div id=vmsg></div><div class=row><button class="btn go" id=vt ${k?'':'disabled'}>Take it</button><button class=btn id=vl data-def>Shut the vault</button></div>`,b=>{
    b.querySelector('#vt').onclick=()=>{const r=HE.vaultTake(R);if(r=='full'){b.querySelector('#vmsg').innerHTML=`<p style="color:var(--red)">Relic bar full. Sell one:</p><div class=row>${R.relics.map((rel,i)=>`<button class="btn sm" data-sell="${i}">${HE.REL[rel.k].e} Sell ${$m(HE.relSell(R,i))}</button>`).join('')}</div>`;
      b.querySelectorAll('[data-sell]').forEach(s=>s.onclick=()=>{HE.sellRelic(R,+s.dataset.sell);A.play('buy');openVault()});return}A.play('buy');leave()};
    b.querySelector('#vl').onclick=leave;
  },'vault');
}
function openChapel(){
  const pacts=R.pacts.length&&R.chapelLeft==2?`<div class=sect style="color:#ff8fa6">Or break a Pact (uses up your visit)</div><div class=row>${R.pacts.map((k,i)=>`<button class="btn sm pink" data-bp="${i}" data-tip="pact:${k}">${HE.PACT[k].e} Break ${HE.PACT[k].n}</button>`).join('')}</div>`:'';
  bagPicker(`The Chapel · remove up to ${R.chapelLeft} more`,u=>{HE.removeSym(R,u,true);R.chapelLeft--;A.play('destroy');if(R.chapelLeft>0)openChapel();else leave()},leave,s=>!HE.SYM[s.k].noRemove,'Leave in peace',pacts,'chapel',
    `<div class="rsign chapel">The Chapel</div><p class="evtext host">Lay down what weighs on your bag. The light takes up to <b>${R.chapelLeft}</b> more, free of charge.</p>`);
  mbox.querySelectorAll('[data-bp]').forEach(el=>el.onclick=()=>{const k=R.pacts[+el.dataset.bp];if(HE.breakPact(R,+el.dataset.bp)){A.fanfare();G.flashScreen('#fff',.5);toast(`🕊️ ${HE.PACT[k].n} is broken.`,'#7dffb2');leave()}});
}

/* ---------- bag viewer + pickers ---------- */
function bagHTML(filter,clickable){
  const L=R.bag.slice().sort((a,b)=>HE.SYM[a.k].tags[0].localeCompare(HE.SYM[b.k].tags[0])||a.k.localeCompare(b.k));
  return `<div class=baggrid>${L.map(s=>{const d=HE.SYM[s.k],ok=!filter||filter(s);return `<div class=bsym style="--rc:${rc(d.r)};${ok?'':'opacity:.3;pointer-events:none'}" ${clickable&&ok?`data-u="${s.u}"`:''} data-tip="sym:${s.k}:${s.u}">${d.e}${s.g?`<span class=g>+${fmt(s.g)}</span>`:''}${s.e?`<span class=e style="background:${HE.ENH[s.e].c}"></span>`:''}</div>`}).join('')}</div>`;
}
function tagSummary(){const cnt={};R.bag.forEach(s=>HE.SYM[s.k].tags.forEach(t=>cnt[t]=(cnt[t]||0)+1));return Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([t,n])=>`<span style="color:${HE.TAGCOL[t]};font-weight:700;margin:0 6px">${t} ${n}</span>`).join('')}
function openBag(){if(!R)return;openModal(`<h2>Your Bag</h2><p class=sub>${R.bag.length} symbols. Every spin deals ${R.cols*R.rows} of them at random.</p><div>${tagSummary()}</div>${bagHTML()}<button class="btn go" id=cb data-def>Close</button>`,b=>b.querySelector('#cb').onclick=closeModal)}
function bagPicker(title,onPick,onCancel,filter,cancelLabel='Cancel',extra='',room,head){
  openModal(`${head||`<h2 style="font-size:28px">${title}</h2><p class=sub>Click a symbol.</p>`}${bagHTML(filter,true)}${extra}<button class=btn id=cx data-def>${cancelLabel}</button>`,b=>{
    b.querySelectorAll('[data-u]').forEach(el=>el.onclick=()=>onPick(+el.dataset.u));b.querySelector('#cx').onclick=onCancel||closeModal},room);
}

/* ---------- active + fortunes ---------- */
function useActive(){
  if(!R||UI.busy||R.phase=='scoring')return;const a=R.active;if(!a)return;const d=HE.ACT[a.k];
  if(a.ch<d.ch){toast(`${d.e} ${d.n} charges as you spin (${a.ch}/${d.ch}).`);A.play('error');return}
  if(d.when=='decide'&&R.phase!='decide'){toast('Use it after the reels land, before paying out.');A.play('error');return}
  if(d.when=='idle'&&R.phase!='idle'){toast('Use it between spins.');A.play('error');return}
  if(d.tgt){UI.targeting=d.tgt;toast(d.tgt=='col'?'Choose a reel to re-spin.':'Choose a symbol on the board.');renderHUD();return}
  if(HE.useActive(R,{})){A.play('open');afterActive(null)}
}
function afterActive(t){
  UI.targeting=null;syncDisp();
  if(t&&t.c!=null){for(let r=0;r<R.rows;r++)G.cellState(t.c,r).pulse=1}
  if(t&&t.r!=null){const p=G.cellXY(t.c,t.r);G.spark(p.x,p.y,20,'#7ff0ff',260,.6,3)}
  renderHUD();
}
function useFort(i){
  if(!R||UI.busy||R.phase=='scoring')return;const k=R.forts[i];const F=HE.FORT[k];
  if(F.pick=='bag'){bagPicker(`${F.e} ${F.n}: ${F.d}`,u=>{if(HE.useFort(R,i,u)){A.play('xform');toast(`${F.e} ${F.n} used.`)}else A.play('error');closeModal();saveRun()},null,s=>k!='purge'||!HE.SYM[s.k].noRemove);return}
  if(F.pick=='pat'){openModal(`<h2>${F.e} Paytable</h2><p class=sub>Level up which Pattern?</p><div class=opts>${HE.PAT.map(p=>`<button class=btn data-p="${p.k}">${p.n} (${p.x?'×':'+'}${HE.patVal(R,p.k)} → ${p.x?'×':'+'}${HE.patVal(R,p.k)+p.inc})</button>`).join('')}</div>`,b=>b.querySelectorAll('[data-p]').forEach(el=>el.onclick=()=>{HE.useFort(R,i,el.dataset.p);A.play('open');closeModal();saveRun()}));return}
  R.lastMsg=null;if(HE.useFort(R,i)){A.play('buy');toast(R.lastMsg||`${F.e} ${F.n} used.`,R.lastMsg?'#ffd75e':null);syncDisp();renderHUD();saveRun()}else A.play('error');
}

/* ---------- relic popover (reorder / sell) ---------- */
const relpop=$('#relpop');
function relicPop(i,el){
  if(UI.busy||R.phase=='scoring')return;tip.hidden=true;const b=el.getBoundingClientRect();
  relpop.innerHTML=`${G.L.compact?'<div>'+tipFor('rel',R.relics[i].k,R.relics[i])+'</div>':''}<button class="btn sm" data-m="-1">◀</button><button class="btn sm pink" data-s>Sell ${$m(HE.relSell(R,i))}</button><button class="btn sm" data-m="1">▶</button>`;
  relpop.hidden=false;relpop.style.left=clamp(b.left+b.width/2-relpop.offsetWidth/2,8,innerWidth-relpop.offsetWidth-8)+'px';relpop.style.top=clamp(b.bottom+10,8,innerHeight-relpop.offsetHeight-8)+'px';
  relpop.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{HE.moveRelic(R,i,i+ +x.dataset.m);relpop.hidden=true;renderHUD();saveRun()});
  relpop.querySelector('[data-s]').onclick=()=>{HE.sellRelic(R,i);A.play('buy');relpop.hidden=true;renderHUD();saveRun()};
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#relpop')&&!e.target.closest('.relic'))relpop.hidden=true});

/* ---------- input ---------- */
$('#audit-move').onclick=()=>{
      if(UI.busy||!HE.moveAudit(R))return;
      A.play('tick');renderHUD();saveRun();
    };
$('#spinbtn').onclick=()=>{A.init();if(!R)return;if(G.reel){G.slam();return}if(R.phase=='idle')UI.spin();else if(R.phase=='decide')UI.payout();else if(PB)PB.ff=8};
const panelToggles=[$('#table-toggle'),$('#gear-toggle')];
function closeSheets(){
  for(const button of panelToggles){
    document.getElementById(button.getAttribute('aria-controls')).classList.remove('open');
    button.setAttribute('aria-expanded','false');
  }
  $('#sheet-shade').classList.remove('open');tip.hidden=true;
}
for(const button of panelToggles){
  button.onclick=()=>{
    const panel=document.getElementById(button.getAttribute('aria-controls'));
    closeSheets();panel.classList.add('open');panel.scrollTop=0;
    button.setAttribute('aria-expanded','true');$('#sheet-shade').classList.add('open');
    panel.querySelector('.sheet-close').focus({preventScroll:true});
  };
}
$$('.sheet-close').forEach(b=>b.onclick=closeSheets);
$('#sheet-shade').onclick=closeSheets;
$('#rig-action').onclick=openRigAction;
$('#bagbtn').onclick=openBag;
$('#speedbtn').onclick=()=>{UI.speed=UI.speed==1?2:UI.speed==2?4:1;M.set.speed=UI.speed;HE.saveMeta();renderHUD()};
$('#sndbtn').onclick=()=>{A.init();const on=!(A.on&&A.musOn);A.on=on;A.musOn=on;$('#sndbtn').textContent=on?'Sound':'Muted';};
$('#quitbtn').onclick=()=>{
  if(UI.busy){toast('Finish this spin first.');return}
  if(HE.VS.active){if(!confirm('Leave this match and forfeit to your rival?'))return;HE.VS.leave()}
  saveRun();closeSheets();HE.Meta.title();
};
$('#relicbar').addEventListener('click',e=>{const el=e.target.closest('.relic');if(el&&el.dataset.i!=null)relicPop(+el.dataset.i,el)});
$('#rightpanel').addEventListener('click',e=>{
  if(e.target.closest('#act')){useActive();if(UI.targeting)closeSheets()}
  const f=e.target.closest('.fort[data-f]');if(f)useFort(+f.dataset.f);
  const c=e.target.closest('.chip[data-c]');if(c&&R&&!UI.busy){const k=R.chips[+c.dataset.c];
    if(R.chipOn){toast('One chip per spin. You already have one on the table.');A.play('error');return}
    if(R.phase!='idle'){toast('Place chips between spins, before you hit Spin.');A.play('error');return}
    if(HE.useChip(R,+c.dataset.c)){A.play('dice');G.bump(.15);toast(`${HE.CHIP[k].e} ${HE.CHIP[k].n} is on the table. Spin!`,'#ffd75e');renderHUD();saveRun()}}});
$('#cv').addEventListener('click',e=>{
  if(!R)return;A.init();
  if(UI.targeting){const cell=G.cellAt(e.clientX,e.clientY);if(!cell){UI.targeting=null;renderHUD();return}
    const t=UI.targeting=='col'?{c:cell.c}:{c:cell.c,r:cell.r};if(HE.useActive(R,t)){A.play('open');afterActive(t)}else{A.play('error');toast('Can\'t target that.')}return}
  const c=hitCtrl(e.clientX,e.clientY);
  if(!c){
    const cell=G.cellAt(e.clientX,e.clientY),s=cell&&G.disp?.[cell.c]?.[cell.r];
    if(G.L.compact&&s&&!G.reel&&!(R.boss=='blackout'&&R.phase=='decide'))showTip(tipFor('sym',s.k,s),e.clientX,e.clientY);
    return;
  }
  if(c.kind=='nudge'){if(HE.nudge(R,c.c,c.dir)){A.play('tick');A.play('stop',c.c);syncDisp();G.nudgeAnim(c.c,c.dir);for(let r=0;r<R.rows;r++)G.cellState(c.c,r).pulse=.6;renderHUD()}}
  if(c.kind=='hold'){if(HE.toggleHold(R,c.c)){A.play('click');G.lane(c.c,R.held.includes(c.c)?'#27e3ff':'#ffffff',.4);renderHUD()}else{A.play('error');toast(R.rigcraft?.c===c.c&&R.rigcraft.pin?'Release the Brake pin before holding this whole reel.':'No Holds left this Shift.')}}
});
addEventListener('keydown',e=>{
  if(e.repeat||!$('#title').hidden)return;
  if($('#sheet-shade').classList.contains('open')){
    if(e.code==='Escape'){e.preventDefault();closeSheets()}
    return;
  }
  if(!modal.hidden&&e.target?.closest?.('.rig-form,.rig-fieldset,[data-rig-row],[id^=rig-]'))return;
  if(e.code=='Space'||e.code=='Enter'){e.preventDefault();A.init();
    if(!modal.hidden){const d=mbox.querySelector('[data-def]');if(d&&!d.disabled)d.click();return}
    if(!R)return;if(G.reel){G.slam();return}if(R.phase=='idle')UI.spin();else if(R.phase=='decide')UI.payout();else if(PB)PB.ff=8;return}
  if(e.code=='Escape'){closeSheets();if(UI.targeting){UI.targeting=null;renderHUD()}else if(!modal.hidden&&mbox.querySelector('#cb'))closeModal();relpop.hidden=true}
  if(e.code=='KeyB'&&modal.hidden&&R)openBag();
  if(e.code=='KeyA'&&modal.hidden&&R)useActive();
});

/* ---------- run lifecycle ---------- */
UI.startRun=function(run){
  R=HE.run=HE.fixRun(run);$('#mev').hidden=true;$('#title').hidden=true;$('#hud').hidden=false;G.showMachine=true;moneyShown=R.money;$('#money').textContent=$m(R.money);
  R.relics.forEach(r=>seen('rel',r.k));R.bag.forEach(s=>seen('sym',s.k));
  resetCells();syncDisp();G.layout();renderHUD();
  if(R.mev)showMev(false);
  if(R.phase=='pick')openPick();else if(R.phase=='rent')openRent();else if(R.phase=='doors')openDoors();else if(R.phase=='bossreward')openBossReward();
  else if(['shop','event','vault','chapel','eventdone','crossroads'].includes(R.phase)){if(R.phase=='eventdone')leave();else openRoom()}
  else if(R.phase=='scoring'){R.phase='decide'}
  else if(R.phase=='idle'&&R.spin==0&&R.boss)bossIntro();
};
UI.newRun=function(mk,stake,daily,options={}){
  const seed=daily?(()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()})():(options.seed??((Math.random()*2**31)|0));
  const run=HE.newRun(daily?{unl:HE.allUnlocked(),daily:true}:{...M,kit:options.kit,favor:options.seed==null?M.favor:0},mk,stake,seed);if(!daily&&options.seed==null&&M.favor){M.favor=0;HE.saveMeta();setTimeout(()=>toast('🎩 House Favor: you start with a bonus relic!','#ffd75e'),600)}
  run.daily=!!daily;M.runs++;HE.saveMeta();A.init();UI.startRun(run);saveRun();
  setTimeout(()=>{if(HE.run===run)toast(G.L.compact?'Tap Spin to deal. Tap a symbol to inspect it.':'Press <b>Space</b> to spin. Hover anything to learn what it does.')},400);
};
function endRun(won){
  const tok=HE.tokensFor(R,won);M.tokens+=tok;M.best=Math.max(M.best,R.stats.best);if(won)M.wins++;
  let stakeMsg='';if(won&&R.stake>=M.maxStake&&M.maxStake<5){M.maxStake=R.stake+1;stakeMsg=`<p style="color:#7dffb2;font-weight:700">New stake unlocked: ${HE.Meta.STAKES[M.maxStake].n}</p>`}
  checkAch(null);HE.saveMeta();clearRun();
  if(won){G.confetti(260);A.fanfare();G.flashScreen('#fff',.5)}
  const st=R.stats;
  const tags={};R.bag.forEach(q=>HE.SYM[q.k].tags.forEach(t=>{tags[t]=(tags[t]||0)+1}));
  const leading=Object.entries(tags).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([tag,n])=>tag+' '+n).join(' · ');
  const results=(R.shiftLedger||[]).map(o=>`<li>Shift ${o.shift+1}: <b>${$m(o.earned)}</b> / ${$m(o.rent)} rent${o.peak?', best spin '+$m(o.peak):''}${o.credit?' · credits '+$m(o.credit):''}</li>`).join('');
  openModal(`<div style="font-size:76px">${won?'🏆':'💸'}</div><h2 style="${won?'':'color:#ff6b86'}">${won?'You Broke the Bank':'BUSTED'}</h2><p class=sub>${won?'The House never saw it coming.':`The Collector takes everything. You made it to ${R.endless?'Endless ':''}Casino ${ROMAN[Math.floor(R.shift/3)]||Math.floor(R.shift/3)+1}, Shift ${R.shift%3+1}.`}</p>
   <div class=statgrid><div><span class=lbl>Shifts cleared</span><b>${st.shiftsCleared}</b></div><div><span class=lbl>Best spin</span><b>${$m(st.best)}</b></div><div><span class=lbl>Best Mult</span><b>×${fmt(st.bestM)}</b></div>
    <div><span class=lbl>Spins</span><b>${st.spins}</b></div><div><span class=lbl>Destroyed</span><b>${st.destroyed}</b></div><div><span class=lbl>Eaten</span><b>${st.eaten}</b></div></div>
   <section class="deco" style="padding:14px;margin:16px auto;text-align:left">
    <span class=lbl>Run ledger</span><p>${HE.MACH[R.mk].n} · ${HE.KITS[R.kit]?.n||'Open Draft'} · Seed <b>${R.seed}</b></p>
    <p>Final bag: ${R.bag.length} symbols${leading?' · '+leading:''}<br>Relics: ${R.relics.map(r=>HE.REL[r.k].e+' '+HE.REL[r.k].n).join(', ')||'None'}</p>
    <p>Temporary blasts: ${st.temporaryBlasts||0} · Biggest spin’s share of a shift: ${Math.round((st.largestShiftShare||0)*100)}%</p>
    ${results?'<details><summary>Shift-by-shift earnings</summary><ol>'+results+'</ol></details>':''}</section>
   <p style="font-size:20px">Lucky Tokens earned: <span class=tok>+${tok} 🍀</span></p>${stakeMsg}${R.daily&&HE.VS?HE.VS.duelEnd(R,won):''}
   <div class=row>${won&&!R.daily?'<button class="btn pink" id=endless>Keep going (Endless)</button>':''}${R.daily||R.vs?'':'<button class="btn" id=replaySeed>Replay setup</button>'}<button class="btn" id=br>The Back Room</button><button class="btn go big" id=again data-def>New Run</button></div>`,b=>{
    const en=b.querySelector('#endless');if(en)en.onclick=()=>{HE.goEndless(R);closeModal();saveRun();openDoors()};
    b.querySelector('#br').onclick=()=>{closeModal();exitRun();HE.Meta.backroom()};
    const rp=b.querySelector('#replaySeed');if(rp)rp.onclick=()=>{HE.Meta.replaySetup(R);closeModal();exitRun();HE.Meta.newRunScreen()};
    b.querySelector('#again').onclick=()=>{closeModal();exitRun();HE.Meta.newRunScreen()};
  });
  R.ended=true;
}
function exitRun(){if(A.whirStop)A.whirStop(true);$('#mev').hidden=true;closeSheets();relpop.hidden=true;UI.targeting=null;R=HE.run=null;G.disp=null;$('#hud').hidden=true;G.showMachine=false;$('#bigpay').hidden=true}
UI.exitRun=exitRun;

/* ---------- main loop ---------- */
let last=performance.now();
// lite mode: if frames run slow for a second, trim the heaviest effects; restore when smooth again
let ftAvg=1/60,slowFor=0,fastFor=0,lastDraw=-Infinity;
function frame(now){const wasLite=!!G.lite,raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;
  if(raw<.5){ftAvg+=(raw-ftAvg)*.08;if(ftAvg>.026){slowFor+=raw;fastFor=0;if(slowFor>1&&!G.lite)G.lite=true}else if(ftAvg<.018){fastFor+=raw;slowFor=0;if(fastFor>6&&G.lite)G.lite=false}}
  if(!R)G.heatT=.12+.12*Math.sin(G.t*.4);
  if(G.phone&&wasLite!==!!G.lite)G.resize();
  A.tick(dt);G.update(dt);UI.update(dt);
  const minDrawGap=G.phone&&(!R||!modal.hidden)?1000/24-1:0;
  if(now-lastDraw>=minDrawGap){G.draw();lastDraw=now}
  requestAnimationFrame(frame)}
UI.boot=function(){G.init($('#cv'));A.setVol(M.set.sfx,M.set.mus);requestAnimationFrame(frame);HE.Meta.title()};
})();
