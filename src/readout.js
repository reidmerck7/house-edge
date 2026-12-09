<script>
/* House Edge — item readouts: what an item does, in plain words, and what it would do on YOUR run.
   Presentation only. Numbers come from the real scorer run on throwaway copies of the run, so they never
   touch the live run, its RNG, or its save. */
(() => {
'use strict';
const HE = globalThis.HE, UI = HE.UI;
const fmt = n => HE.fmt(Math.round(n));
const $m = n => (n < 0 ? '−$' : '$') + fmt(Math.abs(n));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- 1. glossary: the bold words, explained once ---------- */
const GLOSS = [
  [/adjacent|next to|neighbou?rs/i, 'Adjacent', 'the up to 8 squares touching it, diagonals included.'],
  [/\bgrows?\b|\bgrow\b/i, 'Grow', 'adds to the symbol\'s own coin value for the rest of the run.'],
  [/countdown/i, 'Countdown', 'ticks down once each time the symbol lands, then it triggers.'],
  [/retrigger/i, 'Retrigger', 'the symbol scores again, coins and effects included.'],
  [/\bwild\b/i, 'Wild', 'counts as every tag, so it fits into any Pattern.'],
  [/\beats?\b|eaten/i, 'Eat', 'removes the other symbol from your Bag for good.'],
  [/blast/i, 'Blast', 'knocks symbols off the board for this spin only. They stay in your Bag.'],
  [/destroy/i, 'Destroy', 'removes a symbol from your Bag for good (Steel symbols are safe).'],
  [/spawn/i, 'Spawn', 'adds a new symbol to your Bag.'],
  [/×[\d.]+ ?mult|×[\d.]+ mult/i, '×Mult', 'multiplies the whole Mult total, so it is strongest late in the count.'],
  [/\bpattern/i, 'Pattern', 'a line, column, diagonal, V, corners, checkerboard or full board of symbols sharing a tag.'],
  [/jackpot line/i, 'Jackpot Line', 'a Pattern that runs across every reel.'],
  [/full house/i, 'Full House', 'the entire board shares one tag.'],
  [/machine event/i, 'Machine Event', 'a random modifier on a spin, shown above the reels.'],
  [/\bgild/i, 'Gilded', '+5 coins every time it scores.'],
  [/holo/i, 'Holo', '+1 Mult every time it scores.'],
  [/prismatic|prism/i, 'Prismatic', '×1.5 Mult every time it scores.'],
  [/steel/i, 'Steel', 'can\'t be destroyed or eaten.'],
  [/volatile/i, 'Volatile', '×2 Mult when it scores, 15% chance it explodes.'],
  [/starred/i, 'Starred', 'Patterns that include it give double Mult.'],
  [/nudge/i, 'Nudge', 'slide one reel up or down a square after it lands.'],
  [/\bholds?\b/i, 'Hold', 'keep a reel in place for the next spin.'],
];
function glossFor(text, max = 2) {
  const t = text.replace(/<[^>]+>/g, '');
  return GLOSS.filter(g => g[0].test(t)).slice(0, max);
}

/* ---------- 2. bag and board context ---------- */
const TAGS = () => HE.TAGS;
const tagsOf = s => { const d = HE.SYM[s.k]; if (!d) return []; if (d.wild || s.wildT) return ['*']; return s.e === 'cursed' ? [...new Set([...d.tags, 'Cursed'])] : d.tags; };
const hasTag = (s, t) => { const x = tagsOf(s); return x[0] === '*' || x.includes(t); };
const cells = R => (R.cols || 5) * (R.rows || 3);
const boardSyms = R => R.board ? R.board.flat().filter(s => s && !s.dead) : [];
function tagsMentioned(text) {
  const t = text.replace(/<[^>]+>/g, '');
  return TAGS().filter(tag => new RegExp('\\b' + tag + 's?\\b').test(t));
}
function namesMentioned(text, self) {
  const t = text.replace(/<[^>]+>/g, '');
  const out = [];
  for (const k in HE.SYM) { if (k === self) continue; const n = HE.SYM[k].n; if (n.length > 2 && new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(e?s)?\\b').test(t)) out.push(k); }
  return out.slice(0, 3);
}
const emo = (list, n = 6) => list.slice(0, n).map(s => HE.SYM[s.k].e).join('') + (list.length > n ? '…' : '');
function tagLine(R, tag) {
  const bag = R.bag.filter(s => hasTag(s, tag)), on = boardSyms(R).filter(s => hasTag(s, tag));
  if (!bag.length) return `<b>${tag}</b>: none in your Bag yet.`;
  const per = cells(R) * bag.length / Math.max(1, R.bag.length);
  return `<b>${tag}</b>: ${bag.length} of your ${R.bag.length} ${emo(bag)} · about ${per.toFixed(1)} land per spin${R.board ? ` · ${on.length} showing now` : ''}.`;
}
function needLine(R, text) {
  // "if 4+ Food are on the board" / "3+ Cursed"
  const t = text.replace(/<[^>]+>/g, ''), m = t.match(/(\d+)\+ (\w+?)s? (?:are|symbols)/);
  if (!m) return '';
  const n = +m[1], word = m[2], tag = TAGS().find(x => x.toLowerCase() === word.toLowerCase());
  const w = word.toLowerCase(), pool = tag ? R.bag.filter(s => hasTag(s, tag)) : R.bag.filter(s => s.k === w || HE.SYM[s.k].n.toLowerCase().split(' ').includes(w));
  const p = chanceAtLeast(R.bag.length, pool.length, cells(R), n);
  return `Needs ${n}+ ${tag || word}: with your Bag that happens on about <b>${Math.round(p * 100)}%</b> of spins.`;
}
function chanceAtLeast(N, K, draw, n) { // hypergeometric P(X>=n)
  draw = Math.min(draw, N); if (K < n) return 0;
  const lc = (a, b) => { if (b < 0 || b > a) return -Infinity; let s = 0; for (let i = 0; i < b; i++) s += Math.log(a - i) - Math.log(i + 1); return s; };
  let p = 0; for (let x = n; x <= Math.min(K, draw); x++) p += Math.exp(lc(K, x) + lc(N - K, draw - x) - lc(N, draw));
  return Math.min(1, p);
}
function symFacts(R, k) {
  const d = HE.SYM[k], out = [], N = R.bag.length + 1;
  out.push(`Lands on about <b>${Math.round(Math.min(1, cells(R) / N) * 100)}%</b> of spins once it's in your ${N}-symbol Bag.`);
  if (d.wild) out.push(`Wild, so it can complete a Pattern for any of your tags.`);
  else {
    const mates = d.tags.map(t => [t, R.bag.filter(s => hasTag(s, t)).length]).filter(x => x[1]);
    out.push(mates.length ? `Patterns with: ${mates.map(([t, n]) => `<b>${n}</b> ${t}`).join(', ')} already in your Bag.` : `Nothing in your Bag shares its tags yet, so it won't make Patterns alone.`);
  }
  return out;
}

/* ---------- 3. simulation: the real scorer on throwaway copies ---------- */
const SAMPLES = 36;
const cache = new Map();
function stateKey(R) { return [R.uid, R.bag.length, R.relics.map(r => r.k).join(','), (R.pacts || []).join(','), R.shift, R.money, R.boss || '', JSON.stringify(R.patLv || {})].join('|'); }
function avgPay(R, base, mut) {
  let tot = 0, per = [];
  for (let i = 0; i < SAMPLES; i++) {
    let C; try { C = HE.deserialize(base); } catch (e) { return null; }
    C.phase = 'idle'; C.held = []; C.chipOn = null; C.bet = null; C.mev = null; C.vsJam = 0; C.rigcraft = null;
    C.rs = (0x9E3779B1 * (i + 1)) | 0; C.spin = i % Math.max(1, C.spinsPer || 7);
    if (mut) mut(C);
    let res = null;
    try { if (HE.deal(C)) res = HE.score(C); } catch (e) { res = null; }
    const p = res && Number.isFinite(res.pay) ? res.pay : 0;
    tot += p; per.push(p);
  }
  return { avg: tot / SAMPLES, per };
}
const MUT = {
  rel: k => C => C.relics.push({ k }),
  sym: k => C => C.bag.push(HE.newSym(C, k)),
  pact: k => C => { if (!C.pacts.includes(k)) C.pacts.push(k); if (k === 'borrowed' || k === 'sloth') HE.fixRun && 0; },
  chip: k => C => { C.chipOn = k; },
  sell: i => C => C.relics.splice(i, 1),
};
function sim(kind, k, opt = {}) {
  const R = HE.run; if (!R || !R.bag || !R.bag.length || !MUT[kind]) return null;
  if (R.ended || R.phase === 'won' || R.phase === 'lost') return null;
  const key = stateKey(R) + '#' + kind + ':' + k + (opt.i != null ? '@' + opt.i : '');
  if (cache.has(key)) return cache.get(key);
  let base; try { base = HE.serialize(R); } catch (e) { return null; }
  const bk = stateKey(R) + '#base';
  let A = cache.get(bk); if (!A) { A = avgPay(R, base, null); cache.set(bk, A); }
  const B = avgPay(R, base, kind === 'sell' ? MUT.sell(opt.i) : MUT[kind](k));
  if (!A || !B) return null;
  let up = 0, down = 0; for (let i = 0; i < SAMPLES; i++) { if (B.per[i] > A.per[i] + .5) up++; else if (B.per[i] < A.per[i] - .5) down++; }
  const out = { a: A.avg, b: B.avg, up, down, n: SAMPLES };
  if (cache.size > 400) cache.clear();
  cache.set(key, out); return out;
}
function simLine(kind, k, s) {
  if (!s) return '';
  const R = HE.run, d = s.b - s.a, pct = s.a > 0 ? d / s.a * 100 : 0, rent = HE.rent ? HE.rent(R) : 0;
  if (kind === 'sell') {
    if (Math.abs(d) < Math.max(1, s.a * .01)) return `<div class=fit-sim>Not adding to your typical spin right now. Its value is in what it does outside the payout.</div>`;
    return `<div class=fit-sim>Worth about <b class=${d < 0 ? 'up' : 'dn'}>${$m(-d)}</b> per spin to you right now (${Math.round(-pct)}% of a typical $${fmt(s.a)} spin).</div>`;
  }
  if (Math.abs(d) < Math.max(1, s.a * .04) && s.up + s.down <= 3) return `<div class=fit-sim>Won't change a typical spin's payout with your current Bag. Its value is elsewhere (see above).</div>`;
  const sw = kind === 'sym' ? '' : s.up && s.down ? ` Better on ${s.up} of ${s.n} test spins, worse on ${s.down}.` : s.up ? ` Helps on ${s.up} of ${s.n} test spins.` : ` Worse on ${s.down} of ${s.n} test spins.`;
  const sh = rent > 0 && R.spinsPer ? Math.round(Math.abs(d) * R.spinsPer / rent * 100) : 0;
  const share = kind === 'chip' ? ' Applies to the one spin you play it on.' : sh ? (d >= 0 ? ` Over a Shift that's about ${sh}% of the next rent.` : ` Over a Shift you'd lose about ${sh}% of the next rent.`) : '';
  return `<div class=fit-sim>Typical spin: <b>$${fmt(s.a)}</b> → <b class=${d >= 0 ? 'up' : 'dn'}>$${fmt(s.b)}</b> (${d >= 0 ? '+' : ''}${Math.round(pct)}%).${sw}${share}</div>`;
}

/* ---------- 4. assemble ---------- */
function defOf(kind, k) { return ({ sym: HE.SYM, rel: HE.REL, pact: HE.PACT, fort: HE.FORT, act: HE.ACT, chip: HE.CHIP })[kind]?.[k]; }
function facts(kind, k) {
  const R = HE.run, d = defOf(kind, k); if (!R || !d) return { lines: [], gloss: [] };
  const text = (d.d || '') + ' ' + (d.cost || ''), lines = [];
  if (kind === 'sym') lines.push(...symFacts(R, k));
  const need = needLine(R, text); if (need) lines.push(need);
  for (const tag of tagsMentioned(d.d || '')) lines.push(tagLine(R, tag));
  for (const nk of namesMentioned(d.d || '', k)) { const n = R.bag.filter(s => s.k === nk).length; lines.push(`${HE.SYM[nk].e} ${HE.SYM[nk].n}: ${n ? `you have ${n}` : 'none in your Bag'}.`); }
  return { lines: [...new Set(lines)].slice(0, 3), gloss: glossFor(text) };
}
function html(kind, k, opt = {}) {
  const f = facts(kind, k);
  const g = f.gloss.length ? `<div class=fit-gl>${f.gloss.map(x => `<b>${x[1]}</b>: ${x[2]}`).join('<br>')}</div>` : '';
  const l = f.lines.length ? `<div class=fit-ln>${f.lines.map(x => `<div>${x}</div>`).join('')}</div>` : '';
  return g + l + (opt.sim ? `<div class=fit-sim data-sim="${kind}:${k}${opt.i != null ? ':' + opt.i : ''}"><i>Testing it on your Bag…</i></div>` : '');
}
// card placeholder → filled after the modal opens, so opening a room never waits on the maths
const card = (kind, k) => HE.run ? `<div class=fit data-fit="${kind}:${k}"></div>` : '';
function fill(root) {
  const els = [...root.querySelectorAll('[data-fit]:not([data-done])')]; if (!els.length) return;
  els.forEach(el => { el.dataset.done = 1; const [kind, k] = el.dataset.fit.split(':'); const f = facts(kind, k);
    const lines = f.lines.slice(0, 2);
    el.innerHTML = (lines.length ? `<div class=fit-ln>${lines.map(x => `<div>${x}</div>`).join('')}</div>` : '') + (MUT[kind] ? `<div class=fit-sim data-sim="${kind}:${k}"><i>Testing on your Bag…</i></div>` : ''); });
  runSims(root);
}
let queue = [];
function runSims(root) {
  queue = [...root.querySelectorAll('[data-sim]')];
  const step = () => {
    const el = queue.shift(); if (!el) return;
    if (el.isConnected) { const [kind, k, i] = el.dataset.sim.split(':'); const s = sim(kind, k, { i: i != null ? +i : null }); el.outerHTML = s ? simLine(kind, k, s) : ''; }
    setTimeout(step, 0);
  };
  setTimeout(step, 30);
}
function tip(kind, k, inst, idx) {
  const R = HE.run; if (!R) return '';
  const owned = kind === 'rel' && idx != null && R.relics[idx] && R.relics[idx].k === k;
  const simKind = owned ? 'sell' : MUT[kind] && !(kind === 'sym' && inst) && !(kind === 'pact' && R.pacts.includes(k)) ? kind : null;
  const f = facts(kind, k);
  if (kind === 'sym' && inst) f.lines = f.lines.filter(x => !/^Lands on/.test(x));
  const g = f.gloss.length ? `<div class=fit-gl>${f.gloss.map(x => `<b>${x[1]}</b>: ${x[2]}`).join('<br>')}</div>` : '';
  const l = f.lines.length ? `<div class=fit-ln>${f.lines.map(x => `<div>${x}</div>`).join('')}</div>` : '';
  let s = '';
  if (simKind) { const r = sim(simKind, k, { i: idx }); s = r ? simLine(simKind, k, r) : ''; }
  return (g || l || s) ? `<div class=fit tipfit>${g}${l}${s}</div>` : '';
}
HE.Readout = { card, fill, tip, sim, facts };
})();
</script>
