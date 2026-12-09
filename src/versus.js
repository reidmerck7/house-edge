/* HOUSE EDGE — VERSUS. 2 to 4 players, same seed, separate machines.
   Same offers for everyone (seeded streams in the engine). Each Shift's top earner scores a point.
   Last one standing wins; if several beat THE HOUSE, the biggest total wins.
   Transport: the host is a hub. Tabs on one computer talk over BroadcastChannel; other computers
   connect with PeerJS (WebRTC) using a 4-character room code. The host relays every message. */
(function(){
const HE=globalThis.HE, UI=HE.UI, G=HE.G, A=HE.Audio, $=s=>document.querySelector(s);
const fmt=HE.fmt, $m=n=>'$'+fmt(n), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PFX='houseedge-', CODEC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NAMEK='house-edge-name', MAXP=4;
const VS=HE.VS={active:false,rname:'a rival'};
let name=(()=>{try{return localStorage.getItem(NAMEK)||''}catch(e){return''}})();
const T=$('#title');

/* =================== transport =================== */
let peerLoad=null;
function loadPeer(){if(window.Peer)return Promise.resolve();if(peerLoad)return peerLoad;
  const urls=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  return peerLoad=new Promise((res,rej)=>{const go=k=>{if(k>=urls.length){peerLoad=null;return rej(new Error('load'))}
    const s=document.createElement('script');s.src=urls[k];s.onload=()=>window.Peer?res():go(k+1);s.onerror=()=>{s.remove();go(k+1)};document.head.appendChild(s)};go(0)})}
function mkLink(sendFn,closeFn,local){const L={local,open:true,onmsg:null,onclose:null,
  send(m){if(L.open)try{sendFn(m)}catch(e){}},close(){if(!L.open)return;L.open=false;try{closeFn()}catch(e){}if(L.onclose)L.onclose()},
  _in(m){if(L.open&&L.onmsg)L.onmsg(m)},_gone(){if(!L.open)return;L.open=false;if(L.onclose)L.onclose()}};return L}
const net={bc:null,peer:null,links:new Map(),link:null,me:null,host:false,code:'',roster:[]};
function hardReset(){const n=net;
  for(const L of n.links.values()){L.onclose=null;L.close()}n.links.clear();
  if(n.link){const l=n.link;n.link=null;l.onclose=null;l.close()}
  if(n.peer)try{n.peer.destroy()}catch(e){}if(n.bc)try{n.bc.close()}catch(e){}
  n.peer=n.bc=null;n.code='';n.host=false;n.roster=[]}
const connected=()=>net.host?net.links.size>0:!!net.link;
const myName=()=>(name||'').trim().slice(0,14)||'Player';
// every message carries its sender; the host stamps and relays client messages to everyone else
function send(m){m.from=net.me;if(net.host){for(const L of net.links.values())L.send(m)}else if(net.link)net.link.send(m)}
function hostAdd(id,L){net.links.set(id,L);L.onmsg=m=>hostIn(id,m);L.onclose=()=>hostDrop(id)}
function hostIn(id,m){if(!m||typeof m!='object')return;m.from=id;
  if(m.t=='hello'){const nm=String(m.name||'Player').slice(0,14);if(!net.roster.some(p=>p.id==id))net.roster.push({id,name:nm});rosterOut();A.play('open');renderLobby();return}
  for(const [oid,L] of net.links)if(oid!==id)L.send(m);
  recv(m)}
function hostDrop(id){if(!net.links.has(id))return;net.links.delete(id);const p=net.roster.find(p=>p.id==id);net.roster=net.roster.filter(p=>p.id!=id);
  for(const L of net.links.values())L.send({t:'bye',from:id});recv({t:'bye',from:id});if(!VS.active){rosterOut();if(p){lob.stat=`${p.name} left.`;renderLobby()}}}
function rosterOut(){const list=[{id:'host',name:myName()},...net.roster];for(const L of net.links.values())L.send({t:'roster',from:'host',list,mk:lob.mk});lob.list=list}
function hostRoom(){
  hardReset();net.host=true;net.me='host';const code=Array.from({length:4},()=>CODEC[Math.floor(Math.random()*CODEC.length)]).join('');net.code=code;lob.list=[{id:'host',name:myName()}];
  if(window.BroadcastChannel){const bc=new BroadcastChannel(PFX+code);net.bc=bc;
    bc.onmessage=e=>{const m=e.data;if(!m)return;
      if(m.k=='hello'&&m.to=='host'){if(VS.active||net.links.size>=MAXP-1){bc.postMessage({k:'full',to:m.from});return}const peer=m.from;
        const L=mkLink(d=>bc.postMessage({k:'d',to:peer,from:'host',d}),()=>bc.postMessage({k:'x',to:peer,from:'host'}),1);hostAdd(peer,L);bc.postMessage({k:'welcome',to:peer,from:'host'});return}
      if(m.to!=='host')return;const L=net.links.get(m.from);if(!L||!L.local)return;if(m.k=='d')L._in(m.d);else if(m.k=='x')L._gone()}}
  lob.stat='Room open. Waiting for players...';renderLobby();
  loadPeer().then(()=>{if(net.code!==code)return;const p=new Peer(PFX+code);net.peer=p;
    p.on('open',()=>{if(net.code==code){lob.stat=`Room open online and on this computer. ${net.links.size?'':'Waiting for players...'}`;renderLobby()}});
    p.on('connection',c=>{let L=null;
      c.on('open',()=>{if(VS.active||net.links.size>=MAXP-1){try{c.send({t:'full'})}catch(e){}setTimeout(()=>c.close(),300);return}
        L=mkLink(m=>c.send(m),()=>c.close(),0);hostAdd(c.peer,L)});
      c.on('data',m=>{if(L)L._in(m)});c.on('close',()=>{if(L)L._gone()});c.on('error',()=>{if(L)L._gone()})});
    p.on('disconnected',()=>{setTimeout(()=>{try{if(!p.destroyed&&p.disconnected)p.reconnect()}catch(e){}},1500)});
    p.on('error',e=>{if(net.code==code&&!net.links.size){lob.stat=`Online matchmaking unavailable (${e.type}). Tabs on this computer can still join.`;renderLobby()}})},
  ()=>{if(net.code==code&&!net.links.size){lob.stat='Couldn\'t load online play (no internet?). Tabs on this computer can still join.';renderLobby()}});
}
function joinRoom(code){
  hardReset();net.host=false;net.code=code;const me='c'+Math.random().toString(36).slice(2,9);net.me=me;let done=false;
  lob.stat=`Looking for room ${code}...`;renderLobby();
  const attach=L=>{net.link=L;L.onmsg=m=>recv(m);L.onclose=hostGone;L.send({t:'hello',name:myName()})};
  const viaPeer=()=>{loadPeer().then(()=>{if(net.code!==code||done)return;const p=new Peer();net.peer=p;lob.stat=`Connecting to room ${code}...`;renderLobby();
      const to=setTimeout(()=>{if(!done){hardReset();lob.stat='Couldn\'t connect. Check the code, and that the host still has the room open.';lob.err=1;renderLobby()}},20000);
      p.on('open',id=>{net.me=id;const c=p.connect(PFX+code,{reliable:true});let L=null;
        c.on('open',()=>{clearTimeout(to);done=true;L=mkLink(m=>c.send(m),()=>c.close(),0);attach(L)});
        c.on('data',m=>{if(L)L._in(m)});c.on('close',()=>{if(L)L._gone()})});
      p.on('error',e=>{if(done)return;clearTimeout(to);hardReset();lob.err=1;lob.stat=e.type=='peer-unavailable'?'No room with that code.':`Couldn't connect (${e.type}).`;renderLobby()})},
    ()=>{hardReset();lob.err=1;lob.stat='Couldn\'t load online play. Check your internet connection.';renderLobby()})};
  if(!window.BroadcastChannel)return viaPeer();
  const bc=new BroadcastChannel(PFX+code);
  const t=setTimeout(()=>{if(!done){bc.close();viaPeer()}},700);
  bc.onmessage=e=>{const m=e.data;if(!m||m.to!==me)return;
    if(m.k=='welcome'&&!done){done=true;clearTimeout(t);net.bc=bc;attach(mkLink(d=>bc.postMessage({k:'d',to:'host',from:me,d}),()=>bc.postMessage({k:'x',to:'host',from:me}),1));return}
    if(m.k=='full'&&!done){done=true;clearTimeout(t);bc.close();lob.err=1;lob.stat='That room is full, or its match already started.';renderLobby();return}
    if(!net.link||!net.link.local)return;if(m.k=='d')net.link._in(m.d);else if(m.k=='x')net.link._gone()};
  bc.postMessage({k:'hello',to:'host',from:me});
}
function hostGone(){net.link=null;
  if(!VS.active){lob.list=null;lob.stat='The host closed the room.';lob.err=1;hardReset();renderLobby();return}
  for(const id in st.P)markGone(id,true);UI.toast('🔌 Lost the connection to the host.','#ff6b86');
}
addEventListener('beforeunload',()=>{if(connected())send({t:'bye'})});

/* =================== lobby =================== */
const lob={stat:'',err:0,list:null,mk:'classic',codeIn:''};
VS.lobby=function(){if(VS.active)return;lob.err=0;if(!connected()){lob.stat='';lob.list=null}renderLobby()};
function renderLobby(){
  if(VS.active)return;T.hidden=false;$('#hud').hidden=true;
  const machines=Object.keys(HE.MACH), list=lob.list||[], inRoom=net.code&&(net.host||connected());
  const roster=list.length?`<div class=vsnames style="flex-wrap:wrap">${list.map((p,i)=>`${i?'<span>vs</span>':''}<b>${esc(p.name)}${p.id==net.me?' (you)':''}</b>`).join(' ')}</div>`:'';
  T.innerHTML=`<div class="mbox deco" style="max-width:820px"><h2>⚔️ Versus</h2>
   <p class=sub>2 to 4 players, one seed. Everyone sees the same symbols, shops and bosses. Top earner wins each Shift; last one standing wins the match.</p>
   ${inRoom?`<div class=vsbox>${roster}<p class=sub style="margin:6px 0 0">Room code (${list.length}/${MAXP} players). Friends click Join and type it:</p><div class=mpcode>${net.code}</div>
     ${net.host?`<div class=sect>Machine for everyone</div><div class=row>${machines.map(k=>`<button class="btn sm ${lob.mk==k?'go':''}" data-mk="${k}" title="${HE.MACH[k].d}">${HE.MACH[k].e} ${HE.MACH[k].n}</button>`).join('')}</div>
       <div class=row style="margin-top:14px"><button class="btn go big" id=vstart ${list.length<2?'disabled':''}>${list.length<2?'Waiting for players...':`Start the Match (${list.length} players)`}</button></div>`
     :`<p class=sub>Machine: ${HE.MACH[lob.mk].e} ${HE.MACH[lob.mk].n}. Waiting for the host to start the match...</p>`}</div>`
   :`<div class=vsbox><div class=row><input class=vsin id=vname maxlength=14 placeholder="Your name" value="${esc(name)}"></div>
     <div class=row style="margin-top:10px"><button class="btn go" id=vhost>Host a Match</button><span class=sub style="margin:0 6px">or</span><input class="vsin code" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Room code" id=vcode maxlength=4 placeholder="CODE" value="${esc(lob.codeIn)}"><button class=btn id=vjoin>Join</button></div></div>`}
   <p class="mpstat ${lob.err?'err':''}">${esc(lob.stat)}</p>
   <div class=sect>Daily Duel</div>
   <p class=sub style="margin-bottom:8px">No connection needed. You and a friend each play today's Daily Run, then trade result codes to see who did better.</p>
   <div class=row><button class=btn id=vdaily>Play Today's Daily Run</button><input class="vsin" autocapitalize="none" autocorrect="off" spellcheck="false" id=vduel placeholder="Paste a friend's code" style="width:240px"><button class=btn id=vcmp>Compare</button></div>
   <div id=vduelres></div>
   <div class=row style="margin-top:18px"><button class=btn id=vback>${net.code?'Leave':'Back'}</button></div></div>`;
  const q=s=>T.querySelector(s);
  const ni=q('#vname');if(ni)ni.oninput=()=>{name=ni.value;try{localStorage.setItem(NAMEK,name)}catch(e){}};
  const ci=q('#vcode');if(ci)ci.oninput=()=>{ci.value=ci.value.toUpperCase().replace(/[^A-Z0-9]/g,'');lob.codeIn=ci.value};
  if(ci)ci.onkeydown=e=>{if(e.key=='Enter')q('#vjoin').click()};
  const h=q('#vhost');if(h)h.onclick=()=>{A.init();A.play('click');lob.err=0;hostRoom()};
  const j=q('#vjoin');if(j)j.onclick=()=>{A.init();A.play('click');lob.err=0;if((lob.codeIn||'').length!=4){lob.err=1;lob.stat='Type the 4-character room code.';renderLobby();return}joinRoom(lob.codeIn)};
  T.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{lob.mk=b.dataset.mk;A.play('click');rosterOut();renderLobby()});
  const sb=q('#vstart');if(sb)sb.onclick=()=>{if(lob.list.length<2)return;A.init();A.play('open');const seed=(Math.random()*2**31)|0;send({t:'start',seed,mk:lob.mk,list:lob.list});begin(seed,lob.mk,lob.list)};
  q('#vdaily').onclick=()=>{A.init();A.play('open');UI.newRun('classic',0,true)};
  q('#vcmp').onclick=()=>{const r=HE.readDuel(q('#vduel').value);q('#vduelres').innerHTML=r?duelHTML(r):'<p style="color:var(--red)">That code doesn\'t look right.</p>'};
  q('#vback').onclick=()=>{A.play('click');if(connected())send({t:'bye'});hardReset();lob.list=null;lob.stat='';HE.Meta.title()};
}
function duelHTML(r){const mine=(()=>{try{return JSON.parse(localStorage.getItem('house-edge-duel')||'null')}catch(e){return null}})();
  const line=(who,x)=>`<div><span class=lbl>${who}</span><b>${x.won?'🏆 Won':'Shift '+(x.shift+1)}</b><span class=sub style="display:block;margin:0">${$m(x.earned)} earned</span></div>`;
  let verdict='';if(mine&&mine.day==r.day){const a=mine.won?99:mine.shift,b=r.won?99:r.shift;verdict=a!=b?(a>b?'You win the Duel!':'They win the Duel.'):mine.earned==r.earned?'Dead even.':mine.earned>r.earned?'You win the Duel!':'They win the Duel.'}
  else if(mine)verdict='Your saved result is from a different day.';else verdict='Play today\'s Daily Run to compare.';
  return `<div class=statgrid style="grid-template-columns:1fr 1fr;margin-top:10px">${mine?line('You',mine):''}${line('Friend',r)}</div><p style="font-weight:700;color:var(--gold2)">${verdict}</p>`}
VS.duelEnd=function(R,won){const r={day:R.seed,shift:won?9:R.shift,won,earned:Math.round(R.stats.earned)};try{localStorage.setItem('house-edge-duel',JSON.stringify(r))}catch(e){}
  return `<div class=vsbox style="margin:10px auto"><div class=sect>Daily Duel result code</div><div class=mpcode style="font-size:26px;letter-spacing:2px">${HE.duelCode(R)}</div><p class=sub style="margin:4px 0 0">Send it to a friend. They paste it under Versus → Daily Duel.</p></div>`};

/* =================== match state =================== */
// st.P: rivals by id -> {name, rs (live status), arr{shift:earn}, res{shift:{bust,total}}, fin (total if they beat THE HOUSE), gone}
const st={P:{}};VS._st=st;
function resetMatch(list){Object.assign(st,{P:{},myArr:{},myRes:{},myFin:null,wins:{},bossPend:{},waitCb:null,over:false,goneN:0,lastSent:0});
  list.filter(p=>p.id!==net.me).forEach(p=>{st.P[p.id]={name:p.name,rs:null,arr:{},res:{},fin:null,gone:0}});
  list.forEach(p=>st.wins[p.id]=0)}
const rivals=()=>Object.keys(st.P);
const nameOf=id=>id==net.me?myName():st.P[id]?st.P[id].name:'Someone';
const bustOf=r=>{for(const k in r.res)if(r.res[k].bust)return +k;return null};
const isOut=r=>r.gone||bustOf(r)!=null||r.fin!=null||(r.rs&&r.rs.phase=='over');
function begin(seed,mk,list){
  if(HE.run){UI.closeModal();VS.end();UI.exitRun()}clearWait();
  resetMatch(list);VS.active=true;const names=rivals().map(id=>st.P[id].name);VS.rname=names.length==1?esc(names[0]):'a rival';
  const run=HE.newRun({unl:HE.allUnlocked(),vs:1},mk,0,seed);run.vs=1;
  UI.startRun(run);$('#rival').hidden=false;sendStatus(true);
  setTimeout(()=>UI.toast(`⚔️ Match on vs <b>${names.map(esc).join(', ')}</b>! Top earner takes each Shift. Last one standing wins.`,'#ff7ac8'),300);
}
VS.end=function(){VS.active=false;$('#rival').hidden=true;clearWait()};
VS.leave=function(){send({t:'bye'});VS.end();hardReset();lob.list=null;lob.stat=''};
// sabotage always lands on the leader: the rival still standing with the most total earnings
function leader(){let best=null,bv=-1;for(const id of rivals()){const r=st.P[id];if(isOut(r))continue;const v=r.rs?r.rs.total:0;if(v>bv){bv=v;best=id}}return best}

/* =================== messages =================== */
function recv(m){if(!m||typeof m!='object')return;if(m.to&&m.to!==net.me)return;const R=HE.run,from=m.from,P=st.P[from];
  switch(m.t){
    case 'roster':lob.list=m.list;lob.mk=m.mk||lob.mk;lob.stat='';A.play('open');renderLobby();break;
    case 'full':hardReset();lob.err=1;lob.stat='That room is full, or its match already started.';renderLobby();break;
    case 'bye':if(VS.active)markGone(from);else if(lob.list){lob.list=lob.list.filter(p=>p.id!=from);renderLobby()}break;
    case 'start':if(!net.host)begin(m.seed|0,m.mk||'classic',m.list||[]);break;
    case 'st':if(P){P.rs=m.s;renderPanel()}break;
    case 'hit':if(!VS.active||!P)break;{const big=m.jp||m.big;if(big){UI.toast(`⚡ <b>${esc(P.name)}</b> ${m.jp?'hit a JACKPOT for':'hit'} ${$m(m.pay)}${m.M>=50?' (×'+fmt(m.M)+')':''}!`,'#ff7ac8');G.bump(.18);G.flashScreen('#ff3ea5',.12);A.play('xform')}
      const el=document.querySelector(`#rival [data-rv="${from}"]`);if(el){el.classList.remove('hot');void el.offsetWidth;el.classList.add('hot')}}break;
    case 'sab':if(!VS.active||!R||!P)break;{const msg=HE.applySab(R,m.k);if(msg){UI.toast(`🗡️ <b>${esc(P.name)}</b> ${msg}`,'#ff6b86');G.bump(.35);G.flashScreen('#ff2a40',.25);A.play('error');UI.renderHUD()}}break;
    case 'took':if(!VS.active||!R||!P)break;R.taken[m.key]=P.name;if(R.phase=='shop'&&UI.openShop&&!$('#modal').hidden)UI.openShop();break;
    case 'arr':if(!P)break;P.arr[m.shift]=m.earn;releaseIf(()=>HE.run&&rentReady(HE.run));renderPanel();break;
    case 'res':if(!P)break;P.res[m.shift]={bust:!!m.bust,total:m.total||0};if(m.bust)UI.toast(`💀 <b>${esc(P.name)}</b> busted!`,'#ff8fa6');checkOutcome();break;
    case 'boss':if(!VS.active||!R||!P)break;delete st.bossPend[m.bi];
      if(m.k){HE.setBoss(R,m.bi,m.k);R.bossBy=esc(P.name);UI.toast(`😈 <b>${esc(P.name)}</b> picked your boss: ${HE.BOSS[m.k].e} ${HE.BOSS[m.k].n}`,'#ff8fa6');UI.renderHUD()}
      releaseIf(()=>!st.bossPend[Math.floor(HE.run.shift/3)]);break;
    case 'done':if(!P)break;P.fin=m.total||0;UI.toast(`🏁 <b>${esc(P.name)}</b> beat THE HOUSE with ${$m(P.fin)}!`,'#ffd75e');checkOutcome();break;
  }
}
function markGone(id,quiet){const P=st.P[id];if(!P||P.gone)return;P.gone=++st.goneN;
  if(!quiet)UI.toast(`🔌 <b>${esc(P.name)}</b> left the match.`,'#ff6b86');
  for(const bi in st.bossPend)if(st.bossPend[bi]==id)delete st.bossPend[bi];
  releaseIf(()=>true);renderPanel();checkOutcome()}
function releaseIf(ok){if(st.waitCb&&ok()){const cb=st.waitCb;clearWait();cb()}}

/* =================== live status + rival panel =================== */
function phaseLabel(p){return {idle:'Spinning',decide:'Spinning',scoring:'Spinning',pick:'Picking a symbol',rent:'At the Collector',doors:'Choosing a door',shop:'Shopping',event:'In the Back Alley',eventdone:'In the Back Alley',vault:'In the Vault',chapel:'At the Chapel',crossroads:'At the Crossroads',bossreward:'Claiming a reward',over:'BUSTED',won:'Finished'}[p]||p}
function sendStatus(force){const R=HE.run;if(!VS.active||!R||!connected())return;const now=performance.now();if(!force&&now-st.lastSent<350)return;st.lastSent=now;
  send({t:'st',s:{shift:R.shift,spin:R.spin,spinsPer:R.spinsPer,phase:R.phase,money:Math.round(R.money),earn:Math.round(R.earn),credit:Math.round(R.credit),rent:HE.rent(R),
    cols:R.cols,rows:R.rows,board:R.board?R.board.map(col=>col.map(s=>s?s.k:null)):null,relics:R.relics.map(r=>r.k),pacts:(R.pacts||[]).slice(),boss:R.boss,total:Math.round(R.stats.earned),best:Math.round(R.stats.best),bag:R.bag.length}})}
setInterval(()=>{if(VS.active)sendStatus(true)},1200);
function rivalHTML(id,compact){const P=st.P[id],s=P.rs,sc=`<span class=rvsc>${winsOf(id)} won</span>`;
  const head=`<div class=rvn>${P.gone?'🔌':bustOf(P)!=null||(s&&s.phase=='over')?'💀':P.fin!=null?'🏁':'⚔️'} ${esc(P.name)} ${sc}</div>`;
  if(P.gone)return `<div data-rv="${id}">${head}<div class=rvst>Left the match</div></div>`;
  if(!s)return `<div data-rv="${id}">${head}<div class=rvst>Connecting...</div></div>`;
  const cells=s.board?Array.from({length:s.rows},(_,r)=>s.board.map(col=>`<i>${col[r]?HE.SYM[col[r]].e:''}</i>`).join('')).join(''):'<i></i>'.repeat(s.cols*s.rows);
  const board=`<div class=rvb style="grid-template-columns:repeat(${s.cols},1fr)${compact?';font-size:11px':''}">${cells}</div>`;
  const need=s.rent-s.earn-s.credit;
  return `<div data-rv="${id}">${head}${board}
    <div class=rvs><span>Tonight</span><b style="color:${need<=0?'var(--green)':'#fff'}">${$m(s.earn+s.credit)}</b><span>/ ${$m(s.rent)}</span></div>
    <div class=rvs><span>Savings</span><b>${$m(s.money)}</b><span>Total ${$m(s.total)}</span></div>
    <div class=rvst>${s.phase=='over'?'💀 BUSTED':`Casino ${Math.floor(s.shift/3)+1} · Shift ${s.shift%3+1}${['idle','decide','scoring','pick'].includes(s.phase)?` · spin ${Math.min(s.spin+(s.phase=='pick'?0:1),s.spinsPer)}/${s.spinsPer}`:''}`}<br><span style="color:var(--cyan)">${phaseLabel(s.phase)}</span>${s.boss?` · <span style="color:#ff8fa6">${HE.BOSS[s.boss].e}</span>`:''}</div>
    <div class=rvrel>${s.relics.map(k=>`<span data-tip="rel:${k}">${HE.REL[k].e}</span>`).join('')}${(s.pacts||[]).map(k=>`<span data-tip="pact:${k}" style="filter:drop-shadow(0 0 4px #ff2a4a)">${HE.PACT[k].e}</span>`).join('')}</div></div>`}
function renderPanel(){
  const el=$('#rival');if(!el)return;if(!VS.active){el.hidden=true;return}el.hidden=false;const ids=rivals();
  el.innerHTML=`<div class=rivals>${ids.map(id=>rivalHTML(id,ids.length>1)).join('')}</div>`;
}
VS.renderPanel=()=>{renderPanel();sendStatus()};

/* =================== hooks called by the game UI =================== */
VS.onPayout=function(res){const R=HE.run;const per=Math.max(1,HE.rent(R)/R.spinsPer);
  send({t:'hit',pay:res.pay,M:Math.round(res.M),jp:res.pats.some(p=>p.k=='line5'||p.k=='full')?1:0,big:res.pay>=per*4?1:0});sendStatus(true)};
VS.onBuy=(key)=>send({t:'took',key});
VS.flush=function(){const R=HE.run;if(!R)return;while(R.outbox.length){const m=R.outbox.shift();
  if(m.t=='sab'){const to=leader();if(!to){UI.toast('Nobody left to sabotage.');continue}m.to=to;
    UI.toast(`🗡️ ${HE.FORT[m.k]?HE.FORT[m.k].e+' '+HE.FORT[m.k].n:'📉 Debt'} sent to the leader, <b>${esc(nameOf(to))}</b>`,'#ffd75e')}
  send(m)}};
const _useFort=HE.useFort;HE.useFort=function(R,i,arg){const r=_useFort(R,i,arg);if(r&&VS.active)VS.flush();return r};
const _evc=HE.eventChoose;HE.eventChoose=function(R,i){const r=_evc(R,i);if(VS.active)VS.flush();return r};

// --- end-of-shift sync: wait until every rival still standing reaches the Collector ---
function rentReady(R){if(!VS.active)return true;return rivals().every(id=>{const P=st.P[id];return isOut(P)||P.arr[R.shift]!=null})}
VS.rentReady=function(R){if(st.myArr[R.shift]==null){st.myArr[R.shift]=R.earn;send({t:'arr',shift:R.shift,earn:Math.round(R.earn)})}return rentReady(R)};
function clearWait(){st.waitCb=null;const w=$('#vswait');if(w)w.remove()}
VS.waitForRival=function(cb){st.waitCb=cb;showWait(()=>{const L=rivals().filter(id=>{const P=st.P[id];return !isOut(P)&&P.arr[HE.run.shift]==null}).map(nameOf);return `Waiting for <b>${L.map(esc).join(', ')||'everyone'}</b> to finish the Shift...`})};
function showWait(textFn){let w=$('#vswait');if(!w){w=document.createElement('div');w.id='vswait';w.className='deco';document.body.appendChild(w)}
  const draw=()=>{if(!$('#vswait'))return;w.innerHTML=`<div class=spinner></div><div>${textFn()}</div>`;setTimeout(draw,500)};draw()}
// who earned the most on a shift (me included); null if nobody reported
// shifts won, recomputed from everyone's reported earnings so all players agree
function winsOf(id){let n=0;for(let sh=0;sh<HE.T.shifts;sh++)if(topOf(sh)==id)n++;return n}
function topOf(sh){let best=null,bv=-1,tie=false;const add=(id,v)=>{if(v==null)return;v=Math.round(v);if(v>bv){bv=v;best=id;tie=false}else if(v==bv)tie=true};add(net.me,st.myArr[sh]);for(const id of rivals())add(id,st.P[id].arr[sh]);return tie?null:best}
VS.rentBanner=function(R){const sh=R.shift,mine=st.myArr[sh]||0;const rows=[[net.me,mine],...rivals().filter(id=>st.P[id].arr[sh]!=null).map(id=>[id,st.P[id].arr[sh]])].sort((a,b)=>b[1]-a[1]);
  if(rows.length<2)return '';if(Math.round(rows[0][1])==Math.round(rows[1][1]))return `<div class=vsround style="border-color:#e8c66a"><b>Dead heat at the top this Shift</b><span>${rows.map(([id,v])=>`${esc(nameOf(id))} ${$m(v)}`).join(' · ')}</span></div>`;const top=rows[0][0]==net.me;
  return `<div class=vsround style="border-color:${top?'#4fe39a':'#ff4d6d'}"><b>${top?'You out-earned everyone this Shift!':esc(nameOf(rows[0][0]))+' took this Shift'}</b><span>${rows.map(([id,v])=>`${esc(nameOf(id))} ${$m(v)}`).join(' · ')}</span></div>`};

VS.afterRent=function(R,r,cont){
  const sh=r.won?HE.T.shifts-1:R.shift-(r.bust?0:1);   // the shift just played
  const top=topOf(sh);
  if(R.bet&&R.bet.shift==sh){const mine=st.myArr[sh]||0;const beat=rivals().every(id=>{const v=st.P[id].arr[sh];return v==null||mine>v});
    const got=HE.resolveBet(R,beat);UI.toast(got?`📒 The Bookie pays out ${$m(got)}!`:'📒 You lost your bet with the Bookie.',got?'#7dffb2':'#ff6b86')}
  st.myRes[sh]={bust:!!r.bust,total:Math.round(R.stats.earned)};
  send({t:'res',shift:sh,bust:!!r.bust,total:Math.round(R.stats.earned)});
  if(r.won){st.myFin=Math.round(R.stats.earned);send({t:'done',total:st.myFin})}
  renderPanel();sendStatus(true);
  // the top earner of the shift before a boss picks everyone else's boss
  const bi=Math.floor(R.shift/3);
  if(!r.won&&HE.isBossShift(R.shift)&&rivals().some(id=>!isOut(st.P[id]))){
    if(top==net.me){if(r.bust)send({t:'boss',bi,k:null});else if(!checkOutcome()){pickRivalBoss(R,bi,()=>cont());return}}
    else if(top&&!st.P[top].gone){st.bossPend[bi]=top;if(!r.bust)UI.toast(`😈 ${esc(nameOf(top))} won the Shift and is picking your next boss...`,'#ff8fa6')}
  }
  if(checkOutcome())return;
  if(r.bust){showResult('wait');return}
  if(r.won){showResult('waitfinal');return}
  cont();
};
function pickRivalBoss(R,bi,done){
  const ch=HE.bossChoices(R,bi);A.play('boss');const who=rivals().filter(id=>!isOut(st.P[id])).map(nameOf);
  UI.openModal(`<div style="font-size:60px">😈</div><h2>Pick Their Boss</h2><p class=sub>You out-earned everyone. Choose the High Roller rule that <b>${who.map(esc).join(', ')}</b> face${who.length==1?'s':''} next.</p>
   <div class=cards>${ch.map(k=>`<div class=card style="--rc:#ff4d6d" data-bk="${k}"><div class=em>${HE.BOSS[k].e}</div><div class=nm>${HE.BOSS[k].n}</div><div class=desc>${HE.BOSS[k].d}</div></div>`).join('')}</div>`,b=>{
    b.querySelectorAll('[data-bk]').forEach(el=>el.onclick=()=>{send({t:'boss',bi,k:el.dataset.bk});A.play('open');UI.toast(`${HE.BOSS[el.dataset.bk].e} Sent. Your rivals face ${HE.BOSS[el.dataset.bk].n}.`,'#ffd75e');UI.closeModal();done()})});
}
// before a boss shift starts, wait for the picker (max 30s)
VS.shiftReady=function(R){if(!VS.active)return true;const bi=Math.floor(R.shift/3);return !(HE.isBossShift(R.shift)&&st.bossPend[bi])};
VS.waitBoss=function(cb){st.waitCb=cb;const R=HE.run,bi=Math.floor(R.shift/3);showWait(()=>`<b>${esc(nameOf(st.bossPend[bi]))}</b> is choosing your boss...`);
  setTimeout(()=>{if(st.bossPend[bi]){delete st.bossPend[bi];releaseIf(()=>true)}},30000)};

/* =================== deciding the match =================== */
// rank key: finished players by total, then busted players by how far they got and how big that night was, then leavers
function standing(){const R=HE.run;const rows=[];
  const mb=Object.keys(st.myRes).find(k=>st.myRes[k].bust);
  rows.push({id:net.me,name:myName(),fin:st.myFin,bust:mb!=null?+mb:null,night:mb!=null?st.myArr[mb]||0:0,gone:0,total:R?Math.round(R.stats.earned):0});
  for(const id of rivals()){const P=st.P[id],b=bustOf(P);rows.push({id,name:P.name,fin:P.fin,bust:b,night:b!=null?P.arr[b]||0:0,gone:P.gone,total:P.rs?P.rs.total:0})}
  const key=r=>r.fin!=null?[3,r.fin,0]:r.bust!=null?[1,r.bust,r.night]:r.gone?[0,-r.gone,0]:[2,r.total,0];
  rows.forEach(r=>r.alive=r.fin==null&&r.bust==null&&!r.gone);
  rows.sort((a,b)=>{const x=key(a),y=key(b);for(let i=0;i<3;i++)if(x[i]!=y[i])return y[i]-x[i];return 0});
  return rows}
function checkOutcome(){
  if(st.over||!VS.active)return st.over;const rows=standing(),alive=rows.filter(r=>r.alive),fin=rows.filter(r=>r.fin!=null);
  // last one standing, or nobody left playing
  const over=alive.length==0||(alive.length==1&&!fin.length);
  if(!over)return false;
  showResult('final',rows);return true;
}
function showResult(kind,rows){
  const R=HE.run;
  if(kind=='wait'||kind=='waitfinal'){
    const others=rivals().filter(id=>!isOut(st.P[id])).map(nameOf);
    UI.openModal(`<div style="font-size:64px">${kind=='wait'?'💸':'🏁'}</div><h2>${kind=='wait'?'You Busted':'You Made It!'}</h2><p class=evtext>${kind=='wait'?`You're out, but your place isn't settled. Anyone who busts on this same Shift is ranked by how much they earned tonight.`:`Waiting for <b>${others.map(esc).join(', ')}</b> to finish. Everyone who beats THE HOUSE is ranked by total earnings.`}</p><div class=spinner></div><p class=sub>Watch the other machines on the left.</p>
     <div class=row><button class=btn id=vq>Leave the match</button></div>`,b=>{b.querySelector('#vq').onclick=()=>{send({t:'bye'});UI.closeModal();VS.end();UI.exitRun();if(net.host){/* keep the room */}lob.stat='';renderLobby()}});return}
  st.over=true;R&&(R.ended=true);
  const me=rows.findIndex(r=>r.id==net.me),win=me==0,ord=['1st','2nd','3rd','4th'];
  if(win){G.confetti(240);A.fanfare();G.flashScreen('#fff',.5)}else A.play('bust');
  const why=r=>r.fin!=null?`Beat THE HOUSE · ${$m(r.fin)}`:r.bust!=null?`Busted on Shift ${r.bust+1} · that night ${$m(r.night)}`:r.gone?'Left the match':`Last one standing · ${$m(r.total)}`;
  UI.openModal(`<div style="font-size:76px">${win?'🏆':me==1?'🥈':me==2?'🥉':'💸'}</div><h2 style="${win?'':'color:#ff8fa6'}">${win?'VICTORY':ord[me].toUpperCase()+' PLACE'}</h2>
   ${rows.map((r,i)=>`<div class="place ${r.id==net.me?'me':''}"><b class=pos>${ord[i]}</b><div><b>${esc(r.name)}${r.id==net.me?' (you)':''}</b><div class=sub style="margin:0">${why(r)}</div></div><span class=sub style="margin:0">${winsOf(r.id)} Shift${winsOf(r.id)==1?'':'s'} won</span></div>`).join('')}
   <div class=row style="margin-top:12px">${net.host&&net.links.size?'<button class="btn go big" id=rem>Rematch</button>':''}<button class=btn id=vt>Back to Versus</button></div>`,bx=>{
    const rm=bx.querySelector('#rem');if(rm)rm.onclick=()=>{UI.closeModal();VS.end();UI.exitRun();rosterOut();const seed=(Math.random()*2**31)|0;send({t:'start',seed,mk:lob.mk,list:lob.list});begin(seed,lob.mk,lob.list)};
    bx.querySelector('#vt').onclick=()=>{UI.closeModal();VS.end();UI.exitRun();if(!connected())lob.list=null;else if(net.host)rosterOut();lob.stat=connected()?(net.host?'Pick a machine and start a rematch.':'Waiting for the host to start a rematch...'):'';renderLobby()};
  });
}
VS.onRunEnd=function(R,won){/* handled through afterRent */};
})();

HE.UI.boot();
(function(){
  const prompt=document.getElementById('rotate-tip');
  const portrait=matchMedia('(orientation:portrait) and (max-width:550px)');
  let dismissed=false;
  try{dismissed=sessionStorage.getItem('house-edge-orientation')==='seen'}catch(e){}
  function remember(){dismissed=true;try{sessionStorage.setItem('house-edge-orientation','seen')}catch(e){}}
  function dismiss(){remember();if(prompt.open)prompt.close()}
  function update(){
    if(!portrait.matches){if(prompt.open)dismiss();return}
    if(!dismissed && navigator.maxTouchPoints>0 && !prompt.open && prompt.showModal)prompt.showModal();
  }
  document.getElementById('keep-portrait').onclick=dismiss;
  prompt.addEventListener('close',remember);
  portrait.addEventListener('change',update);update();
})();

</script>