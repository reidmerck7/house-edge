<script>
/* House Edge — read-only board inspector and scoring receipts */
(() => {
  'use strict';
  const H = globalThis.HE, U = H.UI, G = H.G;
  const B = H.Buildcraft = H.Buildcraft || {};
  const q = s => document.querySelector(s);
  const element = (tag, cls, txt) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt != null) el.textContent = txt;
    return el;
  };
  const cash = n => (n < 0 ? '−$' : '$') + H.fmt(Math.abs(n));
  const num = n => Number.isFinite(n) ? n.toLocaleString('en-US',{maximumFractionDigits:2}) : String(n);
  const signed = n => (n < 0 ? '−' : '+') + num(Math.abs(n));
  const symbol = s => s && H.SYM[s.k];
  const pat = k => H.PAT.find(p => p.k === k)?.n || k;
  const tags = s => {
    const d = symbol(s);
    if (!d || s.dead) return [];
    if (d.wild || s.wildT) return ['Wild'];
    return s.e === 'cursed' ? [...new Set([...d.tags,'Cursed'])] : d.tags;
  };
  const abbr = {Food:'Fd',Beast:'Bs',Gem:'Gm',Tool:'Tl',Lucky:'Lk',Cosmic:'Cs',Chaos:'Ch',Coin:'Cn',Cursed:'Cr',Junk:'Jk',Wild:'W'};
  const loc = (c,r) => Number.isInteger(c) && Number.isInteger(r) ? 'R'+(c+1)+' · '+(r+1) : '';
  const name = s => symbol(s)?.n || 'empty';
  const rect = (ctx,x,y,w,h,r) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h);
  };

  function analyze(R, board = R.board) {
    if (!board) return {matches:[],near:[],risk:[]};
    const view = {board,cols:R.cols,rows:R.rows};
    const matches = H.findPatterns(view), near = H.nearPatterns(view,matches);
    const risk = [];
    const disruptive = new Set(['mouse','cat','shark','dragon','rat','bomb','dynamite','volcano','pickaxe','saw','coffin','ufo','portal','mushroom','gift','mirror','voodoo','pepper','lightning']);
    for (const col of board) for (const s of col) if (s && (disruptive.has(s.k) || symbol(s)?.cd || s.e==='volatile'))
      risk.push(name(s));
    if (R.mev?.k==='termites') risk.push('Termites');
    return {matches,near,risk:[...new Set(risk)]};
  }

  function nudgeView(R,c,dir) {
    if (!R.board || !R.board[c] || ![-1,1].includes(dir)) return null;
    const board = R.board.map(col=>col.slice()), col = board[c];
    const outgoing = dir>0 ? col.pop() : col.shift();
    const hasReserve = !!R.rest?.length;
    const guide = !!H.rigGuide?.(R,c);
    const incoming = guide && hasReserve ? R.rest[0] : null;
    if (dir>0) col.unshift(incoming); else col.push(incoming);
    return {board,outgoing,incoming,unknown:hasReserve&&!guide,forecast:analyze(R,board)};
  }

  function makeReceipt(R, res, cells, relics, priorMoney) {
    const lines = [], patternTotals = new Map(), sources = new Set();
    let retriggers=0, gone=0, returned=0;
    const source = e => (e.rel != null ? relics[e.rel] : cells[e.c]?.[e.r]) || '';
    const location = e => loc(e.c,e.r);
    const add = (label, value, kind) => { if(lines.length<700) lines.push({label,value,kind}); };
    for (const e of res.ev) {
      switch (e.t) {
        case 'sym': case 'coin':
          if (e.n) add(source(e)||'Bonus coins',signed(e.n)+' coins','coins'); break;
        case 'mult': case 'xmult':
          add(e.lab||source(e)||'Multiplier',(e.t==='xmult'?'×'+num(e.n):signed(e.n))+' Mult → '+num(e.M),'mult'); break;
        case 'pat':{
          const label=(e.n||pat(e.k))+' · '+e.tag;
          patternTotals.set(label,(patternTotals.get(label)||0)+1);
          add(label,e.cells.map(([c,r])=>loc(c,r)).join(' / '),'pat'); break;}
        case 'relic':
          sources.add(relics[e.i]||'Relic'); break;
        case 'retrig':
          retriggers++;add(source(e)||'Symbol retrigger',location(e),'retrig');break;
        case 'destroy':
          if(e.tmp) returned++; else gone++;
          add(H.SYM[e.k]?.n||source(e)||'Symbol',e.tmp?'Blasted off board · returns to bag':'Destroyed · removed if in bag','bag'); break;
        case 'eat':
          gone++;add(source(e)||'Symbol','Eaten by '+(cells[e.fc]?.[e.fr]||'another symbol'),'bag');break;
        case 'detonate':
          gone++;add(H.SYM[e.k]?.n||source(e)||'Symbol','Detonated · '+signed(e.n)+' coins','bag');break;
        case 'xform':
          add(source(e)||'Symbol','Became '+(H.SYM[e.k]?.n||'a new symbol'),'bag');
          if (cells[e.c]) cells[e.c][e.r]=H.SYM[e.k]?.n||''; break;
        case 'spawn':
          add(H.SYM[e.k]?.n||'New symbol','Added to bag','bag');break;
        case 'mev':
          add(H.MEV[e.k]?.n||'Machine event',e.p>1?'Power ×'+e.p:'Machine event','adjust');break;
        case 'toss':
          add('Coin Toss',e.win?'Payout ×2':'Payout ×0.75','adjust');break;
        case 'boss':
          add(e.lab||'House rule',signed(e.n)+(e.C!=null?' coins':' savings'),'adjust');break;
        case 'pmod':
          add(e.lab||'Payout adjustment',e.f!=null?'Payout ×'+num(e.f):'','adjust');break;
        case 'payout':
          add('Final payout',cash(e.pay),'total');break;
        default:
          if(e.lab)add(e.lab,e.n==null?'':signed(e.n),'adjust');
      }
    }
    const raw=Math.max(0,Math.floor(res.C*res.M));
    return {shift:R.shift+1,spin:R.spin,coins:res.C,mult:res.M,raw,pay:res.pay,bank:R.money-priorMoney,
      patterns:[...patternTotals],relics:[...sources],retriggers,gone,returned,lines};
  }
  const score = H.score;
  H.score = function(R,...args){
    if(R.phase!=='decide')return score.call(this,R,...args);
    const cells=R.board.map(col=>col.map(s=>symbol(s)?.n || ''));
    const relics=R.relics.map(r=>H.REL[r.k]?.n||'');
    const priorMoney=R.money;
    const res=score.call(this,R,...args);
    if(res) R.lastReceipt=makeReceipt(R,res,cells,relics,priorMoney);
    return res;
  };

  const css = element('style');
  css.textContent = `
  .bc-inspect{margin-top:10px; width:100%}
  .bc-preview-mini{font:700 10px var(--fu);margin:7px 0;color:var(--dim);text-align:center}
  .bc-panel{width:min(690px,calc(100% - 30px));max-height:min(82dvh,730px);overflow:auto;padding:clamp(16px,3vw,28px);background:linear-gradient(140deg,#27152e,#130a19 72%);color:var(--ink);overscroll-behavior:contain}
  .bc-panel[open]{display:block}
  .bc-panel::backdrop{background:rgba(9,3,12,.82)}
  .bc-panel h2{color:var(--gold2);margin:.2em 0 .3em;text-align:left;font-size:clamp(23px,5vw,32px)}
  .bc-panel h3{font:800 11px var(--fu);letter-spacing:.16em;text-transform:uppercase;color:var(--gold);margin:18px 0 8px}
  .bc-panel p{margin:6px 0 12px;color:var(--dim)}
  .bc-panel b{color:var(--gold2)}
  .bc-panel .btn{min-height:38px}
  .bc-panel .btn[aria-pressed=true]{border-color:var(--cyan);color:var(--cyan)}
  .bc-panel :focus-visible,.bc-inspect:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
  .bc-head,.bc-line{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .bc-list{list-style:none;padding:0;margin:0}
  .bc-line{padding:6px 4px;border-top:1px solid rgba(232,198,106,.18)}
  .bc-line span:last-child{text-align:right;color:var(--gold2)}
  .bc-line[data-kind=mult] span:last-child{color:var(--pink)}
  .bc-line[data-kind=bag] span:last-child{color:var(--cyan)}
  .bc-summary{display:flex;flex-wrap:wrap;gap:6px}
  .bc-summary span,.bc-tag{display:inline-block;background:#130919;border:1px solid var(--gold3);border-radius:10px;padding:2px 7px;color:var(--ink)}
  .bc-tag{border-color:var(--tag,var(--gold3));color:var(--tag,var(--gold2));font-size:10px;line-height:1.5}
  .bc-actions{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
  .bc-cells{display:grid;gap:3px;grid-template-columns:repeat(var(--reels),minmax(0,1fr))}
  .bc-cell{background:#170c1c;min-width:0;border:1px solid #65435b;border-radius:4px;display:grid;align-content:start;justify-items:center;gap:2px;padding:4px;font-size:12px;overflow-wrap:anywhere;text-align:center}
  .bc-cell strong{font-weight:800;line-height:1.2}
  .bc-cell[data-hit]{border-color:var(--gold);box-shadow:inset 0 0 0 1px #5f4827}
  .bc-cell[data-near]{border-style:dashed;border-color:var(--cyan)}
  .bc-cell small{color:var(--dim)}
  .bc-panel details{margin-top:12px}
  .bc-panel summary{padding:8px 0;color:var(--gold2);cursor:pointer}
  @media (max-width:950px),(pointer:coarse) and (max-height:550px){
    .bc-panel{max-height:min(87dvh,660px)}
    .bc-inspect{margin-top:0}
  }
`;
  document.head.append(css);
  const panel = element('dialog','deco bc-panel');
  panel.setAttribute('aria-labelledby','bc-title');
  panel.id='bc-inspector';
  document.body.append(panel);
  let origin, selection = null, mode = 'board';
  panel.addEventListener('close',()=>{
    selection=null;
    if(origin?.isConnected) origin.focus({preventScroll:true});
  });
  panel.addEventListener('click',e=>{if(e.target===panel){const box=panel.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close()}});
  // Existing global shortcuts cash out on Enter/Space; keep native dialog controls isolated.
  addEventListener('keydown',e=>{
    if(!panel.open)return;
    if(['Enter','Space','Escape','KeyA','KeyB'].includes(e.code)){
      e.stopImmediatePropagation();
      if(e.code==='Escape'){e.preventDefault();panel.close();}
    }
  },true);
  function button(txt, callback, pressed) {
    const b=element('button','btn sm',txt);
    b.type='button';
    if(pressed!=null)b.setAttribute('aria-pressed',String(pressed));
    b.addEventListener('click',callback);
    return b;
  }
  function dotted(cells,status){
    return cells.some(([c,r])=>c===status[0]&&r===status[1]);
  }
  function lineList(container, rows){
    const list=element('ul','bc-list');
    for(const [label,value,kind] of rows){
      const li=element('li','bc-line');
      if(kind)li.dataset.kind=kind;
      li.append(element('span','',label),element('span','',value));
      list.append(li);
    }
    container.append(list);
  }
  function text(container,t,cls){container.append(element('p',cls,t));}
  function title(container,t){container.append(element('h3',null,t));}
  function tileGrid(container,R,board,info){
    const grid=element('div','bc-cells');
    grid.style.setProperty('--reels',R.cols);
    const miss=info.near[0];
    for(let r=0;r<R.rows;r++)for(let c=0;c<R.cols;c++){
      const s=board[c]?.[r], sym=symbol(s), square=element('div','bc-cell');
      square.append(element('small',null,loc(c,r)),element('strong',null,sym?sym.e+' '+sym.n:'—'));
      if(info.matches.some(p=>dotted(p.cells,[c,r])))square.dataset.hit='1';
      else if(miss&&dotted(miss.cells,[c,r]))square.dataset.near='1';
      for(const tag of tags(s)){
        const chip=element('span','bc-tag',tag);
        chip.style.setProperty('--tag',H.TAGCOL[tag]||'#ffe28a');
        square.append(chip);
      }
      grid.append(square);
    }
    container.append(grid);
  }
  function boardPanel(R){
    if(R.boss==='blackout'&&R.phase==='decide'){
      text(panel,'Blackout masks the reels. The Inspector will reveal them once they score.');
      return;
    }
    if(!R.board||G.reel){text(panel,'Spin first to reveal symbols and nearby patterns.');return}
    if(R.phase!=='decide'){text(panel,'Last board. Spin again to forecast a payout.');}
    const info=analyze(R);
    tileGrid(panel,R,R.board,info);
    title(panel,'Current matches on the board');
    if(info.matches.length)lineList(panel,info.matches.map(p=>[pat(p.k)+' · '+p.tag,p.cells.map(([c,r])=>loc(c,r)).join(' / '),'pat']));
    else text(panel,'No complete pattern yet.');
    if(info.near.length){
      title(panel,'One symbol away');
      lineList(panel,info.near.slice(0,6).map(p=>[pat(p.k)+' · '+p.tag,'Needs '+p.tag+' at '+loc(...p.gap),'pat']));
    }
    text(panel,info.risk.length?'Board matches are provisional. These can change a board before patterns score: '+info.risk.join(', ')+'.':'Board matches are not payout predictions. Coin rolls, relics, and wagers resolve when you pay out.');
    if(R.phase!=='decide'||!R.nudges)return;
    title(panel,'Nudge forecast · '+R.nudges+' left');
    text(panel,'Choose a direction to inspect it without spending a nudge. A Guide rig reveals a reserve symbol.');
    const controls=element('div','bc-actions');
    for(let c=0;c<R.cols;c++)for(const dir of [-1,1]){
      const key=c+':'+dir;
      const b=button('Reel '+(c+1)+' '+(dir<0?'↑':'↓'),()=>{
        selection=key; render(false);
        panel.querySelector('[data-nudge="'+key+'"]')?.focus({preventScroll:true});
      },selection===key);
      b.setAttribute('aria-label','Forecast reel '+(c+1)+' '+(dir<0?'up':'down'));
      b.dataset.nudge=key;
      controls.append(b);
    }
    panel.append(controls);
    if(selection){
      const [c,dir] = selection.split(':').map(Number), view=nudgeView(R,c,dir);
      if (!view) return;
      const inLabel=view.incoming?name(view.incoming):view.unknown?'Unseen reserve symbol':'Empty space';
      text(panel,'Reel '+(c+1)+' '+(dir<0?'up':'down')+' · out: '+name(view.outgoing)+' · in: '+inLabel+'.');
      const before=new Set(info.matches.map(p=>p.k+key(p.cells)));
      const after=new Set(view.forecast.matches.map(p=>p.k+key(p.cells)));
      const gained=view.forecast.matches.filter(p=>!before.has(p.k+key(p.cells))).map(p=>pat(p.k)+' ('+p.tag+')');
      const lost=info.matches.filter(p=>!after.has(p.k+key(p.cells))).map(p=>pat(p.k)+' ('+p.tag+')');
      text(panel,(gained.length?'Known gains: '+gained.join(', ')+'. ':'No new match is guaranteed by the visible tiles. ')+(lost.length?'Matches at risk: '+lost.join(', ')+'.':'No current match is broken by the known move.'));
      tileGrid(panel,R,view.board,view.forecast);
    }
  }
  function receiptPanel(R){
    const rec=R.lastReceipt;
    if (!rec){text(panel,'No completed spin in this run yet.');return}
    text(panel,'Shift '+rec.shift+' · Spin '+rec.spin,'lbl');
    const row=element('div','bc-summary');
    row.append(element('span',null,num(rec.coins)+' coins × '+num(rec.mult)+' Mult = '+cash(rec.raw)),element('span',null,'Paid '+cash(rec.pay)));
    if(rec.bank!==rec.pay)row.append(element('span',null,'Net savings change '+cash(rec.bank)));
    panel.append(row);
    title(panel,'What scored');
    const rows=rec.patterns.map(([k,n])=>[k,n>1?'×'+n:'Hit','pat']);
    rows.push(['Retriggers',String(rec.retriggers),'retrig'],['Relics activated',rec.relics.join(', ')||'None','mult']);
    rows.push(['Removed permanently',String(rec.gone),'bag'],['Blasted away for this spin',String(rec.returned),'bag']);
    lineList(panel,rows);
    const log=element('details');
    log.append(element('summary',null,'Event-by-event receipt'));
    lineList(log,rec.lines.map(e=>[e.label,e.value,e.kind]));
    panel.append(log);
  }
  function render(focus=false){
    const R=H.run;
    if(!R)return;
    const scroll=panel.scrollTop;
    const head=element('header','bc-head');
    const label=element('h2',null,mode==='board'?'Reel Inspector':'Spin Receipt');label.id='bc-title';
    const close=button('Close',()=>panel.close());close.setAttribute('aria-label','Close reel inspector');
    head.append(label,close);
    const nav=element('nav','bc-actions');
    const bb=button('Board',()=>{mode='board';render(false);panel.querySelector('[data-tab=board]')?.focus()},mode==='board');bb.dataset.tab='board';
    const br=button('Last payout',()=>{mode='receipt';render(false);panel.querySelector('[data-tab=receipt]')?.focus()},mode==='receipt');br.dataset.tab='receipt';br.disabled=!R.lastReceipt;
    nav.append(bb,br);
    panel.replaceChildren(head,nav);
    if(mode==='receipt') receiptPanel(R);
    else boardPanel(R);
    if(focus)close.focus({preventScroll:true});
    else panel.scrollTop=scroll;
  }
  B.inspect = function(which='board', from=document.activeElement){
    if(!H.run || G.reel || U.busy)return;
    origin=from;mode=which;selection=null;
    render();
    if(!panel.open)panel.showModal();
    render(true);
  };

  const mini=element('p','bc-preview-mini');
  mini.setAttribute('aria-live','polite');
  q('#leftpanel').append(mini);
  const inspector = () => {
    const b=button('Inspect reels',e=>B.inspect('board',e.currentTarget));
    b.classList.add('bc-inspect');b.setAttribute('aria-haspopup','dialog');
    return b;
  };
  const desktop=inspector(), mobile=inspector();
  q('#leftpanel').append(desktop);
  q('#phone-tools').append(mobile);
  const modal=q('#modal');
  const syncModal = () => {
    const R=H.run;
    if(!R?.lastReceipt||modal.hidden||!['pick','rent','doors','shop','bossreward','won','over'].includes(R.phase))return;
    const content=q('#modal .mbox');
    if(!content.children.length||content.querySelector('[data-bc-receipt]'))return;
    const wrap=element('div','row'), btn=button('Last spin receipt',e=>B.inspect('receipt',e.currentTarget));
    btn.dataset.bcReceipt='1';btn.setAttribute('aria-haspopup','dialog');
    wrap.append(btn);content.append(wrap);
  };
  new MutationObserver(syncModal).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});

  const tile = G.tile;
  G.tile = function(ctx,s,cx,cy,size,o={}){
    tile.call(this,ctx,s,cx,cy,size,o);
    if(o.hidden||o.noVal||G.reel||!H.run||!['decide','idle','pick'].includes(H.run.phase))return;
    const S=size*(o.scale||1), all=tags(s);
    if(S<23||!all.length)return;
    const font=Math.min(11,Math.max(8,S*.11));
    const shown=S<36?all.slice(0,1):all;
    const x=cx-S/2+Math.max(3,S*.07);
    let left=x;
    const y=cy+S/2-font-4;
    ctx.save();
    ctx.globalAlpha=o.alpha ?? 1;
    ctx.textBaseline='middle';ctx.textAlign='left';ctx.font='800 '+font+'px '+(S>75?'Outfit,sans-serif':'sans-serif');
    for(const tag of shown){
      const label=S>=88&&shown.length===1?tag:(abbr[tag]||tag.slice(0,2));
      const w=ctx.measureText(label).width+6;
      rect(ctx,left,y,w,font+3,3);
      ctx.fillStyle='rgba(30,13,33,.94)';ctx.fill();
      ctx.fillStyle=H.TAGCOL[tag]||'#ffe28a';ctx.fillText(label,left+3,y+(font+3)/2);
      left+=w+2;
    }
    ctx.restore();
  };
  function drawMatches(info){
    const ctx=G.cx,L=G.L;
    if(!ctx||!L||L.cs<23)return;
    ctx.save();
    ctx.setTransform(G.dpr,0,0,G.dpr,0,0);
    ctx.translate(L.cx,L.cy);ctx.scale(G.zoom,G.zoom);ctx.translate(-L.cx,-L.cy);
    const present=new Set();
    for(const p of info.matches)for(const [c,r] of p.cells)present.add(c+':'+r);
    ctx.lineWidth=L.compact?1.25:1.6;
    ctx.strokeStyle='rgba(248,216,125,.74)';
    for(const id of present){
      const [c,r]=id.split(':').map(Number), point=G.cellXY(c,r);
      const pad=Math.max(3,L.cs*.068), S=L.cs-2*pad;
      rect(ctx,point.x-S/2,point.y-S/2,S,S,Math.max(4,S*.13));ctx.stroke();
    }
    const candidate=info.near[0];
    if(candidate){
      const [c,r]=candidate.gap, point=G.cellXY(c,r), S=L.cs-Math.max(10,L.cs*.22);
      ctx.setLineDash([3,3]);ctx.strokeStyle='rgba(127,240,255,.9)';
      rect(ctx,point.x-S/2,point.y-S/2,S,S,Math.max(4,S*.12));ctx.stroke();
      ctx.setLineDash([]);
      if(L.cs>=40){const fs=Math.max(9,Math.min(12,L.cs*.1));ctx.font='800 '+fs+'px Outfit,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        const t='1 AWAY',w=ctx.measureText(t).width+10;ctx.fillStyle='rgba(3,18,24,.92)';rect(ctx,point.x-w/2,point.y-fs*.8,w,fs*1.6,3);ctx.fill();
        ctx.fillStyle='#9ff4ff';ctx.fillText(t,point.x,point.y+.5)}
    }
    ctx.restore();
  }

  const draw=G.draw;
  let stamp='', cached=null;
  G.draw=function(...args){
    const out=draw.apply(this,args), R=H.run;
    const canRead=R && R.phase==='decide' && !G.reel && !U.busy && modal.hidden && R.boss!=='blackout' && R.board;
    if(canRead){
      const sig=R.board.map(col=>col.map(s=>s?s.u+'/'+s.k+'/'+s.e+'/'+(s.wildT||0):'-').join(',')).join('|');
      if(sig!==stamp||!cached){stamp=sig;cached=analyze(R)}
      drawMatches(cached);
      const m=cached.matches.length,n=cached.near.length;
      const status=m+' match'+(m===1?'':'es')+(n?' · '+n+' near':'')+(m||n?' · scoring effects can still change them':'');
      if(mini.textContent!==status)mini.textContent=status;
    }else if(mini.textContent){mini.textContent='';}
    const disabled=!!(U.busy||G.reel||!R);
    if(desktop.disabled!==disabled)desktop.disabled=mobile.disabled=disabled;
    return out;
  };
  B.previewBoard=analyze;
  B.previewNudge=nudgeView;
})();


</script>