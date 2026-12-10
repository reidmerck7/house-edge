/* HOUSE EDGE — title, new run, and the Back Room (unlocks, machines, achievements, almanac, roulette, dice) */
(function(){
const HE=globalThis.HE, G=HE.G, A=HE.Audio, UI=HE.UI, $=s=>document.querySelector(s);
const MT=HE.Meta={};const M=HE.meta;const T=$('#title');const fmt=HE.fmt;
MT.STAKES=[{n:'Penny Slots',d:'The standard game.'},{n:'Nickel Slots',d:'Rent +15%.'},{n:'Dime Slots',d:'Rent +30%. One fewer Nudge per shift.'},
  {n:'Quarter Slots',d:'Rent +45%, one fewer Nudge, start with $5 less. A House Seal puts Junk on a marked reel on the first spin of each shift.'},{n:'Dollar Slots',d:'Rent +60%, one fewer Nudge, start with $5 less, shops +20%. The first spin of each shift has a House Seal.'},{n:'High Limit',d:'Rent +75%, one fewer Nudge, start with $5 less, shops +20%. Both opening spins of each shift have a House Seal.'}];
const tok=()=>`<span class=tok>${M.tokens} 🍀</span>`;
// re-rendering the same screen (picking a machine, stake, kit...) keeps the scroll position instead of jumping to the top
let roomKeyIndex=0;
function screen(html,bind){T.hidden=false;$('#hud').hidden=true;roomKeyIndex=0;
  const key=(html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)||[])[1]||html.slice(0,80),m0=T.querySelector('.mbox');
  const keep=T.dataset.k===key?[T.scrollTop,m0?m0.scrollTop:0,scrollX,scrollY]:null;
  T.innerHTML=html;T.dataset.k=key;if(bind)bind(T);
  if(keep){T.scrollTop=keep[0];const m=T.querySelector('.mbox');if(m)m.scrollTop=keep[1];scrollTo(keep[2],keep[3])}}
const click=()=>{A.init();A.play('click')};

/* ---------- title ---------- */
MT.title=function(){
  UI.exitRun&&UI.exitRun();
  const saved=HE.loadRun();
  screen(`<div class="home-menu">
    <div class=logo>House Edge <span class=game-version>0.5.0</span></div><div class=tagline>Rig the machine · Beat the house</div>
    <div class=tmenu>
      ${saved?`<button class="btn go big" id=cont>Continue Run · ${HE.MACH[saved.mk].e} Casino ${['I','II','III'][Math.floor(saved.shift/3)]||'∞'} · $${fmt(saved.money)}</button>`:''}
      <button class="btn ${saved?'':'go'} big" id=nr>New Run</button>
      <button class="btn pink" id=vsb>⚔️ Versus</button>
      <button class=btn id=br>The Back Room ${tok()}</button>
      <button class=btn id=how>How to Play</button>
      <button class=btn id=set>Settings</button>
    </div>
    <p class=sub style="margin-top:26px">Runs ${M.runs} · Wins ${M.wins} · Best spin $${fmt(M.best)}</p></div>`,t=>{
    if(saved)t.querySelector('#cont').onclick=()=>{click();UI.startRun(saved)};
    t.querySelector('#nr').onclick=()=>{click();if(saved&&!confirm('Start a new run? Your current run will be abandoned.'))return;MT.newRunScreen()};
    t.querySelector('#br').onclick=()=>{click();MT.backroom()};
    t.querySelector('#vsb').onclick=()=>{click();HE.VS.lobby()};
    t.querySelector('#how').onclick=()=>{click();MT.how()};
    t.querySelector('#set').onclick=()=>{click();MT.settings()};
  });
};

/* ---------- new run ---------- */
let pickM='classic',pickS=0,pickKit='open',pickSeed='';
MT.replaySetup=R=>{pickM=R.mk;pickS=R.stake;pickKit=R.kit||'open';pickSeed=String(R.seed)};
MT.newRunScreen=function(){
  if(!M.mach.includes(pickM))pickM='classic';pickS=Math.min(pickS,M.maxStake);
  screen(`<div class="mbox deco" style="max-width:1000px"><h2>Choose Your Machine</h2><p class=sub>Each machine is a different way to play. Unlock more in the Back Room.</p>
   <div class=cards>${Object.entries(HE.MACH).map(([k,m])=>{const own=M.mach.includes(k);return `<div class="card ${own?'':'dis'}" style="--rc:${k==pickM?'#7ff0ff':'#e8c66a'};${k==pickM?'transform:translateY(-6px)':''}" data-m="${k}"><div class=em>${m.e}</div><div class=nm>${m.n}</div><div class=tags>${m.cols}×${m.rows} reels</div><div class=desc>${m.d}</div><div class=desc style="font-size:22px;letter-spacing:2px">${m.bag.map(b=>HE.SYM[b].e).join('')}</div>${own?'':`<div class=price>🔒 ${m.cost} 🍀</div>`}</div>`}).join('')}</div>
   ${pickM=='classic'?`<div class=sect>Starter package</div><div class=row>${Object.entries(HE.KITS).map(([k,o])=>`<button class="btn sm ${k==pickKit?'go':''}" aria-pressed="${k==pickKit}" data-kit="${k}">${o.n}</button>`).join('')}</div><p class=sub>${HE.KITS[pickKit].d}</p>`:''}
   <div class=sect>Stake</div><div class=row>${MT.STAKES.map((s,i)=>`<button class="btn sm ${i==pickS?'go':''}" data-s="${i}" ${i>M.maxStake?'disabled':''} title="${s.d}">${i>M.maxStake?'🔒 ':''}${s.n}</button>`).join('')}</div>
   <p class=sub style="margin-top:8px">${MT.STAKES[pickS].d} Win a run to unlock the next stake.</p>
   <div class=row style="margin-top:8px"><label class=lbl for="he-run-seed">Seed (optional)</label><input id="he-run-seed" class="btn sm" type="text" inputmode="numeric" autocomplete="off" placeholder="Random" aria-describedby="he-seed-note" maxlength="10" value="${pickSeed}"></div><p id="he-seed-note" class=sub>Same seed, setup and unlock pool give the same starting run. No House Favor on a replay.</p>
   ${M.favor?'<p style="color:#ffd75e;font-weight:700">🎩 House Favor active: you\'ll start with a bonus relic.</p>':''}
   <div class=row style="margin-top:14px"><button class=btn id=bk>Back</button><button class=btn id=daily title="Same seed for everyone today. Classic machine, Penny Slots.">Daily Run</button><button class="btn go big" id=go>Start Run</button></div></div>`,t=>{
    t.querySelectorAll('[data-m]').forEach(el=>el.onclick=()=>{const k=el.dataset.m;if(!M.mach.includes(k)){A.play('error');UI.toast(`Unlock ${HE.MACH[k].n} in the Back Room.`);return}click();pickM=k;MT.newRunScreen()});
    t.querySelectorAll('[data-s]').forEach(el=>el.onclick=()=>{click();pickS=+el.dataset.s;MT.newRunScreen()});
    t.querySelector('#bk').onclick=()=>{click();MT.title()};
    const seedInput=t.querySelector('#he-run-seed');
    seedInput.oninput=()=>{pickSeed=seedInput.value.replace(/[^0-9]/g,'').slice(0,10);seedInput.value=pickSeed};
    t.querySelectorAll('[data-kit]').forEach(el=>el.onclick=()=>{pickKit=el.dataset.kit;click();MT.newRunScreen()});
    t.querySelector('#go').onclick=()=>{if(pickSeed&&Number(pickSeed)>2147483647){UI.toast('Seed must be 0 to 2147483647.');return}A.init();A.play('open');UI.newRun(pickM,pickS,false,{kit:pickKit,seed:pickSeed?Number(pickSeed):null})};
    t.querySelector('#daily').onclick=()=>{A.init();A.play('open');UI.newRun('classic',0,true)};
  });
};

/* ---------- how to play ---------- */
MT.how=function(){
  screen(`<div class="mbox deco" style="max-width:760px;text-align:left"><h2 style="text-align:center">How to Play</h2>
   <p><b class=gold>Spin.</b> Every spin deals symbols from your <b>Bag</b> onto the reels. Each symbol scores coins, and many do something extra: grow, eat neighbours, explode, retrigger.</p>
   <p><b class=gold>Coins × Mult.</b> Symbols add coins. <b>Patterns</b> (lines, columns, diagonals, V, corners, checkerboard, full house) made of symbols that share a <b>tag</b> add Mult. Relics fire last, left to right, so their order matters. Your payout is Coins × Mult.</p>
   <p><b class=gold>Jackpot Line.</b> Five or more consecutive symbols in one row must share a tag. A Wild can fill a gap. Scoring effects like eating and blasts resolve before the line pays.</p>
   <p><b class=gold>Decide.</b> After the reels land you can <b>Nudge</b> a reel up or down, or fire your <b>Active</b> item, then hit Pay Out. Between spins you can <b>Hold</b> a reel so it stays for the next spin.</p>
   <p><b class=gold>Build.</b> After every spin, add one of three symbols to your Bag, or skip it to keep your Bag lean and earn a reroll. Between shifts, pick a room. In a solo run, after the first shift in each Casino, scout the boss and choose a route that changes rent or tools for the next two shifts.</p>
   <p><b class=gold>Push your luck.</b> <b>Chips</b> are wagers: click one between spins to put it on the table, and it pays off (or blows up) on that spin. <b>Pacts</b> from the Crossroads door are huge, permanent, and always cost you something. About one spin in eight the machine throws a <b>Machine Event</b>: a Hot Machine, a Power Surge... or Termites.</p>
   <p><b class=gold>Pay rent.</b> Every 7 spins the Collector takes rent out of <b>tonight's take</b>: what you earned during that Shift. Savings are for shopping. Fall short and you can dip into savings at 3× the shortfall, once per Casino. Rent roughly doubles every shift. Every third shift is a High Roller boss with a nasty rule. Beat three Casinos to win.</p>
   <p><b class=gold>Bust, and rise again.</b> When you can't pay, the run ends, but you keep the Lucky Tokens you earned. Spend them in the Back Room on new symbols, relics and machines, or gamble them at the roulette wheel and the dice table.</p>
   <p class=sub>On a phone, tap the arrows to nudge a reel and Hold to keep it. Tap a symbol to inspect it. Open Gear &amp; bag for items. Press and hold an item to read its effect.</p>
   <p class=sub>Keys: <b>Space</b> spin / pay out / skip · <b>B</b> bag · <b>A</b> active · <b>Esc</b> cancel</p>
   <div style="text-align:center"><button class="btn go" id=bk>Got it</button></div></div>`,t=>t.querySelector('#bk').onclick=()=>{click();MT.title()});
};
MT.settings=function(){
  const S=M.set;
  screen(`<div class="mbox deco" style="max-width:520px"><h2>Settings</h2>
   <p><span class=lbl>Sound effects</span><input type=range id=sfx min=0 max=1 step=.05 value="${S.sfx}" style="width:260px"></p>
   <p><span class=lbl>Music</span><input type=range id=mus min=0 max=1 step=.05 value="${S.mus}" style="width:260px"></p>
   <p><label><input type=checkbox id=ap ${S.autopay?'checked':''}> Auto pay out (skip the decision step after every spin)</label></p>
   <p><span class=lbl>Scoring speed</span><span class=row>${[1,2,4].map(s=>`<button class="btn sm ${UI.speed==s?'go':''}" data-sp="${s}">${s}×</button>`).join('')}</span></p>
   <div class=row style="margin-top:16px"><button class=btn id=wipe>Reset all progress</button><button class="btn go" id=bk>Done</button></div></div>`,t=>{
    const up=()=>{S.sfx=+t.querySelector('#sfx').value;S.mus=+t.querySelector('#mus').value;S.autopay=t.querySelector('#ap').checked;A.setVol(S.sfx,S.mus);HE.saveMeta()};
    ['#sfx','#mus','#ap'].forEach(s=>t.querySelector(s).oninput=up);
    t.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{UI.speed=S.speed=+b.dataset.sp;HE.saveMeta();MT.settings()});
    t.querySelector('#wipe').onclick=()=>{if(confirm('Erase every unlock, token and saved run?')){localStorage.removeItem('house-edge-balanced-042-meta');localStorage.removeItem('house-edge-balanced-042-run');location.reload()}};
    t.querySelector('#bk').onclick=()=>{click();MT.title()};
  });
};

/* ---------- the back room ---------- */
let tab='unlock';
MT.backroom=function(){
  const tabs=[['unlock','Unlock Wall'],['mach','Machines'],['ach','Achievements'],['alm','Almanac'],['roul','Roulette'],['dice','Push Dice']];
  screen(`<div class="mbox deco" style="max-width:1040px;width:96vw"><h2>The Back Room</h2><p class=sub>Lucky Tokens: ${tok()} · Spend them, or bet them.</p>
   <div class=tabs>${tabs.map(([k,n])=>`<button class="btn sm ${tab==k?'on':''}" data-t="${k}">${n}</button>`).join('')}</div><div id=brc></div>
   <div class=row style="margin-top:18px"><button class=btn id=bk>Back</button><button class="btn go" id=nr>New Run</button></div></div>`,t=>{
    t.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{click();stopGames();tab=b.dataset.t;MT.backroom()});
    t.querySelector('#bk').onclick=()=>{click();stopGames();MT.title()};
    t.querySelector('#nr').onclick=()=>{click();stopGames();MT.newRunScreen()};
    ({unlock:tUnlock,mach:tMach,ach:tAch,alm:tAlm,roul:tRoul,dice:tDice})[tab](t.querySelector('#brc'));
  });
};
const roomKeys=['r','e','i','d'];
addEventListener('blur',()=>{roomKeyIndex=0});
addEventListener('keydown',e=>{
  if(T.hidden||T.dataset.k!=='The Back Room'){roomKeyIndex=0;return}
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target?.isContentEditable||e.target?.closest?.('input,textarea,select')){
    roomKeyIndex=0;return
  }
  if(e.repeat||e.key==='Shift')return;
  const key=e.key.toLowerCase();
  if(key!==roomKeys[roomKeyIndex]){roomKeyIndex=key===roomKeys[0]?1:0;return}
  if(++roomKeyIndex<roomKeys.length)return;
  roomKeyIndex=0;
  M.tokens+=5;HE.saveMeta();
  const total=T.querySelector('.mbox > .sub > .tok');if(total)total.textContent=M.tokens+' 🍀';
  const pane=T.querySelector('#brc');if(!pane)return;
  if(tab==='unlock')pane.querySelectorAll('[data-u]').forEach(b=>{b.disabled=M.tokens<+b.dataset.u.split(':')[2]});
  if(tab==='mach')pane.querySelectorAll('[data-b]').forEach(b=>{b.disabled=M.tokens<HE.MACH[b.dataset.b].cost});
  if(tab==='roul'){const spin=pane.querySelector('#spinr');if(spin)spin.disabled=spinning||!betTotal()||betTotal()>M.tokens}
  if(tab==='dice'){
    pane.querySelectorAll('[data-w]').forEach(b=>{b.disabled=M.tokens<+b.dataset.w});
    const roll=pane.querySelector('#roll');if(roll)roll.disabled=rolling||(!inPlay&&wager>M.tokens)
  }
});
const achFor=(kind,k)=>HE.ACH.find(a=>a.un&&a.un[0]==kind&&a.un[1]==k);
function tUnlock(el){
  const item=(kind,k,cost)=>{const d=kind=='sym'?HE.SYM[k]:HE.REL[k],have=M.unl[kind].includes(k),ach=achFor(kind,k);
    return `<div class="uitem ${have?'have':''}"><div class=em>${d.e}</div><div style="flex:1"><b style="color:${HE.RARITY[d.r].c}">${d.n}</b> <span class=lbl style="display:inline">${kind=='sym'?'symbol':'relic'}</span><div class=desc>${d.d}</div>
      ${have?'<div style="color:var(--green);font-weight:700;font-size:12px">Unlocked</div>':cost?`<button class="btn sm" data-u="${kind}:${k}:${cost}" ${M.tokens<cost?'disabled':''}>Unlock · ${cost} 🍀</button>`:`<div style="color:var(--gold);font-size:12px">🏆 Achievement: ${ach?ach.d:'?'}</div>`}</div></div>`};
  el.innerHTML=`<div class=sect>Symbols</div><div class=ulist>${Object.entries(HE.LOCKED_SYM).map(([k,c])=>item('sym',k,c)).join('')}</div>
    <div class=sect>Relics</div><div class=ulist>${Object.entries(HE.LOCKED_REL).map(([k,c])=>item('rel',k,c)).join('')}</div>`;
  el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const [kind,k,c]=b.dataset.u.split(':');if(M.tokens<+c)return;M.tokens-=+c;M.unl[kind].push(k);HE.saveMeta();A.play('buy');MT.backroom()});
}
function tMach(el){
  el.innerHTML=`<div class=cards>${Object.entries(HE.MACH).map(([k,m])=>{const own=M.mach.includes(k);return `<div class=card style="--rc:${own?'#4fe39a':'#e8c66a'}"><div class=em>${m.e}</div><div class=nm>${m.n}</div><div class=tags>${m.cols}×${m.rows}</div><div class=desc>${m.d}</div>
    ${own?'<div style="color:var(--green);font-weight:700;margin-top:8px">Owned</div>':`<button class="btn sm" style="margin-top:8px" data-b="${k}" ${M.tokens<m.cost?'disabled':''}>Buy · ${m.cost} 🍀</button>`}</div>`}).join('')}</div>`;
  el.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const m=HE.MACH[b.dataset.b];if(M.tokens<m.cost)return;M.tokens-=m.cost;M.mach.push(b.dataset.b);HE.saveMeta();A.play('buy');MT.backroom()});
}
function tAch(el){el.innerHTML=`<div class=ulist>${HE.ACH.map(a=>{const got=M.ach[a.k],u=a.un?(a.un[0]=='sym'?HE.SYM[a.un[1]]:HE.REL[a.un[1]]):null;
  return `<div class="uitem ${got?'have':''}"><div class=em>${got?'🏆':'🔒'}</div><div><b>${a.n}</b><div class=desc>${a.d}${u?` Unlocks ${u.e} ${u.n}.`:''}</div></div></div>`}).join('')}</div>`}
function tAlm(el){
  const syms=Object.values(HE.SYM).filter(d=>!d.noPool),rels=Object.values(HE.REL);
  const cnt=syms.filter(d=>M.seen['sym:'+d.k]).length+rels.filter(d=>M.seen['rel:'+d.k]).length;
  el.innerHTML=`<p class=sub>Discovered ${cnt} / ${syms.length+rels.length}</p><div class=sect>Symbols</div><div class=baggrid>${syms.map(d=>M.seen['sym:'+d.k]?`<div class=bsym style="--rc:${HE.RARITY[d.r].c}" data-tip="sym:${d.k}">${d.e}</div>`:`<div class=bsym style="--rc:#333;filter:brightness(.3)">❔</div>`).join('')}</div>
   <div class=sect>Relics</div><div class=baggrid>${rels.map(d=>M.seen['rel:'+d.k]?`<div class=bsym style="--rc:${HE.RARITY[d.r].c}" data-tip="rel:${d.k}">${d.e}</div>`:`<div class=bsym style="--rc:#333;filter:brightness(.3)">❔</div>`).join('')}</div>
   <div class=sect style="color:#ff8fa6">Pacts</div><div class=baggrid>${Object.keys(HE.PACT).map(k=>`<div class=bsym style="--rc:#ff3a5a" data-tip="pact:${k}">${HE.PACT[k].e}</div>`).join('')}</div>
   <div class=sect>Chips</div><div class=baggrid>${Object.keys(HE.CHIP).map(k=>`<div class=bsym style="--rc:#ffd75e" data-tip="chip:${k}">${HE.CHIP[k].e}</div>`).join('')}</div>
   <div class=sect>Machine Events</div><div class=baggrid>${Object.keys(HE.MEV).map(k=>`<div class=bsym style="--rc:${HE.MEV[k].good?'#4fe39a':'#ff4d6d'}" data-tip="mev:${k}">${HE.MEV[k].e}</div>`).join('')}</div>
   <div class=sect>Active items</div><div class=baggrid>${Object.keys(HE.ACT).map(k=>`<div class=bsym style="--rc:#7ff0ff" data-tip="act:${k}">${HE.ACT[k].e}</div>`).join('')}</div>
   <div class=sect>Fortunes</div><div class=baggrid>${Object.keys(HE.FORT).map(k=>`<div class=bsym style="--rc:#e8c66a" data-tip="fort:${k}">${HE.FORT[k].e}</div>`).join('')}</div>`;
}

/* ---------- roulette ---------- */
const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const REDS=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
let bets={},chip=1,spinning=false,wheelRAF=0,wA=0,bA=0,lastRes=null,rmsg='Place your bets.';
const OUT=[['red','Red',n=>REDS.has(n),2],['black','Black',n=>n&&!REDS.has(n),2],['odd','Odd',n=>n&&n%2,2],['even','Even',n=>n&&n%2==0,2],['low','1–18',n=>n>=1&&n<=18,2],['high','19–36',n=>n>=19,2],
  ['d1','1st 12',n=>n>=1&&n<=12,3],['d2','2nd 12',n=>n>=13&&n<=24,3],['d3','3rd 12',n=>n>=25,3]];
const betTotal=()=>Object.values(bets).reduce((a,b)=>a+b,0);
function stopGames(){cancelAnimationFrame(wheelRAF);spinning=false;rolling=false}
function tRoul(el){
  el.innerHTML=`<div class=wheelwrap><canvas id=wheel width=640 height=640 style="width:320px;height:320px"></canvas>
   <div class="wheel-bets" style="min-width:420px;max-width:560px;flex:1"><p class=sub>The gold <b class=gold>0</b> is the House pocket: outside bets lose, but if you have any bet down you win a <b class=gold>House Favor</b>, a free relic to start your next run.</p>
   <div class=row style="margin-bottom:6px"><span class=lbl style="display:inline">Chip</span>${[1,2,5,10].map(c=>`<button class="btn sm ${chip==c?'go':''}" data-c="${c}">${c}</button>`).join('')}<button class="btn sm" id=clr>Clear</button></div>
   <div class=betgrid><button class=z data-b="n0">0${chipTag('n0')}</button>${Array.from({length:36},(_,i)=>i+1).map(n=>`<button class="${REDS.has(n)?'r':'k'}" data-b="n${n}">${n}${chipTag('n'+n)}</button>`).join('')}</div>
   <div class=bets>${OUT.map(o=>`<button data-b="${o[0]}">${o[1]} <span style="color:var(--dim)">${o[3]-1}:1</span>${chipTag(o[0])}</button>`).join('')}</div>
   <p>Bet: <b class=gold>${betTotal()} 🍀</b> · Singles pay 35:1</p>
   <p id=rmsg style="min-height:24px;font-weight:700">${rmsg}</p>
   <button class="btn go big" id=spinr ${spinning||!betTotal()||betTotal()>M.tokens?'disabled':''}>Spin the wheel</button></div></div>`;
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{chip=+b.dataset.c;tRoul(el)});
  el.querySelector('#clr').onclick=()=>{if(!spinning){bets={};tRoul(el)}};
  el.querySelectorAll('[data-b]').forEach(b=>{b.onclick=()=>{if(spinning)return;if(betTotal()+chip>M.tokens){A.play('error');return}bets[b.dataset.b]=(bets[b.dataset.b]||0)+chip;A.play('click');tRoul(el)};
    b.oncontextmenu=e=>{e.preventDefault();if(!spinning){delete bets[b.dataset.b];tRoul(el)}}});
  el.querySelector('#spinr').onclick=()=>spinWheel(el);
  drawWheel(el.querySelector('#wheel'));
}
const chipTag=k=>bets[k]?`<span class=chip>${bets[k]}</span>`:'';
function drawWheel(cv){
  const x=cv.getContext('2d'),W=cv.width,c=W/2,R0=W*.46;x.clearRect(0,0,W,W);
  const n=WHEEL.length,seg=Math.PI*2/n;
  x.save();x.translate(c,c);
  x.beginPath();x.arc(0,0,R0+18,0,Math.PI*2);const rim=x.createRadialGradient(0,0,R0,0,0,R0+18);rim.addColorStop(0,'#6b4a10');rim.addColorStop(.5,'#f7e3a0');rim.addColorStop(1,'#7a5a22');x.fillStyle=rim;x.fill();
  x.rotate(wA);
  for(let i=0;i<n;i++){const num=WHEEL[i];x.beginPath();x.moveTo(0,0);x.arc(0,0,R0,i*seg-seg/2-Math.PI/2,i*seg+seg/2-Math.PI/2);x.closePath();
    x.fillStyle=num==0?'#d9a520':REDS.has(num)?'#a3162b':'#15151c';x.fill();x.strokeStyle='rgba(232,198,106,.6)';x.lineWidth=2;x.stroke();
    x.save();x.rotate(i*seg);x.fillStyle=num==0?'#1b0d05':'#fff';x.font=`700 ${W*.034}px Outfit,sans-serif`;x.textAlign='center';x.fillText(num,0,-R0*.86);x.restore()}
  x.beginPath();x.arc(0,0,R0*.62,0,Math.PI*2);const hub=x.createRadialGradient(0,-R0*.2,10,0,0,R0*.62);hub.addColorStop(0,'#3a2140');hub.addColorStop(1,'#0d050f');x.fillStyle=hub;x.fill();x.strokeStyle='#e8c66a';x.lineWidth=4;x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);x.fillStyle='#e8c66a';x.fillRect(-3,-R0*.6,6,R0*.4);x.restore()}
  x.restore();
  // ball
  const br=spinning||lastRes!=null?R0*(spinning?Math.max(.74,.98-ballFall*.24):.74):R0*.98;
  x.beginPath();x.arc(c+Math.sin(bA)*br,c-Math.cos(bA)*br,W*.018,0,Math.PI*2);x.fillStyle='#fff';x.shadowColor='#fff';x.shadowBlur=10;x.fill();x.shadowBlur=0;
}
let ballFall=0;
function spinWheel(el){
  const tot=betTotal();if(spinning||!tot||tot>M.tokens)return;M.tokens-=tot;HE.saveMeta();spinning=true;A.init();
  const result=WHEEL[Math.floor(Math.random()*WHEEL.length)],idx=WHEEL.indexOf(result),seg=Math.PI*2/WHEEL.length;
  const dur=5200,t0=performance.now(),w0=wA,b0=bA;
  const wEnd=w0+Math.PI*2*3+Math.random()*Math.PI*2;
  // ball ends at the pocket's angle in screen space
  const bEnd=wEnd+idx*seg-Math.PI*2*6;
  const cv=el.querySelector('#wheel');let lastTick=0;rmsg='No more bets…';el.querySelector('#rmsg').textContent=rmsg;el.querySelector('#spinr').disabled=true;
  const ease=t=>1-Math.pow(1-t,3.2);
  const step=now=>{const u=Math.min(1,(now-t0)/dur),e=ease(u);wA=w0+(wEnd-w0)*e;bA=b0+(bEnd-b0)*e;ballFall=Math.max(0,(u-.55)/.45);drawWheel(cv);
    const tk=Math.floor(bA/seg);if(tk!=lastTick&&u>.4){lastTick=tk;A.play('wheel')}
    if(u<1)wheelRAF=requestAnimationFrame(step);else{spinning=false;lastRes=result;settle(result,el)}};
  wheelRAF=requestAnimationFrame(step);
}
function settle(n,el){
  let win=0;for(const [k,v] of Object.entries(bets)){if(k[0]=='n'){if(+k.slice(1)==n)win+=v*36}else{const o=OUT.find(o=>o[0]==k);if(o&&o[2](n))win+=v*o[3]}}
  M.tokens+=win;const col=n==0?'gold':REDS.has(n)?'red':'black';
  rmsg=`${n} ${col.toUpperCase()}. `+(win?`You win ${win} 🍀!`:'The House wins.');
  if(n==0&&betTotal()){M.favor=1;rmsg+=' 🎩 HOUSE FAVOR earned!';A.fanfare();G.confetti(120)}else if(win){A.payout(2);G.confetti(40)}else A.play('error');
  bets={};HE.saveMeta();MT.backroom();
}

/* ---------- push dice ---------- */
let wager=5,pot=0,rolling=false,inPlay=false,dmsg='Roll to build the pot. Bank whenever you like. Roll a 7 and you lose it all. Doubles count double.',faces=[3,4];
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const dieHTML=v=>`<div class="die ${rolling?'roll':''}">${Array.from({length:9},(_,i)=>PIPS[v].includes(i)?'<i></i>':'<span></span>').join('')}</div>`;
const cash=()=>Math.round(wager*pot/17.5);
function tDice(el){
  el.innerHTML=`<p class=sub style="max-width:560px;margin:0 auto 10px">${dmsg}</p>
   <div class=dice>${faces.map(dieHTML).join('')}</div>
   <div class=pot>${pot} <span style="font-size:20px;color:var(--dim)">pot</span></div>
   <p>Bank now for <b class=tok>${inPlay?cash():0} 🍀</b></p>
   <div class=row>${inPlay?'':`<span class=lbl style="display:inline">Wager</span>${[2,5,10,25].map(w=>`<button class="btn sm ${wager==w?'go':''}" data-w="${w}" ${w>M.tokens?'disabled':''}>${w}</button>`).join('')}`}</div>
   <div class=row style="margin-top:14px"><button class="btn go big" id=roll ${rolling||(!inPlay&&wager>M.tokens)?'disabled':''}>${inPlay?'Roll again':'Roll · '+wager+' 🍀'}</button>${inPlay?`<button class="btn pink big" id=bank ${rolling?'disabled':''}>Bank ${cash()} 🍀</button>`:''}</div>`;
  el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{wager=+b.dataset.w;tDice(el)});
  el.querySelector('#roll').onclick=()=>roll(el);
  const bk=el.querySelector('#bank');if(bk)bk.onclick=()=>{const c=cash();M.tokens+=c;HE.saveMeta();A.payout(c>wager*2?2:1);dmsg=`Banked ${c} 🍀.`;inPlay=false;pot=0;MT.backroom()};
}
function roll(el){
  if(rolling)return;A.init();
  if(!inPlay){if(M.tokens<wager)return;M.tokens-=wager;HE.saveMeta();inPlay=true;pot=0}
  rolling=true;let n=0;dmsg='Rolling…';
  const iv=setInterval(()=>{faces=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)];A.play('dice');tDice(el);if(++n>7){clearInterval(iv);done()}},80);
  function done(){rolling=false;const [a,b]=faces;
    if(a+b==7){dmsg=`Seven. The pot is gone.`;inPlay=false;pot=0;A.play('bust');G.bump(.4)}
    else if(a==b){pot+=2*(a+b);dmsg=`DOUBLES! +${2*(a+b)}`;A.play('open')}
    else{pot+=a+b;dmsg=`+${a+b}. Roll again or bank it?`;A.play('click')}
    MT.backroom()}
}
})();
