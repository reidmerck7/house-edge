/* HOUSE EDGE — game data
   Every symbol / relic / active / fortune is data plus small effect functions that
   use one shared vocabulary (the scoring context "x", see engine.js):
     x.addC(n)        add coins to the symbol currently scoring
     x.mult(n)        +Mult        x.xmult(f)   ×Mult
     x.adj()          alive neighbours [{c,r,s}]   x.adjT(tag) neighbours with tag
     x.destroy(c,r)   x.consume(c,r)  x.spawn(k)  x.transform(c,r,k)
     x.grow(sym,n)    x.retrig(c,r)   x.count(tag) x.val(sym) x.rand()
   Rarity: 0 Common, 1 Uncommon, 2 Rare, 3 Legendary. */
const HE = globalThis.HE = globalThis.HE || {};

HE.RARITY = [
  {n:'Common',    c:'#e9dcc0'},
  {n:'Uncommon',  c:'#4fe39a'},
  {n:'Rare',      c:'#4cb8ff'},
  {n:'Legendary', c:'#ff5fd2'}];
HE.TAGS = ['Food','Beast','Gem','Tool','Lucky','Cosmic','Chaos','Coin','Cursed','Junk'];
HE.TAGCOL = {Food:'#ff7a59',Beast:'#d9a066',Gem:'#5ee7ff',Tool:'#c0c6d0',Lucky:'#57e389',Cosmic:'#b18cff',Chaos:'#ffcc33',Coin:'#ffd75e',Cursed:'#ff4d6d',Junk:'#8c8c8c',Wild:'#ffffff'};

/* ---------------- SYMBOLS ---------------- */
HE.SYM = {};
function S(k,n,e,tags,v,r,d,fx,o){HE.SYM[k]=Object.assign({k,n,e,tags,v,r,d,fx},o||{})}
const pickOf=(x,list)=>list.length?list[Math.floor(x.rand()*list.length)]:null;

// FOOD — the Orchard archetype: grow over time
S('cherry','Cherry','🍒',['Food'],1,0,'+1 coin for each adjacent <b>Food</b>.',x=>x.addC(x.adjT('Food').length));
S('lemon','Lemon','🍋',['Food'],2,0,'Sour, but it pays.');
S('strawberry','Strawberry','🍓',['Food'],1,0,'<b>Grows</b> +1 when next to another <b>Food</b>.',x=>{if(x.adjT('Food').length)x.grow(x.sym,1)});
S('grapes','Grapes','🍇',['Food'],2,1,'When <b>destroyed</b> or blasted, bursts for good and <b>spawns</b> 2 Cherries.',null,{die:x=>{x.spawn('cherry');x.spawn('cherry')}});
S('seed','Seed','🌱',['Food'],0,0,'<b>Countdown</b> 5: sprouts into a random Uncommon or Rare <b>Food</b>.',null,
  {cd:5,cdFx:(x,c,r)=>{const L=Object.values(HE.SYM).filter(d=>d.tags.includes('Food')&&d.r>=1&&d.r<=2&&!d.noPool);x.transform(c,r,pickOf(x,L).k)}});
S('watermelon','Watermelon','🍉',['Food'],3,1,'+1 Mult if 4+ <b>Food</b> are on the board.',x=>{if(x.count('Food')>=4)x.mult(1)});
S('peach','Peach','🍑',['Food'],1,1,'<b>Grows</b> +1 every time it scores.',x=>x.grow(x.sym,1));
S('pineapple','Pineapple','🍍',['Food'],2,2,'Adjacent <b>Food</b> <b>grow</b> +1.',x=>x.adjT('Food').forEach(a=>x.grow(a.s,1)));
S('pear','Golden Pear','🍐',['Food'],4,2,'×1.5 Mult if 6+ <b>Food</b> are on the board.',x=>{if(x.count('Food')>=6)x.xmult(1.5)});
S('cheese','Cheese','🧀',['Food'],2,0,'+2 coins if next to a <b>Beast</b>. Mice love it.',x=>{if(x.adjT('Beast').length)x.addC(2)});
S('egg','Egg','🥚',['Food'],1,0,'<b>Countdown</b> 4: hatches into a Chick.',null,{cd:4,cdFx:(x,c,r)=>x.transform(c,r,'chick')});
S('cake','Cake','🎂',['Food'],0,3,'+1 Mult for every 2 <b>Food</b> on the board.',x=>x.mult(Math.floor(x.count('Food')/2)));

// BEAST — the Food Chain archetype: eat neighbours, keep their value
S('mouse','Mouse','🐭',['Beast'],1,0,'<b>Eats</b> an adjacent <b>Food</b> and <b>grows</b> +3.',x=>{const t=pickOf(x,x.adjT('Food').filter(a=>a.s.k!='fish'));if(t){x.consume(t.c,t.r);x.grow(x.sym,3)}});
S('cat','Cat','🐱',['Beast'],2,1,'<b>Eats</b> an adjacent Mouse or Fish and gains its value +3.',x=>{const t=pickOf(x,x.adj().filter(a=>a.s.k=='mouse'||a.s.k=='fish'));if(t){const v=x.consume(t.c,t.r);x.grow(x.sym,Math.max(0,v)+3)}});
S('fish','Fish','🐟',['Beast','Food'],2,0,'Swims. Gets eaten. Circle of life.');
S('chick','Chick','🐣',['Beast'],1,0,'<b>Countdown</b> 5: grows into a Hen.',null,{cd:5,cdFx:(x,c,r)=>x.transform(c,r,'hen')});
S('hen','Hen','🐔',['Beast'],3,1,'30% chance each spin to lay an Egg into your Bag.',x=>{if(x.chance(.3))x.spawn('egg')});
S('rabbit','Rabbit','🐇',['Beast','Lucky'],1,1,'20% chance to <b>spawn</b> another Rabbit.',x=>{if(x.chance(.2))x.spawn('rabbit')});
S('shark','Shark','🦈',['Beast'],3,2,'<b>Eats</b> an adjacent <b>Beast</b> and <b>grows</b> +5.',x=>{const t=pickOf(x,x.adjT('Beast').filter(a=>a.s.k!='shark'&&a.s.k!='dragon'));if(t){x.consume(t.c,t.r);x.grow(x.sym,5)}});
S('dragon','Dragon','🐉',['Beast','Cosmic'],5,3,'<b>Eats</b> the most valuable adjacent symbol and gains 2× its value.',x=>{const L=x.adj().filter(a=>a.s.k!='dragon');if(!L.length)return;L.sort((a,b)=>x.val(b.s)-x.val(a.s));const v=x.consume(L[0].c,L[0].r);x.grow(x.sym,Math.max(0,v)*2)});
S('blackcat','Black Cat','🐈‍⬛',['Beast','Cursed'],-2,1,'<b>Lucky</b> symbols on the board score double.',null,{aura:'blackcat'});

// GEM — the Solitaire archetype: few, valuable pieces
S('geode','Geode','🪨',['Gem'],1,0,'When <b>destroyed</b> or blasted, breaks open for good and <b>spawns</b> 2 random <b>Gems</b>.',null,{die:x=>{const L=['ring','orb','amulet','geode','diamond'];for(let i=0;i<2;i++)x.spawn(pickOf(x,L))}});
S('ring','Ring','💍',['Gem'],4,1,'+2 coins for each adjacent <b>Gem</b>.',x=>x.addC(2*x.adjT('Gem').length));
S('diamond','Diamond','💎',['Gem'],8,2,'×1.5 Mult if it is the only <b>Gem</b> on the board.',x=>{if(x.count('Gem')==1)x.xmult(1.5)});
S('orb','Crystal Ball','🔮',['Gem','Cosmic'],2,1,'+1 Mult for each <b>Gem</b> on the board.',x=>x.mult(x.count('Gem')));
S('amulet','Evil Eye','🧿',['Gem','Lucky'],2,1,'+3 coins for each adjacent <b>Cursed</b> symbol.',x=>x.addC(3*x.adjT('Cursed').length));
S('crown','Crown','👑',['Gem'],10,3,'×2 Mult. Adjacent <b>Gems</b> <b>retrigger</b>.',x=>{x.xmult(2);x.adjT('Gem').forEach(a=>x.retrig(a.c,a.r))});

// TOOL — the Demolition archetype: destroy for payouts, refill with spawners
S('bomb','Bomb','💣',['Tool'],0,1,'<b>Blasts</b> adjacent symbols off the board for this spin and gains 3× their value. Junk and Cursed except Debt are blown away for good. Chain reacts!',x=>{x.explode(x.c,x.r,x.adj(),3)},{boom:1});
S('dynamite','Dynamite','🧨',['Tool'],0,2,'<b>Blasts</b> every symbol in its row off the board for this spin and gains 4× their value. Junk and Cursed except Debt are blown away for good.',x=>{x.explode(x.c,x.r,x.row(),4)},{boom:1});
S('pickaxe','Pickaxe','⛏️',['Tool'],1,0,'<b>Destroys</b> an adjacent Geode. +1 Mult for each Geode it breaks.',x=>{const t=pickOf(x,x.adj().filter(a=>a.s.k=='geode'));if(t){x.destroy(t.c,t.r);x.mult(1)}});
S('hammer','Hammer','🔨',['Tool'],1,1,'+1 coin for every symbol <b>destroyed</b> this run.',x=>x.addC(x.R.stats.destroyed));
S('magnet','Magnet','🧲',['Tool'],1,0,'+2 coins for each <b>Coin</b> on the board.',x=>x.addC(2*x.count('Coin')));
S('wrench','Wrench','🔧',['Tool'],1,1,'Adjacent <b>Tools</b> <b>retrigger</b>.',x=>x.adjT('Tool').forEach(a=>x.retrig(a.c,a.r)));

// LUCKY
S('clover','Clover','🍀',['Lucky'],1,1,'Each adjacent symbol has a 25% chance to <b>retrigger</b>.',x=>x.adj().forEach(a=>{if(x.chance(.25))x.retrig(a.c,a.r)}));
S('seven','Lucky Seven','7️⃣',['Lucky'],7,2,'If 3+ Sevens are on the board: ×7 Mult (once per spin).',x=>{if(x.count('seven',1)>=3&&!x.flag('sevens')){x.setFlag('sevens');x.xmult(7)}});
S('ladybug','Ladybug','🐞',['Lucky','Beast'],1,0,'+1 coin for each <b>Lucky</b> symbol on the board.',x=>x.addC(x.count('Lucky')));
S('ticket','Scratch Ticket','🎟️',['Lucky'],1,0,'<b>Countdown</b> 4: pays out big, then is used up.',null,{cd:4,cdFx:(x,c,r)=>{x.bonusC(c,r,12*(x.R.shift+1));x.destroy(c,r)}});
S('rainbow','Rainbow','🌈',['Lucky'],2,3,'<b>Wild</b>: counts as every tag. +2 Mult.',x=>x.mult(2),{wild:1});

// COSMIC — the Retrigger archetype
S('star','Star','⭐',['Cosmic'],1,0,'+1 coin for each <b>Cosmic</b> symbol on the board (Classic solo: up to +3 per trigger; regular draft and shop offers use Uncommon odds).',x=>{const n=x.count('Cosmic');x.addC(HE.balanceLabOn(x.R)?Math.min(3,n):n)});
S('moon','Moon','🌙',['Cosmic'],1,1,'<b>Retriggers</b> the other symbols in its row.',x=>x.row().forEach(a=>{if(a.s.k!='moon'&&a.s.k!='sun')x.retrig(a.c,a.r)}));
S('sun','Sun','☀️',['Cosmic'],2,2,'<b>Retriggers</b> the other symbols in its column. Next to a Moon: ×3 Mult (Eclipse).',
  x=>{x.col().forEach(a=>{if(a.s.k!='moon'&&a.s.k!='sun')x.retrig(a.c,a.r)});if(x.adj().some(a=>a.s.k=='moon')&&!x.flag('eclipse')){x.setFlag('eclipse');x.xmult(3,'ECLIPSE')}});
S('comet','Comet','☄️',['Cosmic'],2,1,'<b>Retriggers</b> a random symbol twice.',x=>{const t=pickOf(x,x.all().filter(a=>a.s!==x.sym&&a.s.k!='comet'));if(t){x.retrig(t.c,t.r);x.retrig(t.c,t.r)}});
S('planet','Planet','🪐',['Cosmic'],2,2,'Each Pattern type it is part of levels up permanently (once per spin).',null,{planet:1});
S('galaxy','Galaxy','🌌',['Cosmic'],3,3,'<b>Retriggers</b> every other <b>Cosmic</b> symbol on the board.',x=>x.all().forEach(a=>{if(a.s!==x.sym&&a.s.k!='galaxy'&&x.has(a.s,'Cosmic'))x.retrig(a.c,a.r)}));

// CHAOS
S('die','Die','🎲',['Chaos'],0,0,'Scores 1 to 6 coins.',x=>x.addC(x.roll(6)));
S('joker','Joker','🃏',['Chaos'],1,1,'<b>Wild</b>: counts as every tag.',null,{wild:1});
S('mirror','Mirror','🪞',['Chaos'],0,1,'Copies the effect of the symbol to its left.',x=>{const L=x.at(x.c-1,x.r);if(L&&L.k!='mirror'){x.addC(x.base(L));const d=HE.SYM[L.k];if(d.fx)d.fx(x)}});
S('minislot','Mini Slot','🎰',['Chaos'],0,2,'1 in 3 chance: +4 Mult.',x=>{if(x.chance(1/3))x.mult(4)});
S('portal','Portal','🌀',['Chaos'],1,2,'Turns an adjacent Common into a random Rare.',x=>{const t=pickOf(x,x.adj().filter(a=>HE.SYM[a.s.k].r==0&&!HE.SYM[a.s.k].noPool));if(t){const L=Object.values(HE.SYM).filter(d=>d.r==2&&!d.noPool&&x.unlocked(d.k));const p=pickOf(x,L);if(p)x.transform(t.c,t.r,p.k)}});

// COIN — economy
S('coin','Coin','🪙',['Coin'],1,0,'Plain, honest money.');
S('cash','Cash','💵',['Coin'],2,0,'+1 coin for each adjacent <b>Coin</b>.',x=>x.addC(x.adjT('Coin').length));
S('moneybag','Money Bag','💰',['Coin'],2,1,'<b>Grows</b> +1 every time it scores.',x=>x.grow(x.sym,1));
S('piggy','Piggy','🐷',['Coin','Beast'],0,1,'<b>Grows</b> +2 each time it lands. When <b>destroyed</b> or blasted, smashes open for good and pays 3× its value.',x=>x.grow(x.sym,2),{die:(x,s,c,r)=>x.bonusC(c,r,3*Math.max(0,x.val(s)))});
S('bank','Bank','🏦',['Coin'],3,2,'+1 Mult for every 4 <b>Coins</b> in your Bag.',x=>x.mult(Math.floor(x.bagCount(s=>x.has(s,'Coin'))/4)));

// CURSED — the Bad Omen archetype
S('debt','Debt','📉',['Cursed'],-5,0,'Owed to the Shark. Can only be removed by paying him back.',null,{noPool:1,noRemove:1});
S('skull','Skull','💀',['Cursed'],-2,0,'Adjacent symbols get +2 coins.',null,{aura:'skull'});
S('spider','Spider','🕷️',['Cursed','Beast'],-1,1,'Each spin it appears, <b>spawns</b> a Web.',x=>x.spawn('web'));
S('web','Web','🕸️',['Cursed'],-1,0,'Sticky. Worthless. Unless you are into that.',null,{noPool:1});
S('ghost','Ghost','👻',['Cursed','Cosmic'],0,1,'+0.2 Mult for every symbol <b>destroyed</b> this run.',x=>x.mult(Math.round(x.R.stats.destroyed*2)/10));
S('jester','Jester','🤡',['Cursed','Chaos'],-3,2,'×2 Mult if 3+ <b>Cursed</b> symbols are on the board.',x=>{if(x.count('Cursed')>=3)x.xmult(2)});

// JUNK
S('can','Tin Can','🥫',['Junk'],0,0,'Somebody else\'s lunch.',null,{noPool:1});

/* ---------------- ENHANCEMENTS (stamped on a single symbol) ---------------- */
HE.ENH = {
  gild:  {n:'Gilded',    c:'#ffd75e', d:'+5 coins.'},
  holo:  {n:'Holo',      c:'#7ff0ff', d:'+1 Mult.'},
  prism: {n:'Prismatic', c:'#ff7ff0', d:'×1.5 Mult.'},
  steel: {n:'Steel',     c:'#b8c4d6', d:'Can\'t be destroyed or eaten.'},
  lucky: {n:'Lucky',     c:'#57e389', d:'25% chance to retrigger.'},
  cursed:{n:'Cursed',    c:'#ff4d6d', d:'−3 coins. Counts as Cursed.'}};

/* ---------------- PATTERNS ---------------- */
HE.PAT = [
  {k:'line3', n:'Line of 3',     m:2,  inc:1},
  {k:'line4', n:'Line of 4',     m:4,  inc:2},
  {k:'line5', n:'Jackpot Line',  m:10, inc:4},
  {k:'col',   n:'Column',        m:3,  inc:1},
  {k:'diag',  n:'Diagonal',      m:3,  inc:1},
  {k:'vee',   n:'V',             m:5,  inc:2},
  {k:'corner',n:'Corners',       m:4,  inc:2},
  {k:'check', n:'Checkerboard',  m:8,  inc:3},
  {k:'full',  n:'Full House',    x:5,  inc:1, d:'×Mult'}];

/* ---------------- RELICS ---------------- */
HE.REL = {};
function Rl(k,n,e,r,d,o){HE.REL[k]=Object.assign({k,n,e,r,d},o||{})}
// Common
Rl('piggybank','Piggy Bank','🐖',0,'Stores 10% of every payout. Sell it to smash it open.',{endSpin:(R,rel,p)=>{rel.s=(rel.s||0)+Math.floor(p*.1)},sellVal:rel=>rel.s||0,show:rel=>'$'+HE.fmt(rel.s||0)});
Rl('coupon','Coupon Book','🎫',0,'Shop prices are 25% lower.',{price:.75});
Rl('collar','Pet Collar','🦴',0,'<b>Beasts</b> score +2 coins.',{coin:(x,s)=>x.has(s,'Beast')?2:0});
Rl('fertilizer','Fertilizer','🧪',0,'<b>Food</b> scores +1 coin. Countdowns tick twice as fast.',{coin:(x,s)=>x.has(s,'Food')?1:0,cdx:2});
Rl('charm','Lucky Charm','🧧',0,'+2 Nudges every Shift.',{nudges:2});
Rl('spare','Spare Key','🗝️',0,'+1 Hold every Shift.',{holds:1});
Rl('starlight','Starlight','🌠',0,'+1 Mult for each <b>Cosmic</b> symbol on the board.',{score:x=>x.mult(x.count('Cosmic'))});
Rl('snowball','Snowball','☃️',0,'Gains +0.1 Mult every spin, forever.',{score:(x,rel)=>x.mult(rel.s||0),endSpin:(R,rel)=>{rel.s=Math.round(((rel.s||0)+.1)*10)/10},show:rel=>'+'+(rel.s||0)});
Rl('pity','Pity Timer','⏳',0,'A spin that pays under 10% of rent adds +1 Mult to the next spin. Stacks.',{score:(x,rel)=>x.mult(rel.s||0),endSpin:(R,rel,p)=>{rel.s=p<HE.rent(R)*.1?(rel.s||0)+1:0},show:rel=>rel.s?'+'+rel.s:''});
Rl('recycler','Recycler','♻️',0,'When a symbol is <b>destroyed</b> for good, 40% chance to <b>spawn</b> a random Common.',{die:(x,s,c,r,perm)=>{if(perm&&x.chance(.4))x.spawn(x.randSym(0))}});
Rl('emptyroom','Empty Room','🕳️',0,'+1 Mult for each empty slot on the board.',{score:x=>x.mult(x.empties())});
Rl('rabbitfoot','Rabbit\'s Foot','🐾',0,'<b>Lucky</b> symbols score +2 coins.',{coin:(x,s)=>x.has(s,'Lucky')?2:0});
// Uncommon
Rl('permit','Demolition Permit','📜',1,'<b>Destroyed</b> symbols pay out 2× their value.',{die:(x,s,c,r)=>x.bonusC(c,r,2*Math.max(0,x.val(s)))});
Rl('fireworks','Fireworks','🎆',1,'+1 Mult for each symbol <b>removed from the board</b> this spin by a scoring effect, including temporary blasts.',{score:x=>x.mult(x.spinDestroyed())});
Rl('greenhouse','Greenhouse','🏡',1,'All <b>Grow</b> effects are doubled.',{growx:2});
Rl('apex','Apex Predator','🦁',1,'Every time a symbol is <b>eaten</b>, gain +0.5 Mult permanently.',{score:(x,rel)=>x.mult(rel.s||0),eat:(R,rel)=>{rel.s=(rel.s||0)+.5},show:rel=>'+'+(rel.s||0)});
Rl('minimalist','Minimalist','🪷',1,'×2 Mult while your Bag has 20 or fewer symbols.',{score:x=>{if(x.R.bag.length<=20)x.xmult(2)}});
Rl('hoarder','Hoarder','🗃️',1,'+0.1 Mult for each symbol in your Bag.',{score:x=>x.mult(Math.round(x.R.bag.length)/10)});
Rl('telescope','Telescope','🔭',1,'Every <b>retrigger</b> also gives +0.5 Mult.',{retrigMult:.5});
Rl('overtime','Overtime','⏰',1,'The first spin of each Shift <b>retriggers</b> every symbol.',{overtime:1});
Rl('badomen','Bad Omen','🕯️',1,'<b>Cursed</b> symbols score positive instead of negative, and give +1 Mult each.',{badomen:1});
Rl('loaded','Loaded Dice','🎲',1,'Random effects roll twice and keep the better result.',{loaded:1});
Rl('hotstreak','Hot Streak','🔥',1,'+1 Mult for each spin in a row that hit a Pattern.',{score:(x,rel)=>x.mult(rel.s||0),endSpin:(R,rel,p,info)=>{rel.s=info.pats?(rel.s||0)+1:0},show:rel=>rel.s?'+'+rel.s:''});
Rl('interest','Compound Interest','📈',1,'End of Shift: +10% of your money (up to half the next rent).',{interest:.1});
Rl('wildclub','Wild Card Club','♣️',1,'<b>Wild</b> symbols give +2 Mult.',{score:x=>x.mult(2*x.all().filter(a=>x.isWild(a.s)).length)});
Rl('tunnel','Tunnel Vision','👁️',1,'Patterns of the most common tag in your Bag give double Mult.',{tunnel:1});
Rl('copycat','Copycat','🐒',1,'Copies the final scoring ability of the active relic to its right. Does not copy passives or on-trigger effects. It reads, but cannot advance, the target’s counter.',{copy:1});
Rl('bell','Jackpot Bell','🔔',1,'Jackpot Lines also give ×3 Mult.',{bell:1});
Rl('spender','Big Spender','🛍️',1,'+0.3 Mult for each thing you\'ve bought this run.',{score:x=>x.mult(Math.round(x.R.stats.bought*3)/10)});
Rl('collector','Collector','🧩',1,'+1 Mult for every 3 different symbol types in your Bag.',{score:x=>x.mult(Math.floor(new Set(x.R.bag.map(s=>s.k)).size/3))});
// Rare
Rl('glass','Glass Cannon','💥',2,'×3 Mult. <b>Destroys</b> a random symbol on the board every spin.',{score:x=>{x.xmult(3);const t=x.all().filter(a=>a.s.e!='steel');if(t.length){const a=t[Math.floor(x.rand()*t.length)];x.destroy(a.c,a.r)}}});
Rl('cointoss','Coin Toss','🪙',2,'Every payout: 50% chance ×2, 50% chance ×0.75.',{toss:1});
Rl('midas','Midas Touch','✋',2,'Every spin, <b>Gilds</b> a random symbol on the board.',{score:x=>{const t=x.all().filter(a=>!a.s.e&&!a.s.temp);if(t.length){const a=t[Math.floor(x.rand()*t.length)];x.enhance(a.c,a.r,'gild')}}});
Rl('conductor','Conductor','🎼',2,'Hitting a Jackpot Line levels up every Pattern.',{conductor:1});
Rl('blackhole','Black Hole','⚫',2,'Each spin, <b>eats</b> the lowest-value symbol on the board. +0.25 Mult per symbol eaten, forever.',
  {score:(x,rel)=>{const t=x.all().filter(a=>a.s.e!='steel'&&!a.s.temp);if(t.length){t.sort((a,b)=>x.val(a.s)-x.val(b.s));x.consume(t[0].c,t[0].r);rel.s=(rel.s||0)+.25}x.mult(rel.s||0)},show:rel=>'+'+(rel.s||0)});
Rl('alchemist','Alchemist','⚗️',2,'Symbol choices are one rarity better more often.',{pickLuck:1});
Rl('magnify','Magnifying Glass','🔍',2,'+1 Mult for each symbol on the board worth 8+ coins.',{score:x=>x.mult(x.all().filter(a=>x.val(a.s)>=8).length)});
Rl('siren','Jackpot Siren','🚨',2,'Every Pattern also gives ×1.2 Mult.',{siren:1.2});
Rl('seventh','Lucky Seventh','🎰',2,'Every 7th spin: ×7 Mult.',{score:x=>{if((x.R.stats.spins+1)%7==0)x.xmult(7)},show:(rel,R)=>R?(7-(R.stats.spins%7))+' to go':''});
// Legendary
Rl('echo','Echo Chamber','🔊',3,'Every <b>retrigger</b> happens twice.',{echo:1});
Rl('vip','VIP Card','💳',3,'+2 relic slots.',{slots:2});
Rl('tophat','The House Edge','🎩',3,'Every Pattern gives +3 extra Mult.',{patPlus:3});
Rl('supernova','Supernova','💫',3,'×1.25 Mult for each <b>Cosmic</b> symbol on the board.',{score:x=>{const n=x.count('Cosmic');if(n)x.xmult(Math.pow(1.25,n))}});

/* ---------------- ACTIVE ITEMS (one slot, charge by spinning) ---------------- */
HE.ACT = {
  respin:   {n:'Re-Spin',     e:'🔄', ch:3, when:'decide', tgt:'col',  d:'Spin one reel again.'},
  shuffle:  {n:'Shuffle',     e:'🔀', ch:4, when:'decide', tgt:null,   d:'Spin the whole board again.'},
  detonate: {n:'Detonate',    e:'💥', ch:4, when:'decide', tgt:'cell', d:'Destroy a symbol on the board and add 5× its value to this spin.'},
  gold:     {n:'Golden Touch',e:'✨', ch:5, when:'decide', tgt:'cell', d:'Permanently Gild a symbol (+5 coins).'},
  wildify:  {n:'Wildcard',    e:'🎭', ch:3, when:'decide', tgt:'cell', d:'Make a symbol Wild for this spin.'},
  dupe:     {n:'Photocopier', e:'📠', ch:6, when:'decide', tgt:'cell', d:'Add a copy of a symbol to your Bag.'},
  transmute:{n:'Transmuter',  e:'⚗️', ch:5, when:'decide', tgt:'cell', d:'Turn a symbol into a random one of the next rarity up.'},
  freeze:   {n:'Freeze Frame',e:'❄️', ch:4, when:'idle',   tgt:null,   d:'Hold every reel for your next spin.'}};

/* ---------------- FORTUNES (one-shot fortune cookies) ---------------- */
HE.FORT = {
  purge:   {n:'Purge',        e:'✂️', d:'Remove a symbol from your Bag.', pick:'bag'},
  clone:   {n:'Clone',        e:'🧬', d:'Duplicate a symbol in your Bag.', pick:'bag'},
  gild:    {n:'Gild',         e:'🟨', d:'Gild a symbol: +5 coins.', pick:'bag', enh:'gild'},
  holo:    {n:'Hologram',     e:'💿', d:'Make a symbol Holo: +1 Mult.', pick:'bag', enh:'holo'},
  prism:   {n:'Prism',        e:'🔷', d:'Make a symbol Prismatic: ×1.5 Mult.', pick:'bag', enh:'prism', r:1},
  steel:   {n:'Steel Plate',  e:'🔩', d:'Make a symbol Steel: can\'t be destroyed or eaten.', pick:'bag', enh:'steel'},
  luck:    {n:'Four Leaves',  e:'🌿', d:'Make a symbol Lucky: 25% chance to retrigger.', pick:'bag', enh:'lucky'},
  paytable:{n:'Paytable',     e:'📊', d:'Level up a Pattern of your choice.', pick:'pat'},
  windfall:{n:'Windfall',     e:'💸', d:'Covers 40% of this Shift\'s rent quota.'},
  alchemy: {n:'Alchemy',      e:'🧪', d:'Turn 3 random Commons in your Bag into random Uncommons.', r:1},
  battery: {n:'Battery',      e:'🔋', d:'Fully charge your Active item.'},
  steady:  {n:'Steady Hand',  e:'🎯', d:'+3 Nudges this Shift.'},
  // VERSUS ONLY: sabotage your rival
  sabskull:  {n:'Send a Skull', e:'💀', d:'VERSUS: slip a Skull into your rival\'s Bag.', vs:1},
  audit:     {n:'Tax Audit',    e:'🧐', d:'VERSUS: your rival\'s next spin doesn\'t pay their best symbol.', vs:1},
  jam:       {n:'Jam',          e:'🥫', d:'VERSUS: one of your rival\'s reels fills with Tin Cans next spin.', vs:1},
  pickpocket:{n:'Pickpocket',   e:'🫳', d:'VERSUS: steal one of your rival\'s Nudges.', vs:1}};

/* ---------------- BOSSES (every 3rd Shift) ---------------- */
HE.BOSS = {
  auditor:  {n:'The Auditor',  e:'🧐', d:'Your highest-scoring symbol each spin is not paid.'},
  magician: {n:'The Magician', e:'🎩', d:'One random relic is disabled each spin.'},
  rigged:   {n:'Rigged Reel',  e:'⚙️', d:'The middle reel is stuffed with Debt.'},
  blackout: {n:'Blackout',     e:'🌑', d:'Symbols stay face-down until they score.'},
  taxman:   {n:'The Taxman',   e:'💼', d:'Patterns give half Mult.'},
  croupier: {n:'The Croupier', e:'🎲', d:'Miss a Pattern and lose 10% of your money.'},
  slowclock:{n:'Slow Clock',   e:'🕰️', d:'Only 5 spins this Shift.'},
  house:    {n:'THE HOUSE',    e:'🏛️', d:'Final boss. Relic order shuffles every spin, Patterns give half Mult, and your best symbol isn\'t paid.', final:1}};

/* ---------------- MACHINES (characters) ---------------- */
HE.MACH = {
  classic:   {n:'The Classic',   e:'🎰', cols:5, rows:3, d:'A dependable 5×3 cabinet.', cost:0,
    bag:['cherry','cherry','lemon','cheese','coin','coin','cash','mouse','die','star','geode']},
  wide:      {n:'Wide Load',     e:'🛻', cols:6, rows:3, d:'6 reels wide, but it came full of junk.', cost:12,
    bag:['cherry','cherry','lemon','coin','coin','coin','die','star','can','can','can','can']},
  antique:   {n:'The Antique',   e:'🕰️', cols:4, rows:3, d:'Only 4 reels, but 2 extra relic slots and a free relic.', cost:15, slots:2, freeRelic:1,
    bag:['cherry','cherry','lemon','coin','coin','mouse','cheese','star']},
  rigged:    {n:'The Rigged One',e:'😈', cols:5, rows:3, d:'Starts with Bad Omen, 3 Debt, a Skull and extra cash.', cost:20, money:40, relics:['badomen'],
    bag:['cherry','cherry','lemon','coin','coin','die','star','debt','debt','debt','skull']},
  orchard:   {n:'The Orchard',   e:'🌳', cols:5, rows:3, d:'Starts with Greenhouse and a handful of Seeds.', cost:20, relics:['greenhouse'],
    bag:['seed','seed','seed','strawberry','strawberry','cherry','lemon','coin','coin']}};

/* ---------------- UNLOCKS ---------------- */
// Locked at the start. Unlock by achievement, or buy on the Unlock Wall.
HE.LOCKED_SYM = {dragon:22,galaxy:20,crown:18,cake:15,dynamite:0,jester:10,portal:12,minislot:10,rainbow:16,shark:8};
HE.LOCKED_REL = {echo:25,vip:20,tophat:22,supernova:18,blackhole:14,seventh:12,conductor:0,bell:0,midas:0};
HE.ACH = [
  {k:'boom',    n:'Controlled Demolition', d:'Destroy 25 symbols in one run.',        un:['sym','dynamite']},
  {k:'jackpot', n:'Jackpot!',             d:'Hit a Jackpot Line.',                    un:['rel','bell']},
  {k:'bigspin', n:'Whale',                d:'Win $10,000 in a single spin.',         un:['rel','midas']},
  {k:'bigspin2',n:'High Roller',          d:'Win $1,000,000 in a single spin.',      un:['rel','conductor']},
  {k:'eat',     n:'Food Chain',           d:'Eat 15 symbols in one run.',             un:['sym','shark']},
  {k:'casino1', n:'Made It Upstairs',     d:'Beat the first Casino.'},
  {k:'win',     n:'Broke the Bank',       d:'Win a run.'},
  {k:'curse',   n:'Cursed Collector',     d:'Have 8 Cursed symbols in your Bag.',     un:['sym','jester']},
  {k:'retrig',  n:'Feedback Loop',        d:'Retrigger 30 times in one spin.'},
  {k:'mult100', n:'Hundredfold',          d:'Reach ×100 Mult in a single spin.'},
  {k:'expand',  n:'Bigger Machine',       d:'Expand your machine.'},
  {k:'broke',   n:'Rock Bottom',          d:'Bust out of a run.'}];
HE.fmt=n=>{n=Math.round(n);const a=Math.abs(n);if(a>=1e15)return(n/1e15).toFixed(2)+'Q';if(a>=1e12)return(n/1e12).toFixed(2)+'T';if(a>=1e9)return(n/1e9).toFixed(2)+'B';if(a>=1e7)return(n/1e6).toFixed(1)+'M';return n.toLocaleString('en-US')};

/* HOUSE EDGE — core engine. Pure logic, no DOM: the browser and the Node balance
   simulator both run this exact file. Scoring returns an event timeline that the
   renderer plays back; all state changes are applied immediately. */
(function(){
const HE = globalThis.HE = globalThis.HE || {};

/* ---------- tuning knobs (set by the balance simulator) ---------- */
HE.T = {
  rentBase: 220, rentGrow: 2.13, spins: 7, shifts: 9, startMoney: 10,
  nudges: 2, holds: 1, slots: 5, fslots: 2,
  pickOdds: [[72,25,3,0],[55,33,11,1],[42,38,17,3]],
  relOdds:  [[58,34,8,0],[45,38,15,2],[34,40,22,4]],
  symPrice: [.12,.22,.4,.8], relPrice: [.35,.6,1,1.6], fortPrice: .25,
  removePrice: .2, rerollPrice: .08, expandChance: .3};

/* ---------- RNG (stored in the run, so runs can be saved and seeded) ---------- */
HE.rand = R => {let s=R.rs=(R.rs+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle = (R,a) => {for(let i=a.length-1;i>0;i--){const j=Math.floor(HE.rand(R)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickW = (R,w) => {let t=w.reduce((a,b)=>a+b,0)*HE.rand(R);for(let i=0;i<w.length;i++){t-=w[i];if(t<0)return i}return w.length-1};
const pick = (R,a) => a.length?a[Math.floor(HE.rand(R)*a.length)]:null;
const hashKey = (seed,key) => {let h=2166136261^(seed|0);const str=String(key);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h|0};
HE.stream = (R,key,fn) => {const save=R.rs;R.rs=hashKey(R.seed,key);try{return fn()}finally{R.rs=save}};
// pick a tag first, then a symbol with that main tag, so no tag (Food!) floods the offers
const pickTagFair = (R,L) => {if(!L.length)return null;const tags=[...new Set(L.map(k=>HE.SYM[k].tags[0]))];const t=pick(R,tags);return pick(R,L.filter(k=>HE.SYM[k].tags[0]==t))};
const nice = n => {if(n<10)return Math.max(1,Math.round(n));const p=Math.pow(10,Math.floor(Math.log10(n))-1);return Math.round(n/p)*p};
HE.nice = nice;

/* ---------- run setup ---------- */
HE.KITS = {
  open:{n:'Open Draft',tag:null,d:'The original mixed bag. Find your direction from early offers.'},
  harvest:{n:'Orchard Ledger',tag:'Food',d:'Grow Strawberries and keep the garden intact, or feed the Mouse and pivot into a carry.',bag:['cherry','cherry','strawberry','strawberry','lemon','seed','cheese','mouse','coin','cash','geode']},
  eclipse:{n:'Eclipse Circuit',tag:'Cosmic',d:'Build a strong row around Moon, or find a Sun and play for the Eclipse.',bag:['moon','star','star','owl','cherry','lemon','coin','coin','cash','die','geode']},
  demolition:{n:'Wrecking Crew',tag:'Tool',d:'Start with Bomb, Wrench, Gear and Hammer. Line up Tool retriggers or grow Hammer through permanent destruction.',bag:['bomb','hammer','gear','wrench','geode','piggy','cherry','lemon','coin','coin','cash']}
};
HE.newSym = (R,k) => ({u:R.uid++, k, g:0, cnt:0, e:null});
HE.newRun = function(meta, mk, stake, seed){
  const M = HE.MACH[mk]; meta = meta||{};
  const unl = HE.unlockedPool(meta);
  const R = {v:2, seed, rs:seed|0, mk, stake:stake|0, cols:M.cols, rows:M.rows,
    money: HE.T.startMoney + (M.money||0) - (stake>=3?5:0), shift:0, spin:0, spinsPer:HE.T.spins,
    kit:!meta.vs&&!meta.daily&&mk=='classic'&&Object.hasOwn(HE.KITS,meta.kit)?meta.kit:'open', daily:!!meta.daily,
    bag:[], relics:[], slots:HE.T.slots+(M.slots||0), active:{k:'respin', ch:0}, forts:[], fslots:HE.T.fslots,
    nudges:0, holds:0, held:[], board:null, rest:[], patLv:{}, rerolls:1, uid:1, rentMul:{},
    stats:{earned:0,destroyed:0,eaten:0,spins:0,bought:0,best:0,bestM:1,jackpots:0,pats:0,shiftsCleared:0,bosses:0,removes:0,maxRetrig:0},
    phase:'idle', boss:null, expanded:0, pendC:0, unl, bosses:[], disabled:-1, log:[],
    earn:0, credit:0, bailCasino:-1, pickRoll:0, vs:meta.vs?1:0, taken:{}, outbox:[], nudgeDebt:0,
    pacts:[], pslots:2, chips:[], cslots:2, chipOn:null, mev:null, extraSlots:0};
  for(const k of (HE.KITS[R.kit].bag||M.bag)) R.bag.push(HE.newSym(R,k));
  for(const k of (M.relics||[])) R.relics.push({k});
  if(M.freeRelic){const k=HE.randRelic(R,1);if(k)R.relics.push({k})}
  if(meta.favor){const k=HE.randRelic(R,pickW(R,[0,60,35,5]));if(k&&!R.relics.some(r=>r.k==k))R.relics.push({k});R.favorUsed=1}
  HE.stream(R,'bosses',()=>{const pool=Object.keys(HE.BOSS).filter(k=>!HE.BOSS[k].final);shuffle(R,pool);R.bosses=[pool[0],pool[1],'house']});
  HE.startShift(R);
  return HE.fixRun(R);
};
HE.unlockedPool = meta => {
  const un = (meta&&meta.unl)||{sym:[],rel:[]};
  return {sym:Object.keys(HE.SYM).filter(k=>!HE.SYM[k].noPool&&(!(k in HE.LOCKED_SYM)||un.sym.includes(k))),
          rel:Object.keys(HE.REL).filter(k=>!(k in HE.LOCKED_REL)||un.rel.includes(k))};
};
HE.isBossShift = s => s%3==2;
// older saves predate the expansion fields
HE.fixRun = R => {const d={pacts:[],pslots:2,chips:[],cslots:2,chipOn:null,mev:null,extraSlots:0};for(const k in d)if(R[k]==null)R[k]=d[k];
  for(const k of ['events','pacts','temporaryBlasts','largestShiftShare'])if(R.stats[k]==null)R.stats[k]=0;
  if(!Array.isArray(R.shiftLedger))R.shiftLedger=[];return R};
HE.pact = (R,k) => !!(R.pacts&&R.pacts.includes(k));
HE.pslots = R => R.pslots||2;
HE.cslots = R => (R.cslots||2) + HE.relSum(R,'cslots');
HE.fslots = R => R.fslots + HE.relSum(R,'fslots');
HE.evRate = R => {if(!HE.MEV)return 0;return Math.min(.8,.12*HE.relDefs(R).reduce((a,d)=>a*(d.evRate||1),1))};
const soloRent=[130,330,680,1400,2900,6100,13000,28000,60000];
HE.rentAt = (R,shift) => nice((!R.vs&&!R.daily&&shift>=0&&shift<soloRent.length?soloRent[shift]:HE.T.rentBase*Math.pow(HE.T.rentGrow,shift)*(shift==0?.6:1))*(1+.15*R.stake)*(R.rentMul[shift]||1)*(HE.pact(R,'blood')?1.5:1)*(HE.pact(R,'borrowed')?1.5:1));
// Route commitments affect the Collector, not the shop's price scale.
    HE.ROUTE=Object.freeze({
      brass:Object.freeze({n:'Brass Hall',e:'🚪',d:'No surcharge or restrictions.',rent:1,nudge:0,hold:0}),
      tunnel:Object.freeze({n:'Service Tunnels',e:'🗝️',d:'12% less rent. One fewer Hold each shift.',rent:.88,nudge:0,hold:-1}),
      velvet:Object.freeze({n:'Velvet Rope',e:'🍸',d:'15% more rent. One extra Nudge and Hold each shift.',rent:1.15,nudge:1,hold:1})
    });
    HE.soloRules=R=>!!R&&!R.vs&&!R.daily;
    HE.balanceLabOn=R=>HE.soloRules(R)&&R.mk==='classic';
    // Star is still Common for effects, but it appears in Classic solo offers at the Uncommon rate.
    HE.offerTier=(R,k)=>HE.balanceLabOn(R)&&k==='star'?1:HE.SYM[k].r;

    HE.routeFor=(R,shift)=>HE.soloRules(R)?HE.ROUTE[R.routes?.[shift]]||null:null;
    HE.routePending=R=>HE.soloRules(R)&&R.phase==='doors'&&R.shift%3===1&&R.shift+1<HE.T.shifts&&!HE.routeFor(R,R.shift);
    HE.chooseRoute=(R,k)=>{
      if(!HE.routePending(R)||!Object.prototype.hasOwnProperty.call(HE.ROUTE,k))return false;
      if(!R.routes)R.routes={};
      R.routes[R.shift]=R.routes[R.shift+1]=k;
      return true;
    };
    const baseRentAt=HE.rentAt;
    HE.rentAt=(R,shift,route=HE.routeFor(R,shift))=>{
      const base=baseRentAt(R,shift);
      const routed=route&&route.rent!==1?nice(base*route.rent):base;
      // Shift index 4 is the fifth bill. The base game, other machines, and Endless stay intact.
      return HE.balanceLabOn(R)&&!R.endless&&shift>=4&&shift<soloRent.length
        ? Math.round(routed*Math.pow(0.85,shift-3)) : routed;
    };
    HE.bossAt=(R,shift)=>HE.isBossShift(shift)?R.bosses[Math.floor(shift/3)]||null:null;
    HE.bossRule=(R,k)=>k==='auditor'&&HE.soloRules(R)?
      'One announced reel has a cap on positive symbol Coins each spin. Pattern Mult still counts.':HE.BOSS[k]?.d;
    HE.BOSS_TIPS={
      auditor:['Spend one Nudge to move the cap a reel right, once per spin.','Keep your big Coin earners on the other reels. Use the capped reel to finish Patterns.'],
      magician:['Spread power across several relics so losing one matters less.','Draft symbol combos that earn even when an important relic is disabled.'],
      rigged:['Nudge the middle reel to replace a Debt tile before payout.','Use Re-Spin on the middle reel to replace the whole column when enough symbols are in the Bag.'],
      blackout:['Hold a reel you saw score to keep a known set of tiles for the next spin.','Trim your Bag toward one tag before the fight so unseen Patterns are more reliable.'],
      taxman:['Bank Coins from growth, bonuses or retriggers instead of relying on Patterns.','Bring relics or symbols that add their own Mult; the penalty only cuts Pattern Mult.'],
      croupier:['Hold a reel that reliably helps complete a Pattern.','Keep a Nudge for a missing match, or draft a Wild to build Patterns across different tags.'],
      slowclock:['Shop for instant scoring before the shift rather than slow countdowns.','Save a charged Active or a Windfall fortune for this shorter shift.'],
      house:['Use relics whose order does not matter; the lineup shuffles every spin.','Spread Coins between multiple earners and use non-Pattern Mult to protect the payout.']
    };
    HE.bossTips=(R,k)=>k==='auditor'&&!HE.soloRules(R)?
      ['Spread Coins across several symbols so the best one hurts less to lose.','Build Pattern Mult and earn Coins from relics that settle after the audit.']:HE.BOSS_TIPS[k]||[];
    const soloAuditor=R=>HE.soloRules(R)&&R.boss==='auditor';
    const seedCol=(R,offset)=>(Math.abs(R.seed|0)+offset)%R.cols;
    HE.auditCol=R=>soloAuditor(R)?((R.phase==='decide'||R.phase==='scoring')&&R.auditStamp===R.shift+':'+R.spin?
      R.auditReel:seedCol(R,R.shift*3+R.spin*2+1)):-1;
    HE.auditLimit=R=>6+6*Math.floor(R.shift/3);
    HE.canMoveAudit=R=>soloAuditor(R)&&R.phase==='decide'&&R.nudges>0&&R.cols>1&&!(R.auditStamp===R.shift+':'+R.spin&&R.auditMoved);
    HE.moveAudit=R=>{
      if(!HE.canMoveAudit(R))return false;
      R.auditReel=(HE.auditCol(R)+1)%R.cols;
      R.auditStamp=R.shift+':'+R.spin;
      R.auditMoved=true;
      R.nudges--;
      return true;
    };
    // A House Seal is one temporary Junk tile, never added permanently to the Bag.
    HE.SYM.houseseal={...HE.SYM.can,k:'houseseal',n:'House Seal',e:'🔒',d:'A zero-Coin Junk tile. Nudge it off the bottom or use Re-Spin. It cannot carry over on a held reel.'};
    HE.stakeSealCol=R=>{
      if(!HE.soloRules(R)||R.stake<3||R.spin>=(R.stake>=5?2:1))return -1;
      const m=Math.floor(R.cols/2);let c=seedCol(R,R.shift+R.spin);
      if(R.boss==='rigged'&&c===m&&R.cols>1)c=(c+1)%R.cols;
      return c;
    };
    HE.stakeRule=R=>{const c=HE.stakeSealCol(R);return c>=0&&R.phase==='decide'&&R.board?.[c]?.at(-1)?.k!=='houseseal'?-1:c};
HE.rent = R => HE.rentAt(R,R.shift);
HE.relDefs = R => R.relics.map(r=>HE.REL[r.k]);
HE.relSum = (R,prop) => HE.relDefs(R).reduce((a,d)=>a+(d[prop]||0),0);
HE.relHas = (R,prop) => HE.relDefs(R).some(d=>d[prop]);
HE.slots = R => R.slots + HE.relSum(R,'slots') + (R.extraSlots||0);
HE.priceMul = R => HE.relDefs(R).reduce((a,d)=>a*(d.price||1),1)*(R.stake>=4?1.2:1);

HE.startShift = function(R){
  R.spin=0; const bi=Math.floor(R.shift/3);
  if(HE.isBossShift(R.shift)&&!R.bosses[bi]){const pool=Object.keys(HE.BOSS).filter(k=>!HE.BOSS[k].final);R.bosses[bi]=pick(R,pool)}
  R.boss = HE.isBossShift(R.shift)?R.bosses[bi]:null;
  HE.fixRun(R);
  R.spinsPer = (R.boss=='slowclock'?5:HE.T.spins) - (HE.pact(R,'sloth')?1:0) + (HE.pact(R,'borrowed')?2:0);
  R.nudges = Math.max(0,HE.T.nudges + HE.relSum(R,'nudges') - (R.stake>=2?1:0)) + (HE.pact(R,'sloth')?3:0);
  R.holds = HE.T.holds + HE.relSum(R,'holds') + (HE.pact(R,'sloth')?2:0);
  const route=HE.routeFor(R,R.shift);
  if(route){R.nudges=Math.max(0,R.nudges+route.nudge);R.holds=Math.max(0,R.holds+route.hold)}
  R.shiftNews=[];
  if(HE.relHas(R,'freeFort')&&R.forts.length<HE.fslots(R)){const L=Object.keys(HE.FORT).filter(k=>!HE.FORT[k].vs||R.vs);const k=pick(R,L);R.forts.push(k);R.shiftNews.push('🥠 Cookie Jar: '+HE.FORT[k].e+' '+HE.FORT[k].n)}
  if(HE.relHas(R,'freeChip')&&HE.CHIP&&R.chips.length<HE.cslots(R)){const k=pick(R,Object.keys(HE.CHIP));R.chips.push(k);R.shiftNews.push('🥞 Chip Stack: '+HE.CHIP[k].e+' '+HE.CHIP[k].n)}
  if(HE.pact(R,'serpent')){const L=R.bag.filter(s=>!s.e&&!HE.SYM[s.k].noRemove);const s=pick(R,L);if(s){s.e='cursed';R.shiftNews.push('🐍 The Serpent curses your '+HE.SYM[s.k].e+' '+HE.SYM[s.k].n)}}
  if(HE.pact(R,'midnight')){R.bag.push(HE.newSym(R,'skull'));R.shiftNews.push('🕛 A 💀 Skull joins your Bag')}
  if(R.nudgeDebt){const n=Math.min(R.nudges,R.nudgeDebt);R.nudges-=n;R.nudgeDebt-=n}
  R.held=[]; R.board=null; R.phase='idle'; R.firstSpin=1; R.earn=0; R.shiftBest=0;
};


/* Buildcraft: solo-only workshop, one installed reel rig and one drafting focus. */
HE.rigcraftOn = R => !!R && !R.vs && !R.daily;
HE.RIGS = {
  guide:{name:'Guide',icon:'🧭',desc:'Peek at the next incoming symbol when you inspect a nudge on this reel.'},
  brake:{name:'Brake',icon:'⚓',desc:'Spend a Hold to pin one chosen symbol on this reel and redraw the other cells.'},
  fuse:{name:'Fuse',icon:'🧨',desc:'Once per shift, arm a Bomb, Dynamite, or Volcano on this reel to score before normal symbols.'}
};
HE.rigFocuses = R => HE.TAGS.filter(tag => R.unl.sym.some(k=>HE.SYM[k].tags.includes(tag) && HE.SYM[k].r<2));
HE.rigSet = (R,focus,kind,c) => {
  if(!HE.rigcraftOn(R)||R.phase!=='doors'||R.shift<1||R.rigcraft||
     !HE.rigFocuses(R).includes(focus)||!Object.hasOwn(HE.RIGS,kind)||!Number.isInteger(c)||c<0||c>=R.cols)return false;
  R.rigcraft={focus,kind,c,pin:null,armed:null,firedShift:-1,offerShift:-1,offerSpin:-1,offer:null,shopBought:-1};
  return true;
};
HE.rigGuide = (R,c) => HE.rigcraftOn(R)&&R.boss!=='blackout'&&R.rigcraft?.kind==='guide'&&R.rigcraft.c===c;
HE.rigTargetOptions = R => {
  if(!HE.rigcraftOn(R)||!R.rigcraft||!R.board)return [];
  const q=R.rigcraft, col=R.board[q.c]||[];
  const symbols=col.map((s,r)=>({s,r})).filter(b=>b.s&&!b.s.dead&&!b.s.temp&&R.bag.some(s=>s.u===b.s.u));
  if(q.kind==='brake'&&R.phase==='idle'&&R.holds>0&&!R.held.includes(q.c))return symbols;
  if(q.kind==='fuse'&&R.phase==='decide'&&q.firedShift!==R.shift&&R.boss!=='blackout')return symbols.filter(b=>HE.SYM[b.s.k].boom);
  return [];
};
HE.rigTarget = (R,r) => {
  const q=R.rigcraft, match=HE.rigTargetOptions(R).find(b=>b.r===r);
  if(!match)return false;
  const target={r,u:match.s.u};
  if(q.kind==='brake'&&!q.pin){R.holds--;q.pin=target;}
  else if(q.kind==='fuse')q.armed=target;
  else return false;
  return true;
};
HE.rigCancel = R => {
  const q=R.rigcraft;
  if(!HE.rigcraftOn(R)||!q)return false;
  if(q.pin&&R.phase==='idle'){q.pin=null;R.holds++;return true}
  if(q.armed&&R.phase==='decide'){q.armed=null;return true}
  return false;
};
HE.rigFocusedPick = R => {
  if(!HE.rigcraftOn(R)||!R.rigcraft)return null;
  const q=R.rigcraft;
  if(q.offerShift!==R.shift){
    const pool=R.unl.sym.filter(k=>HE.SYM[k].tags.includes(q.focus)&&HE.SYM[k].r<2);
    q.offerShift=R.shift;q.offerSpin=R.spin;
    q.offer=HE.stream(R,'focused-pick:'+R.shift+':'+q.focus,()=>pick(R,pool));
  }
  return q.offerSpin===R.spin?q.offer:null;
};
HE.rigShopOffer = (R,syms,U,pm) => {
  const q=R.rigcraft;
  if(!HE.rigcraftOn(R)||!q||q.shopBought===R.shift)return;
  const pool=R.unl.sym.filter(k=>HE.SYM[k].tags.includes(q.focus)&&HE.SYM[k].r<2);
  const k=HE.stream(R,'focused-shop:'+R.shift+':'+q.focus,()=>pick(R,pool));
  if(!k)return;
  const ix=syms.findIndex(it=>it.k===k);
  const it={k,p:nice(U*HE.T.symPrice[HE.offerTier(R,k)]*pm*.8),focus:true};
  if(ix>=0)syms[ix]=it;else syms.push(it);
};

/* ---------- dealing ---------- */
const temp = (R,k) => ({u:-(R.uid++), k, g:0, cnt:0, e:null, temp:1});
HE.deal = function(R){
  if(R.phase!='idle') return false;
  const C=R.cols, Rw=R.rows, held=R.held.filter(c=>c<C&&R.board&&R.board[c]);
  const keep = new Set(); const board=[];
  for(let c=0;c<C;c++){board.push(new Array(Rw).fill(null));
    if(held.includes(c)) for(let r=0;r<Rw;r++){const s=R.board[c][r];if(s&&!s.dead&&s.k!=='houseseal'){board[c][r]=s;if(!s.temp)keep.add(s.u)}}}

  const q=HE.rigcraftOn(R)&&R.rigcraft, pin=q&&q.pin, pinCol=q&&q.c;
  let usedPin=false;
  if(pin){
    const pinned=R.board?.[pinCol]?.[pin.r];
    if(!held.includes(pinCol)&&pinned?.u===pin.u&&!pinned.dead&&R.bag.includes(pinned)){
      board[pinCol][pin.r]=pinned;keep.add(pin.u);usedPin=true;
    }else if(!held.includes(pinCol)){R.holds++}
    q.pin=null;
  }
  const pool = shuffle(R, R.bag.filter(s=>!keep.has(s.u)));
  const cells=[]; for(let c=0;c<C;c++) for(let r=0;r<Rw;r++)if((!held.includes(c)||R.board[c][r]?.k==='houseseal')&&(!usedPin||c!==pinCol||r!==pin.r))cells.push([c,r]);
  shuffle(R,cells);
  cells.forEach(([c,r],i)=>{board[c][r]=pool[i]||null});
  R.rest = pool.slice(cells.length);
  if(R.vsJam){R.vsJam=0;const m=Math.floor(HE.rand(R)*C);R.jamCol=m;for(let r=0;r<Rw;r++){const s=board[m][r];if(s&&!s.temp)R.rest.push(s);board[m][r]=temp(R,'can')}}else R.jamCol=-1;
  if(R.boss=='rigged'){const m=Math.floor(C/2);for(let r=0;r<Rw;r++){const s=board[m][r];if(s&&!s.temp)R.rest.push(s);board[m][r]=temp(R,'debt')}}
const stakeCol=HE.stakeSealCol(R);
    if(stakeCol>=0){
      const row=Rw-1, old=board[stakeCol][row];
      if(old&&!old.temp)R.rest.unshift(old);
      board[stakeCol][row]=temp(R,'houseseal');
    }
  const cdx = HE.relDefs(R).reduce((a,d)=>a*(d.cdx||1),1);
  for(const col of board) for(const s of col) if(s&&!s.temp) s.cnt+=cdx;
  R.board=board; R.held=[]; R.phase='decide'; R.pendC=0; R.pendEv=[];
  R.disabled = (R.boss=='magician'&&R.relics.length)?Math.floor(HE.rand(R)*R.relics.length):-1;
  if(R.boss=='house'&&R.relics.length>1) shuffle(R,R.relics);
  rollEvent(R);
  if(soloAuditor(R)){R.auditStamp=null;R.auditMoved=false}
  return true;
};
function rollEvent(R){
  R.mev=null; if(!HE.MEV) return;
  const force=R.forceEv, hex=R.vsHex; R.forceEv=0; R.vsHex=0;
  if(!(hex||force||HE.rand(R)<HE.evRate(R))) return;
  const noBad=HE.relHas(R,'noBadEv'); let good=hex?false:noBad?true:HE.rand(R)<.5;
  if(hex&&noBad) return;
  const L=Object.keys(HE.MEV).filter(k=>!!HE.MEV[k].good==good&&!(k=='short'&&!R.relics.length));
  const k=pick(R,L); if(!k) return;
  const P=good?HE.relDefs(R).reduce((a,d)=>Math.max(a,d.evPower||1),1):1;
  R.mev={k,p:P}; R.stats.events=(R.stats.events||0)+1;
  const cells=[];for(let c=0;c<R.cols;c++)for(let r=0;r<R.rows;r++){const s=R.board[c][r];if(s&&!s.temp)cells.push([c,r])}
  if(k=='tilt'){const m=Math.floor(HE.rand(R)*R.cols);R.mev.col=m;for(let r=0;r<R.rows;r++){const s=R.board[m][r];if(s&&!s.temp)R.rest.push(s);R.board[m][r]=temp(R,'can')}}
  if(k=='short'&&R.disabled<0) R.disabled=Math.floor(HE.rand(R)*R.relics.length);
  if(k=='rats'){R.bag.push(HE.newSym(R,'rat'),HE.newSym(R,'rat'))}
  if(k=='audit'){const n=Math.floor(R.money*.05);R.money-=n;R.mev.n=n}
  if(k=='wild'){shuffle(R,cells).slice(0,2*P).forEach(([c,r])=>R.board[c][r].wildT=1)}
  if(k=='golden'){shuffle(R,cells).filter(([c,r])=>!R.board[c][r].e).slice(0,P).forEach(([c,r])=>R.board[c][r].e='gild')}
}
const enter = (R,s) => {if(s&&!s.temp){const cdx=HE.relDefs(R).reduce((a,d)=>a*(d.cdx||1),1);s.cnt+=cdx}return s};
HE.nudge = function(R,c,dir){
  if(R.phase!='decide'||R.nudges<=0||!R.board[c]) return false;
  const col=R.board[c];
  const out = dir>0 ? col.pop() : col.shift();
  const inn = enter(R, R.rest.shift()||null);
  if(dir>0) col.unshift(inn); else col.push(inn);
  if(out&&!out.temp) R.rest.push(out);
  R.nudges--; return true;
};
HE.respinCol = function(R,c){
  const col=R.board[c]; for(const s of col) if(s&&!s.temp) R.rest.push(s);
  shuffle(R,R.rest); for(let r=0;r<R.rows;r++) col[r]=enter(R,R.rest.shift()||null);
};
HE.toggleHold = function(R,c){
  if(R.phase!='idle'||!R.board) return false;
  if(HE.rigcraftOn(R)&&R.rigcraft?.c===c&&R.rigcraft.pin)return false;
  const i=R.held.indexOf(c);
  if(i>=0){R.held.splice(i,1);R.holds++;return true}
  if(R.holds<=0) return false;
  R.held.push(c); R.holds--; return true;
};
HE.useActive = function(R,tgt){
  const a=R.active; if(!a) return false; const d=HE.ACT[a.k];
  if(a.ch<d.ch) return false;
  if(d.when=='decide'&&R.phase!='decide') return false;
  if(d.when=='idle'&&(R.phase!='idle'||!R.board)) return false;
  const s = tgt&&tgt.c!=null&&tgt.r!=null ? R.board[tgt.c][tgt.r] : null;
  if(d.tgt=='cell'&&(!s||s.temp)) return false;
  switch(a.k){
    case 'respin': if(tgt==null||tgt.c==null) return false; HE.respinCol(R,tgt.c); break;
    case 'shuffle': for(let c=0;c<R.cols;c++) HE.respinCol(R,c); break;
    case 'detonate':{ if(s.e=='steel') return false; const v=Math.max(0,HE.symVal(s));
      if(HE.SYM[s.k].noRemove)return false;
      R.pendC += 5*v; R.bag=R.bag.filter(b=>b.u!==s.u); R.board[tgt.c][tgt.r]=null; R.stats.destroyed++;
      R.pendEv.push({t:'detonate',c:tgt.c,r:tgt.r,n:5*v,k:s.k}); break;}
    case 'gold': s.e='gild'; break;
    case 'wildify': s.wildT=1; break;
    case 'dupe': {const n=HE.newSym(R,s.k); n.g=s.g; n.e=s.e; R.bag.push(n); break;}
    case 'transmute':{ const d0=HE.SYM[s.k]; if(d0.noRemove)return false; const L=R.unl.sym.filter(k=>HE.SYM[k].r==Math.min(3,d0.r+1));
      const k=pick(R,L); if(!k) return false; s.k=k; s.g=0; s.cnt=0; break;}
    case 'freeze': if(HE.rigcraftOn(R)&&R.rigcraft?.pin)HE.rigCancel(R); R.held=[]; for(let c=0;c<R.cols;c++) R.held.push(c); break;
    case 'lasso':{ const L=R.rest.filter(b=>!b.temp).sort((p,q)=>HE.symVal(q)-HE.symVal(p)); if(!L[0]||s.temp) return false;
      const b=L[0]; R.rest=R.rest.filter(q=>q!==b); R.rest.push(s); R.board[tgt.c][tgt.r]=b; break;}
    case 'coinflip': R.flip=1; break;
    case 'overclock': R.overclock=1; break;
    case 'megaphone': R.forceEv=1; break;
    case 'tornado':{ let n=0; for(let c=0;c<R.cols;c++)for(let r=0;r<R.rows;r++){const q=R.board[c][r];if(!q||q.e=='steel'||q.k=='debt')continue;const d0=HE.SYM[q.k];
        if(d0.tags.includes('Junk')||d0.tags.includes('Cursed')||q.e=='cursed'){if(!q.temp){R.bag=R.bag.filter(b=>b.u!==q.u);R.stats.destroyed++}R.board[c][r]=null;n++;R.pendEv.push({t:'destroy',c,r,k:q.k})}}
      if(!n) return false; R.pendM=(R.pendM||0)+n; break;}
  }
  a.ch=0; return true;
};
HE.symVal = s => {const d=HE.SYM[s.k];return d.v+s.g+(s.e=='gild'?5:0)+(s.e=='cursed'?-3:0)};

/* ---------- patterns ---------- */
const tagsOf = s => {if(!s||s.dead)return null;const d=HE.SYM[s.k];if(d.wild||s.wildT)return'*';return s.e=='cursed'?d.tags.concat('Cursed'):d.tags};
function common(syms){
  let set=null;
  for(const s of syms){const t=tagsOf(s);if(!t)return null;if(t=='*')continue;set=set?set.filter(x=>t.includes(x)):t.slice();if(!set.length)return null}
  return set?set[0]:'Wild';
}
// Shared immutable geometry. Scoring keeps its greedy/non-overlapping row rule;
// inspection asks the same rows for five-cell windows without changing payouts.
const patternGeometryCache = new Map();
function patternGeometry(C,W){
  const key=C+':'+W;
  if(patternGeometryCache.has(key))return patternGeometryCache.get(key);
  const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const rows=range(W,r=>range(C,c=>[c,r]));
  const fixed=[], shape=(k,cells)=>fixed.push({k,cells});
  for(let c=0;c<C;c++)shape('col',range(W,r=>[c,r]));
  for(let c=0;c+W<=C;c++){
    shape('diag',range(W,i=>[c+i,i]));shape('diag',range(W,i=>[c+i,W-1-i]));
  }
  if(W>=3)for(let c=0;c+5<=C;c++){
    shape('vee',[[c,0],[c+1,1],[c+2,2],[c+3,1],[c+4,0]]);
    shape('vee',[[c,2],[c+1,1],[c+2,0],[c+3,1],[c+4,2]]);
  }
  shape('corner',[[0,0],[C-1,0],[0,W-1],[C-1,W-1]]);
  const all=range(C,c=>range(W,r=>[c,r])).flat();
  shape('check',all.filter(([c,r])=>(c+r)%2===0));
  shape('full',all);
  const near=[];
  for(const row of rows)for(let c=0;c+5<=C;c++)near.push({k:'line5',cells:row.slice(c,c+5)});
  for(const t of fixed)if(t.k!=='check'&&t.k!=='full')near.push(t);
  for(const list of [rows,...rows,fixed,near])Object.freeze(list);
  for(const t of [...fixed,...near]){for(const cell of t.cells)Object.freeze(cell);Object.freeze(t.cells);Object.freeze(t)}
  for(const row of rows)for(const cell of row)Object.freeze(cell);
  const geometry={rows,fixed,near};
  patternGeometryCache.set(key,geometry);return geometry;
}
const patternAt=(board,c,r)=>{const s=board?.[c]?.[r];return s&&!s.dead?s:null};
HE.findPatterns = function(R){
  const B=R.board, C=R.cols, out=[];
  if(!B)return out;
  const {rows,fixed}=patternGeometry(C,R.rows);
  const match=cells=>common(cells.map(([c,r])=>patternAt(B,c,r)));
  const add=(k,cells)=>{const tag=match(cells);if(tag)out.push({k,cells,tag})};
  for(const row of rows){
    let a=0;
    while(a<C){
      if(!patternAt(B,...row[a])){a++;continue}
      let b=a;
      while(b+1<C&&match(row.slice(a,b+2)))b++;
      const n=b-a+1;
      if(n>=3){add(n>=5?'line5':n===4?'line4':'line3',row.slice(a,b+1));a=b+1}
      else a++;
    }
  }
  for(const {k,cells} of fixed)add(k,cells);
  return out;
};
HE.nearPatterns = function(R,matches=HE.findPatterns(R)){
  const B=R.board, out=[];
  if(!B)return out;
  const exact=new Set(matches.map(p=>p.cells.map(([c,r])=>c+':'+r).join(';')));
  for(const {k,cells} of patternGeometry(R.cols,R.rows).near){
    const visible=cells.map(([c,r])=>patternAt(B,c,r));
    if(exact.has(cells.map(([c,r])=>c+':'+r).join(';'))||common(visible))continue;
    let gap=null;
    for(let i=0;i<cells.length;i++){
      const remaining=visible.filter((_,j)=>i!==j);
      if(remaining.some(s=>!s))continue;
      const tag=common(remaining);
      if(!tag)continue;
      if(!gap||(gap.tag==='Wild'&&tag!=='Wild'))gap={k,cells,tag,gap:cells[i]};
      if(tag!=='Wild')break;
    }
    if(gap)out.push(gap);
  }
  return out;
};
HE.commonTag = common;
HE.lastReelTease=R=>!!R.board&&R.cols>=4&&patternGeometry(R.cols,R.rows).rows.some(row=>
  common(row.slice(0,-1).map(([c,r])=>patternAt(R.board,c,r))));
HE.goEndless = R => {if(R.phase!='won')return false;R.endless=1;R.phase='doors';return true};
HE.patVal = (R,k) => {const p=HE.PAT.find(p=>p.k==k),l=R.patLv[k]||0;return p.x?p.x+l*p.inc:p.m+l*p.inc};

/* ---------- scoring ---------- */
HE.score = function(R){
  if(R.phase!='decide') return null;
  R.phase='scoring';
  const B=R.board, C=R.cols, Rw=R.rows, ev=R.pendEv||[], st={C:0,M:1,retrigs:0,dSpin:0,flags:{}};
  const defs=[]; R.relics.forEach((rel,i)=>{if(i!==R.disabled)defs.push({def:HE.REL[rel.k],rel,i})});
  const flag=p=>defs.some(o=>o.def[p]);
  const gluttony=HE.pact(R,'gluttony');
  const growx=defs.reduce((a,o)=>a*(o.def.growx||1),1), loaded=flag('loaded'), echo=flag('echo'), badomen=flag('badomen'), midnight=HE.pact(R,'midnight');
  const retrigMult=defs.reduce((a,o)=>a+(o.def.retrigMult||0),0), patPlus=defs.reduce((a,o)=>a+(o.def.patPlus||0),0);
  const coinFns=defs.filter(o=>o.def.coin), dieFns=defs.filter(o=>o.def.die), eatFns=defs.filter(o=>o.def.eat);
  const devil=HE.pact(R,'devil'), chaos=flag('chaos'), mev=R.mev, mevK=mev&&mev.k, mevP=mev?mev.p||1:1, chip=R.chipOn;
  const patBonus={};defs.forEach(o=>{const b=o.def.patBonus;if(b)for(const k in b)patBonus[k]=(patBonus[k]||0)+b[k]});
  let cur=null, relSrc=-1;
  const alive=(c,r)=>{const s=B[c]&&B[c][r];return s&&!s.dead?s:null};
  const adjAt=(c,r)=>{const o=[];for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++){if(!dc&&!dr)continue;const s=alive(c+dc,r+dr);if(s)o.push({c:c+dc,r:r+dr,s})}return o};
  const allCells=()=>{const o=[];for(let c=0;c<C;c++)for(let r=0;r<Rw;r++){const s=alive(c,r);if(s)o.push({c,r,s})}return o};
  const has=(s,tag)=>{const t=tagsOf(s);return t=='*'||(t&&t.includes(tag))};
  const src=()=>relSrc>=0?{rel:relSrc}:cur?{c:cur.c,r:cur.r}:{};
  const posOf=s=>{for(let c=0;c<C;c++)for(let r=0;r<Rw;r++)if(B[c][r]===s)return{c,r};return{}};
  const x = {R,
    get c(){return cur.c}, get r(){return cur.r}, get sym(){return cur.s},
    relicOn:flag,
    rand:()=>HE.rand(R),
    chance:p=>{if(devil)return true;if(chaos)p=Math.min(1,p*2);const a=HE.rand(R)<p;return loaded?(a||HE.rand(R)<p):a},
    roll:n=>{const a=1+Math.floor(HE.rand(R)*n);return loaded?Math.max(a,1+Math.floor(HE.rand(R)*n)):a},
    adj:()=>adjAt(cur.c,cur.r), adjT:t=>adjAt(cur.c,cur.r).filter(a=>has(a.s,t)),
    row:()=>allCells().filter(a=>a.r==cur.r&&a.c!=cur.c), col:()=>allCells().filter(a=>a.c==cur.c&&a.r!=cur.r),
    all:allCells, at:alive, has, isWild:s=>tagsOf(s)=='*',
    count:(t,byKey)=>allCells().filter(a=>byKey?a.s.k==t:has(a.s,t)).length,
    val:HE.symVal, base:s=>baseCoins(s,posOf(s)),
    addC:n=>{cur.coins+=n},
    bonusC:(c,r,n)=>{if(!n)return;st.C+=n;ev.push({t:'coin',c,r,n,C:st.C})},
    mult:(n,lab)=>{if(!n)return;st.M+=n;ev.push(Object.assign({t:'mult',n,M:st.M,lab},src()))},
    xmult:(f,lab)=>{if(f==1)return;st.M*=f;ev.push(Object.assign({t:'xmult',n:f,M:st.M,lab},src()))},
    grow:(s,n)=>{n*=growx;s.g+=n;ev.push(Object.assign({t:'grow',n,u:s.u},posOf(s)))},
    destroy:(c,r,how)=>destroy(c,r,how),
    consume:(c,r)=>{const s=alive(c,r);if(!s||s.e=='steel'||HE.SYM[s.k].noRemove)return 0;const v=HE.symVal(s);
      ev.push({t:'eat',c,r,fc:cur?cur.c:null,fr:cur?cur.r:null});destroy(c,r,'eat');R.stats.eaten++;
      eatFns.forEach(o=>o.def.eat(R,o.rel));return v},
    explode:(c,r,targets,mul)=>{const q=[{c,r,targets,mul}];let guard=0;
      while(q.length&&guard++<60){const e=q.shift();ev.push({t:'boom',c:e.c,r:e.r});
        for(const a of e.targets){const s=alive(a.c,a.r);if(!s||s.e=='steel')continue;const v=Math.max(0,HE.symVal(s)),boom=HE.SYM[s.k].boom;
          if(destroy(a.c,a.r,'blast')){cur.coins+=e.mul*v;if(boom&&HE.SYM[s.k].k!='volcano')q.push({c:a.c,r:a.r,targets:HE.SYM[s.k].k=='dynamite'?allCells().filter(b=>b.r==a.r):adjAt(a.c,a.r),mul:HE.SYM[s.k].k=='dynamite'?4:3})}}}},
    spawn:k=>{if(!k)return;R.bag.push(HE.newSym(R,k));ev.push(Object.assign({t:'spawn',k},cur?{c:cur.c,r:cur.r}:{}))},
    transform:(c,r,k)=>{const s=alive(c,r);if(!s)return;s.k=k;s.g=0;s.cnt=0;ev.push({t:'xform',c,r,k})},
    enhance:(c,r,e)=>{const s=alive(c,r);if(!s)return;s.e=e;ev.push({t:'enh',c,r,e})},
    retrig:(c,r)=>{if(!cur||cur.depth>=3)return;const n=echo?2:1;for(let i=0;i<n;i++){if(!alive(c,r))return;st.retrigs++;ev.push({t:'retrig',c,r,fc:cur.c,fr:cur.r});if(retrigMult)x.mult(retrigMult);if(midnight)x.xmult(1.1);trig(c,r,cur.depth+1)}},
    flag:k=>st.flags[k], setFlag:k=>{st.flags[k]=1},
    empties:()=>C*Rw-allCells().length, spinDestroyed:()=>st.dSpin,
    bagCount:f=>R.bag.filter(f).length,
    randSym:r=>pick(R,R.unl.sym.filter(k=>HE.SYM[k].r==r)),
    unlocked:k=>R.unl.sym.includes(k)};
  function destroy(c,r,how){
    const s=alive(c,r); if(!s||s.e=='steel') return false;
    const d=HE.SYM[s.k]; if(d.noRemove&&how!=='blast')return false;
    const perm=!d.noRemove&&(how!='blast'||blastPerm(s));
    s.dead=1; if(!perm)s.blasted=1;
    if(!s.temp){if(perm){R.bag=R.bag.filter(b=>b.u!==s.u);R.stats.destroyed++}else R.stats.temporaryBlasts=(R.stats.temporaryBlasts||0)+1} st.dSpin++;
    if(how!='eat') ev.push({t:'destroy',c,r,k:s.k,tmp:(perm&&!s.temp)?0:1});
    const prev=cur;
    if(d.die){cur={c,r,s,coins:0,depth:prev?prev.depth:0};d.die(x,s,c,r);if(cur.coins)x.bonusC(c,r,cur.coins);cur=prev}
    dieFns.forEach(o=>o.def.die(x,s,c,r,perm&&!s.temp));
    return true;
  }
  // a blast only removes a symbol for good if it's Junk, Cursed, or meant to break open (Piggy, Geode, Grapes)
  function blastPerm(s){const d=HE.SYM[s.k];return !!(d.die||d.tags.includes('Junk')||d.tags.includes('Cursed')||s.e=='cursed')}
  function baseCoins(s,p){
    const d=HE.SYM[s.k]; let n=HE.symVal(s);
    for(const o of coinFns) n+=o.def.coin(x,s);
    if(p.c!=null) n+=2*adjAt(p.c,p.r).filter(a=>a.s.k=='skull'&&a.s!==s).length;
    if(HE.pact(R,'blood')) n+=2;
    if(badomen&&n<0&&has(s,'Cursed')) n=-n;
    return n;
  }
  function trig(c,r,depth){
    const s=alive(c,r); if(!s) return;
    const prev=cur; cur={c,r,s,coins:0,depth};
    ev.push({t:'trig',c,r,depth});
    const d=HE.SYM[s.k];
    cur.coins+=baseCoins(s,{c,r});
    if(d.fx) d.fx(x);
    if(gluttony&&has(s,'Food')&&cur.coins>0) cur.coins*=3;
    if(has(s,'Lucky')&&cur.coins>0){const n=Math.min(2,allCells().filter(a=>a.s.k=='blackcat').length);if(n)cur.coins*=Math.pow(2,n)}
    if(!s.dead||cur.coins){st.C+=cur.coins;s._paid=(s._paid||0)+cur.coins;ev.push({t:'sym',c,r,n:cur.coins,C:st.C,depth})}
    if(s.e=='holo') x.mult(1); if(s.e=='prism') x.xmult(1.5);
    if(badomen&&has(s,'Cursed')) x.mult(1);
    if(s.e=='lucky'&&x.chance(.25)) x.retrig(c,r);
    if(s.e=='volatile'&&!s.dead){x.xmult(2,'VOLATILE');if(HE.rand(R)<.15){ev.push({t:'boom',c,r});for(const a of adjAt(c,r))destroy(a.c,a.r,'blast');destroy(c,r)}}
    cur=prev;
  }
  // 0) detonations from the Active item
  if(R.pendC){st.C+=R.pendC;ev.push({t:'coin',n:R.pendC,C:st.C});R.pendC=0}
  if(R.pendM){x.mult(R.pendM,'TORNADO');R.pendM=0}
  if(mev) ev.push({t:'mev',k:mevK,p:mevP});
  if(mevK=='coinrain'){const n=Math.max(3,Math.round(HE.rent(R)/R.spinsPer/3*mevP));st.C+=n;ev.push({t:'coin',n,C:st.C})}
  if(mevK=='termites'){const L=shuffle(R,allCells().filter(a=>a.s.e!='steel'&&!a.s.temp)).slice(0,2);L.forEach(a=>destroy(a.c,a.r))}
  // 1) countdowns
  for(let c=0;c<C;c++)for(let r=0;r<Rw;r++){const s=alive(c,r);if(!s)continue;const d=HE.SYM[s.k];
    if(d.cd&&s.cnt>=d.cd){s.cnt=0;cur={c,r,s,coins:0,depth:0};ev.push({t:'trig',c,r,depth:0,cd:1});d.cdFx(x,c,r);cur=null}}
  // 2) symbols, reel by reel

  const rig=HE.rigcraftOn(R)&&R.rigcraft, fuse=rig&&rig.kind==='fuse'&&rig.armed;
  let firedCell=-1;
  if(fuse){
    const c=rig.c,r=B[c]?.findIndex(s=>s?.u===fuse.u);
    rig.armed=null;
    if(r>=0&&rig.firedShift!==R.shift&&alive(c,r)&&HE.SYM[alive(c,r).k].boom){
      rig.firedShift=R.shift;firedCell=c*Rw+r;trig(c,r,0);
    }
  }
  const overtime=Math.min(3,(flag('overtime')&&R.firstSpin?1:0)+(mevK=='power'?mevP:0)+(chip=='overdrive'?1:0)+(R.overclock?1:0));
  for(let c=0;c<C;c++)for(let r=0;r<Rw;r++){if(c*Rw+r!==firedCell)trig(c,r,0);for(let k=0;k<overtime;k++)if(alive(c,r)){cur={c,r,s:alive(c,r),coins:0,depth:0};x.retrig(c,r);cur=null}}
if(soloAuditor(R)){
      const c=HE.auditCol(R),limit=HE.auditLimit(R);
      const paid=ev.reduce((sum,e)=>sum+((e.t==='sym'||e.t==='coin')&&e.c===c?Math.max(0,e.n||0):0),0);
      const fine=Math.max(0,paid-limit);
      if(fine){st.C-=fine;ev.push({t:'boss',c,r:Math.floor(Rw/2),n:-fine,C:st.C,lab:'REEL '+(c+1)+' CAP'})}
    }
  // boss: the auditor skips your best symbol
  const audit=R.vsAudit;R.vsAudit=0;
  if((R.boss=='auditor'&&!soloAuditor(R))||R.boss=='house'||audit){let best=null;for(let c=0;c<C;c++)for(let r=0;r<Rw;r++){const s=B[c][r];if(s&&s._paid>0&&(!best||s._paid>best.n))best={c,r,n:s._paid}}
    if(best){st.C-=best.n;ev.push({t:'boss',c:best.c,r:best.r,n:-best.n,C:st.C,lab:'AUDITED'})}}
  // 3) patterns
  const pats=HE.findPatterns(R); let jackpot=false;
  let tunnelTag=null; if(flag('tunnel')){const cnt={};R.bag.forEach(s=>HE.SYM[s.k].tags.forEach(t=>cnt[t]=(cnt[t]||0)+1));tunnelTag=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]}
  const twice=flag('patTwice');
  for(const p of (twice?pats.concat(pats):pats)){
    const P=HE.PAT.find(q=>q.k==p.k); let v=HE.patVal(R,p.k);
    const star=p.cells.some(([c,r])=>{const s=alive(c,r);return s&&s.e=='starred'});
    if(!P.x){v+=(patBonus[p.k]||0)+(mevK=='fever'?3*mevP:0);if(star)v*=2}else if(star)v=1+(v-1)*2;
    ev.push({t:'pat',k:p.k,cells:p.cells,tag:p.tag,n:P.n});
    cur=null;
    if(P.x){let f=v;if(R.boss=='taxman'||R.boss=='house')f=1+(f-1)/2;x.xmult(f,P.n)}
    else{v+=patPlus;if(tunnelTag&&(p.tag==tunnelTag||p.tag=='Wild'))v*=2;if(R.boss=='taxman'||R.boss=='house')v=Math.ceil(v/2);x.mult(v,P.n)}
    if(flag('siren'))x.xmult(1.2,'SIREN');
    if(p.k=='line5'){if(!jackpot)R.stats.jackpots++;jackpot=true;if(flag('bell'))x.xmult(3,'BELL')}
    if(!st.flags['pl_'+p.k]&&p.cells.some(([c,r])=>{const s=alive(c,r);return s&&HE.SYM[s.k].planet})){st.flags['pl_'+p.k]=1;R.patLv[p.k]=(R.patLv[p.k]||0)+1;ev.push({t:'lvl',k:p.k,lv:R.patLv[p.k]})}
  }
  if(jackpot&&flag('conductor')){HE.PAT.forEach(p=>R.patLv[p.k]=(R.patLv[p.k]||0)+1);ev.push({t:'lvl',k:'all'})}
  R.stats.pats+=pats.length;
  // 4) relics, in bar order
  cur=null;
  R.relics.forEach((rel,i)=>{if(i===R.disabled)return;let d=HE.REL[rel.k],r2=rel;
    if(d.copy){const nx=R.relics[i+1];if(!nx||i+1===R.disabled||HE.REL[nx.k].copy)return;d=HE.REL[nx.k];r2={...nx}}
    if(!d.score)return;relSrc=i;ev.push({t:'relic',i});d.score(x,r2);relSrc=-1});
  relSrc=-1;
  // 4b) pacts, events and wagers
  if(HE.pact(R,'wrath')){const t=allCells().filter(a=>a.s.e!='steel'&&!a.s.temp);if(t.length){const a=t[Math.floor(HE.rand(R)*t.length)];destroy(a.c,a.r)}x.mult(Math.floor(R.stats.destroyed/2),'WRATH')}
  if(HE.pact(R,'pride'))x.xmult(2,'PRIDE');
  if(mevK=='hot')x.xmult(1+mevP,'HOT MACHINE');
  if(mevK=='cold')x.xmult(.5,'COLD MACHINE');
  if(mev&&flag('stormfront'))x.xmult(1.5,'STORM');
  if(chip=='hottag'){const tags=HE.TAGS.filter(t=>t!='Junk');const tg=tags[Math.floor(HE.rand(R)*tags.length)];const n=x.count(tg);
    ev.push({t:'pmod',lab:'HOT TAG: '+tg.toUpperCase(),win:n>0});if(n)x.mult(2*n,'HOT TAG');else x.xmult(.5,'HOT TAG')}
  if(chip=='snake'){const a=1+Math.floor(HE.rand(R)*6),b=1+Math.floor(HE.rand(R)*6);ev.push({t:'pmod',lab:`SNAKE EYES: ${a} + ${b}`,win:a+b!=7});
    x.xmult(a==1&&b==1?36:a+b==7?0:(a+b)/7,'DICE')}
  const kill=(chip=='overdrive'?3:0)+(R.overclock?2:0);
  if(kill){shuffle(R,allCells().filter(a=>a.s.e!='steel'&&!a.s.temp)).slice(0,kill).forEach(a=>destroy(a.c,a.r))}
  // 5) payout
  let pay=Math.max(0,Math.floor(st.C*st.M));
  const boost=defs.reduce((a,o)=>a*(o.def.chipBoost||1),1);
  const mod=(lab,f,win)=>{pay=Math.max(0,Math.floor(pay*f));ev.push({t:'pmod',lab,win:win==null?f>=1:win,f})};
  if(flag('toss')){const win=HE.rand(R)<.5;pay=Math.floor(pay*(win?2:.75));ev.push({t:'toss',win})}
  if(flag('doubledown')){const w=HE.rand(R)<.5;mod(w?'DOUBLE DOWN ×3':'DOUBLE DOWN ×0.4',w?3:.4)}
  if(R.flip){const w=HE.rand(R)<.5;mod(w?'COIN FLIP ×3':'COIN FLIP ×0.5',w?3:.5)}
  if(HE.pact(R,'greed')){if(HE.rand(R)<.25)mod('THE DEVIL TAKES IT ALL',0);else mod('GREED ×2',2)}
  if(devil){const w=HE.rand(R)<.5;mod(w?'DEVIL\'S TOSS ×2':'DEVIL\'S TOSS ×0.5',w?2:.5)}
  const bigPat=pats.some(p=>p.k=='line5'||p.k=='full'), full=pats.some(p=>p.k=='full');
  if(chip){R.stats.chips=(R.stats.chips||0)+1;
    if(chip=='dbl'){const w=HE.rand(R)<.5;mod(w?'DOUBLE!':'NOTHING.',w?2*boost:0,w)}
    if(chip=='longshot'){mod(full?'LONG SHOT ×20!':'LONG SHOT MISSED',full?20*boost:.5,full);if(full)R.stats.chipWin=1}
    if(chip=='parlay'){const n=pats.length;mod(n?`PARLAY ×${(Math.pow(1.4,n)*boost).toFixed(1)}`:'PARLAY BUST',n?Math.pow(1.4,n)*boost:0,n>0)}
    if(chip=='insurance'){const fl=Math.floor(HE.rent(R)*.1);if(pay<fl){pay=fl;ev.push({t:'pmod',lab:'INSURANCE PAYS',win:true})}}
    if(chip=='roulette'){if(HE.rand(R)<5/6)mod('CLICK. ×3',3*boost,true);else{mod('BANG.',0,false);if(R.relics.length){const i=Math.floor(HE.rand(R)*R.relics.length);const lost=R.relics.splice(i,1)[0];ev.push({t:'pmod',lab:'LOST '+HE.REL[lost.k].n.toUpperCase(),win:false})}}}
    if(chip=='lottery'){const w=HE.rand(R)<1/12;mod(w?'LOTTERY ×50!!':'NO LUCK ×0.7',w?50*boost:.7,w)}
    if(chip=='allin'){const bet=Math.floor(R.money*.25);if(bigPat){const n=Math.floor(bet*5*boost);R.money+=n;R.stats.chipWin=1;ev.push({t:'pmod',lab:'ALL IN WINS +$'+HE.fmt(n),win:true})}else{R.money-=bet;ev.push({t:'pmod',lab:'ALL IN LOST −$'+HE.fmt(bet),win:false})}}
  }
  if(HE.pact(R,'pride')&&!pats.length){const lose=Math.floor(R.money*.25);R.money-=lose;ev.push({t:'boss',n:-lose,lab:'PRIDE'})}
  if((R.boss=='croupier')&&!pats.length){const lose=Math.floor(R.money*.1);R.money-=lose;ev.push({t:'boss',n:-lose,lab:'CROUPIER'})}
  ev.push({t:'payout',C:st.C,M:st.M,pay});
  // cleanup + bookkeeping
  for(let c=0;c<C;c++)for(let r=0;r<Rw;r++){const s=B[c][r];if(s){delete s._paid;delete s.wildT;if(s.dead){B[c][r]=null;if(s.blasted){delete s.dead;delete s.blasted}}}}
  R.shiftBest=Math.max(R.shiftBest||0,pay);
  R.money+=pay; R.earn+=pay; R.stats.earned+=pay; R.stats.spins++; R.stats.best=Math.max(R.stats.best,pay); R.stats.bestM=Math.max(R.stats.bestM,st.M);
  R.stats.maxRetrig=Math.max(R.stats.maxRetrig,st.retrigs);
  const info={pats:pats.length,retrigs:st.retrigs,M:st.M,C:st.C};
  R.relics.forEach(rel=>{const d=HE.REL[rel.k];if(d.endSpin)d.endSpin(R,rel,pay,info)});
  R.spin++; R.firstSpin=0; if(R.active) R.active.ch=Math.min(HE.ACT[R.active.k].ch,R.active.ch+1);
  R.disabled=-1; R.phase='pick'; R.lastPay=pay; R.lastMev=R.mev; R.mev=null; R.chipOn=null; R.flip=0; R.overclock=0;
  return {ev, C:st.C, M:st.M, pay, pats, retrigs:st.retrigs, shiftEnd:R.spin>=R.spinsPer};
};

/* ---------- picks (after every spin) ---------- */
HE.rollRarity = (R,table) => {const ci=Math.min(2,Math.floor(R.shift/3));let w=table[ci].slice();
  if(HE.relHas(R,'pickLuck')&&table===HE.T.pickOdds) w=table[Math.min(2,ci+1)].map((v,i)=>i==3?v+3:v);let r=pickW(R,w);
  if(HE.pact(R,'serpent')&&table===HE.T.pickOdds&&HE.rand(R)<.5) r=Math.min(3,r+2);return r};
HE.pickChoices = function(R){
  return R.choices=HE.stream(R,'p'+R.shift+'.'+R.spin+'.'+(R.pickRoll||0),()=>{const focus=HE.rigFocusedPick(R);const out=focus?[focus]:[]; let guard=0;
  while(out.length<3&&guard++<50){let r=HE.rollRarity(R,HE.T.pickOdds);let L=R.unl.sym.filter(k=>HE.offerTier(R,k)===r&&!out.includes(k));
    while(!L.length&&r>0){r--;L=R.unl.sym.filter(k=>HE.offerTier(R,k)===r&&!out.includes(k))}
    const k=pickTagFair(R,L);if(k)out.push(k)}
  return out});
};
HE.takePick = (R,k) => {if(R.phase!='pick'||!R.choices||!R.choices.includes(k))return false;R.bag.push(HE.newSym(R,k));R.choices=null;R.pickRoll=0;return HE.afterPick(R)};
HE.skipPick = R => {if(R.phase!='pick')return false;R.rerolls++;const tj=HE.relSum(R,'tipjar');if(tj)R.money+=nice(HE.rent(R)*tj);R.choices=null;R.pickRoll=0;return HE.afterPick(R)};
HE.rerollPick = R => {if(R.phase!='pick'||R.rerolls<=0)return false;R.rerolls--;R.pickRoll=(R.pickRoll||0)+1;return HE.pickChoices(R)};
HE.afterPick = R => {if(R.spin>=R.spinsPer){R.phase='rent';return 'rent'}R.phase='idle';return 'idle'};

/* ---------- end of shift ---------- */
// Tonight's take (+ any Shark/Windfall credit) must cover rent. Savings can bail you
// out at 3x the shortfall, once per Casino.
HE.rentInfo = R => {const rent=HE.rent(R),have=R.earn+R.credit,short=Math.max(0,rent-have),ci=Math.floor(R.shift/3);
  const bailCost=short?nice(rent-Math.min(rent,R.credit)+2*short):0;
  return {rent,earn:R.earn,credit:R.credit,short,bailCost,canBail:short>0&&R.bailCasino!==ci,afford:R.money>=bailCost}};
HE.payRent = function(R,bail){
  if(R.phase!='rent') return null;
  const I=HE.rentInfo(R), rent=I.rent, wasBoss=!!R.boss;
  let bailed=false, net=false;
  R.shiftLedger=R.shiftLedger||[];
  const portion=R.earn>0?(R.shiftBest||0)/R.earn:0;
  R.stats.largestShiftShare=Math.max(R.stats.largestShiftShare||0,portion);
  R.shiftLedger.push({shift:R.shift,rent,earned:R.earn,peak:R.shiftBest||0,boss:R.boss,credit:R.credit});
  if(I.short>0&&HE.relHas(R,'safetynet')){const i=R.relics.findIndex(r=>HE.REL[r.k].safetynet);R.relics.splice(i,1);net=true}
  else if(I.short>0){
    if(!(bail&&I.canBail&&I.afford)){R.phase='over';return {bust:true,rent,short:I.short}}
    R.money-=I.bailCost; R.bailCasino=Math.floor(R.shift/3); bailed=true;
  } else R.money-=rent-Math.min(rent,R.credit);
  R.credit=0; let interest=0, heist=0, rotted=[];
  const hz=HE.relSum(R,'heist'); if(hz){heist=Math.floor(R.money*hz);R.money-=heist}
  if(HE.pact(R,'gluttony')){for(let i=0;i<2;i++){const L=R.bag.filter(s=>HE.SYM[s.k].tags.includes('Food'));const s=pick(R,L);if(s){R.bag=R.bag.filter(b=>b!==s);rotted.push(s.k)}}}
  const ir=HE.relSum(R,'interest'); if(ir){interest=Math.floor(Math.min(R.money*ir,HE.rentAt(R,R.shift+1)*.5));R.money+=interest}
  R.relics.forEach(rel=>{const d=HE.REL[rel.k];if(d.endShift)d.endShift(R,rel)});
  R.stats.shiftsCleared++; if(wasBoss)R.stats.bosses++;
  R.shift++;
  if(R.shift>=HE.T.shifts&&!R.endless){R.phase='won';return {won:true,rent,interest,bailed,net,heist,rotted}}
  R.phase = wasBoss?'bossreward':'doors';
  if(wasBoss) HE.bossRewards(R);
  return {rent,interest,wasBoss,bailed,net,heist,rotted};
};
HE.bossRewards = function(R){return HE.stream(R,'r'+R.shift,()=>{
  const out=[]; const L=R.unl.rel.filter(k=>HE.REL[k].r>=1&&!R.relics.some(r=>r.k==k));
  shuffle(R,L); const rare=L.filter(k=>HE.REL[k].r>=2), unc=L.filter(k=>HE.REL[k].r==1);
  if(rare[0])out.push({rel:rare[0]}); if(rare[1])out.push({rel:rare[1]}); if(unc[0])out.push({rel:unc[0]});
  if(!R.expanded&&HE.rand(R)<HE.T.expandChance&&(R.cols<6||R.rows<4)) out[out.length-1]={expand:R.cols<6?'reel':'row'};
  R.rewards=out; return out;});
};
HE.takeReward = function(R,i){
  const o=R.rewards&&R.rewards[i]; if(!o||R.phase!='bossreward') return false;
  if(o.expand){if(o.expand=='reel')R.cols++;else R.rows++;R.expanded=1;R.board=null}
  else{if(R.relics.length>=HE.slots(R))return 'full';R.relics.push({k:o.rel})}
  R.rewards=null; R.phase='doors'; return true;
};

/* ---------- doors between shifts ---------- */
HE.doors = function(R){
  if(R.doorList&&R.doorShift==R.shift) return R.doorList;
  const pool=['alley','vault','chapel'];if(HE.PACT&&R.pacts.length<HE.pslots(R))pool.push('crossroads');
  const others=HE.stream(R,'d'+R.shift,()=>shuffle(R,pool));
  R.doorShift=R.shift; return R.doorList=['shop',others[0],others[1]];
};
HE.enterDoor = function(R,d){
  if(R.phase!='doors') return false;
  if(HE.routePending(R))return false;
  R.door=d;
  if(d=='shop'){HE.makeShop(R);R.phase='shop'}
  if(d=='alley'){R.event=HE.stream(R,'e'+R.shift,()=>pick(R,Object.keys(HE.EVENTS).filter(k=>!HE.EVENTS[k].cond||HE.EVENTS[k].cond(R))));R.phase='event'}
  if(d=='vault'){R.vaultRel=HE.stream(R,'v'+R.shift,()=>pick(R,R.unl.rel.filter(k=>HE.REL[k].r>=1&&HE.REL[k].r<=2&&(R.vs||!R.relics.some(r=>r.k==k)))));R.phase='vault'}
  if(d=='chapel'){R.chapelLeft=2;R.phase='chapel'}
  if(d=='crossroads'){R.pactOffer=HE.stream(R,'x'+R.shift,()=>shuffle(R,Object.keys(HE.PACT).filter(k=>!R.pacts.includes(k))).slice(0,2));R.phase='crossroads'}
  return true;
};
HE.takePact = function(R,k){if(R.phase!='crossroads'&&R.phase!='event'&&R.phase!='eventdone')return false;if(!HE.PACT[k]||R.pacts.includes(k)||R.pacts.length>=HE.pslots(R))return false;
  R.pacts.push(k);R.stats.pacts=(R.stats.pacts||0)+1;R.pactOffer=null;return true};
HE.breakPact = function(R,i){if(R.phase!='chapel'||!R.pacts[i])return false;R.pacts.splice(i,1);R.chapelLeft=0;return true};
HE.useChip = function(R,i){if(R.phase!='idle'||R.chipOn||!R.chips[i])return false;R.chipOn=R.chips.splice(i,1)[0];return true};
HE.leaveRoom = function(R){R.doorList=null;R.shop=null;R.event=null;R.phase='idle';HE.startShift(R);return true};
HE.vaultTake = function(R){
  if(R.phase!='vault'||!R.vaultRel) return false;
  if(R.relics.length>=HE.slots(R)) return 'full';
  R.relics.push({k:R.vaultRel}); R.rentMul[R.shift]=1.5; R.vaultRel=null; return true;
};

/* ---------- shop ---------- */
HE.unit = R => baseRentAt(R,R.shift);
HE.randRelic = (R,r) => {const L=R.unl.rel.filter(k=>HE.REL[k].r==r&&(R.vs||!R.relics.some(x=>x.k==k)));return pick(R,L)};
HE.makeShop = function(R,gen){
  gen=gen||0;
  return HE.stream(R,'s'+R.shift+'.'+gen,()=>{
  const U=HE.unit(R), pm=HE.priceMul(R), syms=[], rels=[], forts=[], chips=[];
  for(let i=0;i<3;i++){let r=HE.rollRarity(R,HE.T.pickOdds);let k=null;for(;r>=0&&!k;r--)k=pickTagFair(R,R.unl.sym.filter(q=>HE.offerTier(R,q)===r&&!syms.some(s=>s.k==q)));if(k)syms.push({k,p:nice(U*HE.T.symPrice[HE.offerTier(R,k)]*pm)})}
  for(let i=0;i<2;i++){let r=HE.rollRarity(R,HE.T.relOdds);let k=null;for(;r>=0&&!k;r--)k=HE.randRelic(R,r+0);if(k&&!rels.some(x=>x.k==k))rels.push({k,p:nice(U*HE.T.relPrice[HE.REL[k].r]*pm)})}
  const fk=Object.keys(HE.FORT).filter(k=>!HE.FORT[k].vs);forts.push({k:pick(R,fk),p:nice(U*HE.T.fortPrice*pm)});
  if(R.vs){const sk=Object.keys(HE.FORT).filter(k=>HE.FORT[k].vs);forts.push({k:pick(R,sk),p:nice(U*HE.T.fortPrice*.8*pm)})}
  if(HE.CHIP){const ck=shuffle(R,Object.keys(HE.CHIP));for(let i=0;i<2;i++)chips.push({k:ck[i],p:nice(U*.18*pm)})}
  const ak=Object.keys(HE.ACT).filter(k=>!R.active||k!=R.active.k);const acts=[{k:pick(R,ak),p:nice(U*.3*pm)}];
  HE.rigShopOffer(R,syms,U,pm);
  R.shop={syms,rels,forts,chips,acts,rerolls:gen};
  return R.shop;});
};
HE.takenKey = (R,kind,i) => R.shift+'.'+(R.shop?R.shop.rerolls:0)+'.'+kind+'.'+i;
HE.removePrice = R => nice(HE.unit(R)*HE.T.removePrice*(1+.25*R.stats.removes)*HE.priceMul(R));
HE.rerollPrice = R => nice(HE.unit(R)*HE.T.rerollPrice*(1+.5*(R.shop?R.shop.rerolls:0))*HE.priceMul(R));
HE.relSell = (R,i) => {const rel=R.relics[i];if(!rel)return 0;const d=HE.REL[rel.k];return nice(HE.unit(R)*HE.T.relPrice[d.r]*.3)+(d.sellVal?d.sellVal(rel):0)};
HE.buy = function(R,kind,i){
  const S=R.shop; if(!S) return false;
  if(kind=='reroll'){const p=HE.rerollPrice(R);if(R.money<p)return false;R.money-=p;HE.makeShop(R,S.rerolls+1);return true}
  const it=S[kind][i]; if(!it||it.sold||R.money<it.p) return false;
  if(R.taken[HE.takenKey(R,kind,i)]) return 'taken';
  if(kind=='rels'&&R.vs&&R.relics.some(r=>r.k==it.k)) return 'owned';
  if(kind=='rels'&&R.relics.length>=HE.slots(R)) return 'full';
  if(kind=='forts'&&R.forts.length>=HE.fslots(R)) return 'full';
  if(kind=='chips'&&R.chips.length>=HE.cslots(R)) return 'full';
  R.money-=it.p; it.sold=1; R.stats.bought++;
  if(kind==='syms'&&it.focus&&R.rigcraft)R.rigcraft.shopBought=R.shift;
  if(kind=='syms') R.bag.push(HE.newSym(R,it.k));
  if(kind=='rels') R.relics.push({k:it.k});
  if(kind=='forts') R.forts.push(it.k);
  if(kind=='chips') R.chips.push(it.k);
  if(kind=='acts') R.active={k:it.k,ch:0};
  return true;
};
HE.sellRelic = (R,i) => {const v=HE.relSell(R,i);if(!R.relics[i])return false;R.relics.splice(i,1);R.money+=v;return v};
HE.moveRelic = (R,i,j) => {if(j<0||j>=R.relics.length)return false;const [a]=R.relics.splice(i,1);R.relics.splice(j,0,a);return true};
HE.removeSym = function(R,u,free){
  const s=R.bag.find(b=>b.u==u); if(!s||HE.SYM[s.k].noRemove) return false;
  if(!free){const p=HE.removePrice(R);if(R.money<p)return false;R.money-=p;R.stats.removes++}
  R.bag=R.bag.filter(b=>b.u!=u); return true;
};

/* ---------- fortunes ---------- */
HE.useFort = function(R,i,arg){
  const k=R.forts[i]; if(!k) return false; const F=HE.FORT[k];
  const s = arg!=null&&F.pick=='bag' ? R.bag.find(b=>b.u==arg) : null;
  if(F.pick=='bag'&&!s) return false;
  switch(k){
    case 'purge': if(HE.SYM[s.k].noRemove) return false; R.bag=R.bag.filter(b=>b.u!=s.u); break;
    case 'clone': {const n=HE.newSym(R,s.k);n.g=s.g;n.e=s.e;R.bag.push(n);break}
    case 'paytable': if(!HE.PAT.some(p=>p.k==arg)) return false; R.patLv[arg]=(R.patLv[arg]||0)+1; break;
    case 'windfall': R.credit+=nice(HE.unit(R)*.4); break;
    case 'sabskull': case 'audit': case 'jam': case 'debt2': R.outbox.push({t:'sab',k}); break;
    case 'pickpocket': R.outbox.push({t:'sab',k}); R.nudges++; break;
    case 'alchemy': {const L=shuffle(R,R.bag.filter(b=>HE.SYM[b.k].r==0&&!HE.SYM[b.k].noPool)).slice(0,3);const U=R.unl.sym.filter(q=>HE.SYM[q].r==1);L.forEach(b=>{b.k=pick(R,U);b.g=0;b.cnt=0});break}
    case 'battery': if(!R.active) return false; R.active.ch=HE.ACT[R.active.k].ch; break;
    case 'steady': R.nudges+=3; break;
    case 'hex': R.outbox.push({t:'sab',k}); break;
    case 'blankcheck': R.extraSlots=(R.extraSlots||0)+1; break;
    case 'exorcism': {const bad=['skull','spider','web','rat'];const n=R.bag.length;R.bag=R.bag.filter(b=>!bad.includes(b.k));let c=0;R.bag.forEach(b=>{if(b.e=='cursed'){b.e=null;c++}});R.lastMsg=`🕊️ Cleansed ${n-R.bag.length} symbols and ${c} curses.`;break}
    case 'mystery': R.lastMsg=mystery(R); break;
    default: if(F.enh) s.e=F.enh;
  }
  R.forts.splice(i,1); return true;
};

function mystery(R){const U=HE.unit(R),roll=Math.floor(HE.rand(R)*9);
  switch(roll){
    case 0:{const n=nice(U*.3);R.money+=n;return `🥡 A winning ticket inside! +$${HE.fmt(n)}`}
    case 1:{const k=HE.randRelic(R,2);if(k&&R.relics.length<HE.slots(R)){R.relics.push({k});return `🥡 A tiny ${HE.REL[k].e} ${HE.REL[k].n} falls out!`}R.money+=nice(U*.3);return '🥡 A roll of bills inside!'}
    case 2:HE.PAT.forEach(p=>R.patLv[p.k]=(R.patLv[p.k]||0)+1);return '🥡 "Fortune favours you." Every Pattern levels up!';
    case 3:R.rerolls+=2;R.nudges+=3;return '🥡 +2 Rerolls and +3 Nudges.';
    case 4:if(HE.CHIP){const k=pick(R,Object.keys(HE.CHIP));R.chips.push(k);return `🥡 A ${HE.CHIP[k].e} ${HE.CHIP[k].n} chip was baked inside.`}return '🥡 Delicious. Nothing else.';
    case 5:R.bag.push(HE.newSym(R,'spider'),HE.newSym(R,'spider'));return '🥡 Two spiders crawl out. Into your Bag.';
    case 6:{const n=Math.floor(R.money*.1);R.money-=n;return `🥡 "Your wallet feels lighter." −$${HE.fmt(n)}`}
    case 7:if(R.relics.length){const i=Math.floor(HE.rand(R)*R.relics.length);const [l]=R.relics.splice(i,1);return `🥡 "Let it go." Your ${HE.REL[l.k].e} ${HE.REL[l.k].n} crumbles to dust.`}return '🥡 The paper is blank. Ominous.';
    default:{const L=shuffle(R,R.bag.filter(b=>!b.e)).slice(0,3);L.forEach(b=>b.e='cursed');return `🥡 "Misfortune." ${L.length} symbols in your Bag are now Cursed.`}}}

/* ---------- back alley events ---------- */
HE.EVENTS = {
  shark:{n:'The Loan Shark',e:'🦈',d:'A man in a shiny suit leans against the wall. "Short on rent? I can help. For a price."',
    opts:R=>{const L=HE.unit(R),debt=R.bag.filter(s=>s.k=='debt').length,repay=nice(L*.6*Math.max(1,debt/3));const o=[];
      const cover=nice(L*.6);o.push({t:`Borrow: he covers ${'$'+HE.fmt(cover)} of your next rent (adds 3 Debt to your Bag)`,run:()=>{R.credit+=cover;for(let i=0;i<3;i++)R.bag.push(HE.newSym(R,'debt'));return 'He counts the bills slowly. "Don\'t make me come looking."'}});
      if(debt)o.push({t:`Pay back ${'$'+HE.fmt(repay)} (removes all Debt)`,ok:R.money>=repay,run:()=>{R.money-=repay;R.bag=R.bag.filter(s=>s.k!='debt');return '"Pleasure doing business."'}});
      o.push({t:'Walk away',run:()=>'You keep walking. He keeps smiling.'});return o}},
  mystery:{n:'Mystery Machine',e:'🕹️',d:'An unplugged slot machine hums anyway. A sticker says ONE PULL.',
    opts:R=>{const p=nice(HE.unit(R)*.3);return[{t:`Pull it (${'$'+HE.fmt(p)})`,ok:R.money>=p,run:()=>{R.money-=p;
      if(HE.rand(R)<.6){const k=HE.randRelic(R,pickW(R,[45,45,10,0]));if(k&&R.relics.length<HE.slots(R)){R.relics.push({k});return `It spits out ${HE.REL[k].e} ${HE.REL[k].n}!`}R.money+=p*2;return 'Coins pour out of the tray!'}
      R.bag.push(HE.newSym(R,'spider'),HE.newSym(R,'spider'));return 'Two spiders crawl out of the coin slot. Into your Bag.'}},{t:'Leave it alone',run:()=>'Probably for the best.'}]}},
  pawn:{n:'Pawn Broker',e:'🏚️',d:'"I pay double what those shop clowns do. Cash, no questions."',
    opts:R=>R.relics.map((rel,i)=>({t:`Sell ${HE.REL[rel.k].e} ${HE.REL[rel.k].n} for ${'$'+HE.fmt(HE.relSell(R,i)*2)}`,run:()=>{const v=HE.relSell(R,i)*2;R.relics.splice(i,1);R.money+=v;return 'He tucks it under the counter.'}})).concat([{t:'Nothing today',run:()=>'"Your loss."'}])},
  teller:{n:'Fortune Teller',e:'🔮',d:'"Cross my palm with nothing at all. I like your face. Pick a fortune."',cond:R=>R.forts.length<HE.fslots(R),
    opts:R=>{const L=shuffle(R,Object.keys(HE.FORT)).slice(0,3);return L.map(k=>({t:`${HE.FORT[k].e} ${HE.FORT[k].n}: ${HE.FORT[k].d}`,run:()=>{R.forts.push(k);return 'The cookie is still warm.'}}))}},
  purse:{n:'Dropped Purse',e:'👛',d:'A fat purse lies in the gutter. A skull charm dangles from the zipper.',
    opts:R=>{const v=nice(HE.unit(R)*.35);return[{t:`Take it (+${'$'+HE.fmt(v)}, adds a Skull)`,run:()=>{R.money+=v;R.bag.push(HE.newSym(R,'skull'));return 'You feel watched.'}},{t:'Leave it',run:()=>'Someone else\'s problem.'}]}},
  well:{n:'Wishing Well',e:'⛲',d:'The bottom of the well glitters with coins and something brighter.',
    opts:R=>{const p=nice(HE.unit(R)*.15);return[{t:`Toss in ${'$'+HE.fmt(p)} (40%: a Rare relic)`,ok:R.money>=p,run:()=>{R.money-=p;
      if(HE.rand(R)<.4){const k=HE.randRelic(R,2);if(k&&R.relics.length<HE.slots(R)){R.relics.push({k});return `A wish granted: ${HE.REL[k].e} ${HE.REL[k].n}!`}}return 'Plink. Nothing happens.'}},{t:'Keep your coins',run:()=>'Wishes are for suckers.'}]}},
  magician:{n:'Street Magician',e:'🪄',d:'"Watch closely! Your three cheapest symbols... become something else!"',
    opts:R=>[{t:'Let him do the trick',run:()=>{const L=R.bag.filter(s=>!HE.SYM[s.k].noRemove).sort((a,b)=>HE.symVal(a)-HE.symVal(b)).slice(0,3);
      L.forEach(s=>{const r=Math.min(2,HE.SYM[s.k].r+1);s.k=pick(R,R.unl.sym.filter(q=>HE.SYM[q].r==r))||s.k;s.g=0;s.cnt=0});return 'Ta-da! '+L.map(s=>HE.SYM[s.k].e).join(' ')}},{t:'No thanks',run:()=>'He bows anyway.'}]}};
Object.assign(HE.EVENTS,{
  ioubuyer:{n:'The Debt Broker',e:'🧾',d:'"Your rival owes the Shark. I can make sure he collects... on your behalf."',cond:R=>R.vs,
    opts:R=>{const p=nice(HE.unit(R)*.35);return[{t:`Pay ${'$'+HE.fmt(p)}: add 2 Debt to your rival's Bag`,ok:R.money>=p,run:()=>{R.money-=p;R.outbox.push({t:'sab',k:'debt2'});return '"Consider it done."'}},{t:'Not my business',run:()=>'He shrugs and lights a cigar.'}]}},
  bookie:{n:'The Bookie',e:'📒',d:'"I\'m taking bets on tonight. Think you\'ll out-earn your rival next Shift?"',cond:R=>R.vs&&!R.bet,
    opts:R=>{const p=nice(HE.unit(R)*.3);return[{t:`Bet ${'$'+HE.fmt(p)} on yourself (win: 3× back)`,ok:R.money>=p,run:()=>{R.money-=p;R.bet={amt:p,shift:R.shift};return '"Pleasure. Don\'t choke."'}},{t:'No bet',run:()=>'"Your loss, pal."'}]}}});
HE.eventOpts = R => R.event?HE.EVENTS[R.event].opts(R):[];
HE.eventChoose = function(R,i){const o=HE.eventOpts(R)[i];if(!o||o.ok===false)return null;const msg=HE.stream(R,'eo'+R.shift,()=>o.run());R.event=null;R.phase='eventdone';return msg||'Done.'};

/* ---------- versus ---------- */
HE.applySab = function(R,k){
  if(k=='sabskull'){R.bag.push(HE.newSym(R,'skull'));return 'slipped a 💀 Skull into your Bag!'}
  if(k=='debt2'){R.bag.push(HE.newSym(R,'debt'),HE.newSym(R,'debt'));return 'bought your IOU: 2 📉 Debt added to your Bag!'}
  if(k=='audit'){R.vsAudit=1;return 'called a 🧐 Tax Audit on your next spin!'}
  if(k=='jam'){R.vsJam=1;return 'jammed one of your reels with 🥫 Tin Cans next spin!'}
  if(k=='hex'){R.vsHex=1;return 'put a 🪬 Hex on your next spin!'}
  if(k=='pickpocket'){if(R.nudges>0)R.nudges--;else R.nudgeDebt++;return 'pickpocketed one of your Nudges!'}
  return null;
};
HE.bossChoices = (R,bi) => HE.stream(R,'bp'+bi,()=>shuffle(R,Object.keys(HE.BOSS).filter(k=>!HE.BOSS[k].final)).slice(0,3));
HE.setBoss = (R,bi,k) => {if(HE.BOSS[k]&&!HE.BOSS[k].final)R.bosses[bi]=k};
HE.resolveBet = (R,won) => {const b=R.bet;if(!b)return 0;R.bet=null;if(won){R.money+=b.amt*3;return b.amt*3}return 0};
HE.allUnlocked = () => ({sym:Object.keys(HE.LOCKED_SYM),rel:Object.keys(HE.LOCKED_REL)});
// Daily Duel result codes: day.shift.earned(base36).checksum
HE.duelCode = R => {const day=R.seed,sh=R.phase=='won'?9:R.shift,e=Math.round(R.stats.earned).toString(36);const c=((day*31+sh*7)^parseInt(e.slice(0,6),36))%997;return `HE-${day}-${sh}-${e}-${c.toString(36)}`};
HE.readDuel = code => {const m=/^HE-(\d+)-(\d+)-([0-9a-z]+)-([0-9a-z]+)$/i.exec(String(code).trim());if(!m)return null;const day=+m[1],sh=+m[2],e=m[3].toLowerCase();
  if((((day*31+sh*7)^parseInt(e.slice(0,6),36))%997).toString(36)!=m[4].toLowerCase())return null;return {day,shift:sh,won:sh>=9,earned:parseInt(e,36)}};

/* ---------- meta: tokens + achievements ---------- */
HE.tokensFor = (R,won) => R.stats.shiftsCleared + 3*R.stats.bosses + Math.floor(Math.log10(Math.max(1,R.stats.best))) + (won?10:0);
HE.achCheck = function(R,meta,res){
  const got=[], have=k=>meta.ach&&meta.ach[k], ok=k=>{if(!have(k)&&!got.includes(k))got.push(k)};
  if(R.stats.destroyed>=25) ok('boom'); if(R.stats.jackpots) ok('jackpot'); if(R.stats.best>=1e4) ok('bigspin'); if(R.stats.best>=1e6) ok('bigspin2');
  if(R.stats.eaten>=15) ok('eat'); if(R.stats.bosses>=1) ok('casino1'); if(R.phase=='won') ok('win');
  if(R.bag.filter(s=>HE.SYM[s.k].tags.includes('Cursed')).length>=8) ok('curse');
  if(R.pacts&&R.pacts.length>=2) ok('devil'); if((R.stats.events||0)>=8) ok('storm'); if(R.stats.chipWin) ok('allin');
  if(res&&res.retrigs>=30) ok('retrig'); if(R.stats.bestM>=100) ok('mult100'); if(R.expanded) ok('expand'); if(R.phase=='over') ok('broke');
  return got;
};

/* ---------- save / load (board stored by symbol id) ---------- */
HE.serialize = R => {const o=Object.assign({},R);o.board=R.board?R.board.map(col=>col.map(s=>s?(s.temp?{t:s.k}:s.u):null)):null;o.rest=R.rest.map(s=>s.u);return JSON.stringify(o)};
HE.deserialize = str => {const R=JSON.parse(str);const map=new Map(R.bag.map(s=>[s.u,s]));
  R.board=R.board?R.board.map(col=>col.map(v=>v==null?null:typeof v=='object'?{u:-(R.uid++),k:v.t,g:0,cnt:0,e:null,temp:1}:(map.get(v)||null))):null;
  R.rest=(R.rest||[]).map(u=>map.get(u)).filter(Boolean);return HE.fixRun(R)};
})();

/* HOUSE EDGE — expansion content: new symbols, relics, actives, fortunes,
   and three new categories: Pacts (devil deals), Chips (wagers), Machine Events. */
(function(){
const HE = globalThis.HE;
function S(k,n,e,tags,v,r,d,fx,o){HE.SYM[k]=Object.assign({k,n,e,tags,v,r,d,fx},o||{})}
function Rl(k,n,e,r,d,o){HE.REL[k]=Object.assign({k,n,e,r,d},o||{})}
const pickOf=(x,list)=>list.length?list[Math.floor(x.rand()*list.length)]:null;

/* ---------------- new enhancements ---------------- */
Object.assign(HE.ENH,{
  volatile:{n:'Volatile', c:'#ff8a2a', d:'×2 Mult when it scores. 15% chance it then explodes: it\'s gone for good, and its neighbours are blasted off the board for this spin.'},
  starred: {n:'Starred',  c:'#fff27a', d:'Patterns that include it give double Mult.'}});

/* ---------------- new symbols ---------------- */
// Food
S('pepper','Hot Pepper','🌶️',['Food','Chaos'],3,1,'Hot! After scoring, 25% chance it burns up and pays 5× its value.',
  x=>{if(x.chance(.25)){const v=Math.max(0,x.val(x.sym));x.addC(4*v);x.destroy(x.c,x.r)}});
S('honey','Honey','🍯',['Food'],1,1,'+2 coins for each adjacent <b>Food</b>, +3 for each adjacent <b>Beast</b>.',x=>x.addC(2*x.adjT('Food').length+3*x.adjT('Beast').length));
S('apple','Apple','🍎',['Food'],2,0,'+3 coins if no other <b>Food</b> is adjacent.',x=>{if(!x.adjT('Food').length)x.addC(3)});
S('mushroom','Mushroom','🍄',['Food','Cursed'],1,1,'Spreads: 25% chance to turn an adjacent Common into a Mushroom.',
  x=>{if(x.chance(.25)){const t=pickOf(x,x.adj().filter(a=>HE.SYM[a.s.k].r==0&&a.s.k!='mushroom'&&!HE.SYM[a.s.k].noRemove&&a.s.e!='steel'));if(t)x.transform(t.c,t.r,'mushroom')}});
// Beast
S('fox','Fox','🦊',['Beast','Lucky'],2,1,'Steals: gains coins equal to the most valuable adjacent symbol\'s value.',x=>{const L=x.adj().map(a=>x.val(a.s));if(L.length)x.addC(Math.max(0,...L))});
S('owl','Owl','🦉',['Beast','Cosmic'],1,1,'<b>Retriggers</b> adjacent <b>Beasts</b>.',x=>x.adjT('Beast').forEach(a=>{if(a.s.k!='owl')x.retrig(a.c,a.r)}));
S('wolf','Wolf','🐺',['Beast'],3,2,'Pack hunter: +1 Mult for each <b>Beast</b> on the board.',x=>x.mult(x.count('Beast')));
S('unicorn','Unicorn','🦄',['Beast','Lucky'],4,3,'<b>Wild</b>: counts as every tag. ×1.5 Mult.',x=>x.xmult(1.5),{wild:1});
S('rat','Rat','🐀',['Beast','Junk'],-1,0,'Vermin. <b>Eats</b> an adjacent <b>Food</b>.',x=>{const t=pickOf(x,x.adjT('Food'));if(t)x.consume(t.c,t.r)},{noPool:1});
// Gem
S('cluster','Gem Cluster','💠',['Gem'],3,0,'+1 Mult if next to another <b>Gem</b>.',x=>{if(x.adjT('Gem').length)x.mult(1)});
S('pearl','Pearl','🦪',['Gem','Beast'],1,1,'<b>Grows</b> +2 every time it scores.',x=>x.grow(x.sym,2));
// Tool
S('saw','Saw','🪚',['Tool'],1,1,'<b>Destroys</b> an adjacent <b>Junk</b> or <b>Cursed</b> symbol (not Debt) and <b>grows</b> +4.',
  x=>{const t=pickOf(x,x.adj().filter(a=>(x.has(a.s,'Junk')||x.has(a.s,'Cursed'))&&a.s.k!='debt'&&!x.isWild(a.s)));if(t&&x.destroy(t.c,t.r))x.grow(x.sym,4)});
S('gear','Gear','⚙️',['Tool'],1,0,'+2 coins for each adjacent <b>Tool</b>.',x=>x.addC(2*x.adjT('Tool').length));
// Lucky
S('bullseye','Bullseye','🎯',['Lucky'],0,1,'25% chance: scores 10× the total value of its neighbours.',
  x=>{if(x.chance(.25))x.addC(10*x.adj().reduce((a,b)=>a+Math.max(0,x.val(b.s)),0))});
S('eightball','Magic 8-Ball','🎱',['Lucky','Chaos'],0,2,'1 in 15 chance: ×15 Mult. Otherwise nothing.',x=>{if(x.chance(1/15))x.xmult(15,'8-BALL')});
// Chaos
S('wheel','Prize Wheel','🎡',['Chaos'],0,2,'Spins for one of: ×3 Mult, +5 Mult, +20 coins, or −15 coins.',
  x=>{const r=Math.floor(x.rand()*4);if(r==0)x.xmult(3,'WHEEL');else if(r==1)x.mult(5,'WHEEL');else x.addC(r==2?20:-15)});
S('gift','Gift Box','🎁',['Chaos'],0,1,'Opens when it scores: becomes a random Uncommon or Rare symbol for good.',
  x=>{const L=x.R.unl.sym.filter(k=>HE.SYM[k].r>=1&&HE.SYM[k].r<=2&&k!='gift');const k=pickOf(x,L);if(k)x.transform(x.c,x.r,k)});
S('volcano','Volcano','🌋',['Chaos'],0,3,'Erupts: <b>blasts</b> every adjacent symbol off the board for this spin, gains 4× their value and +1 Mult for each. Junk and Cursed except Debt are blown away for good.',
  x=>{let n=0;for(const a of x.adj()){const v=Math.max(0,x.val(a.s));if(x.destroy(a.c,a.r,'blast')){x.addC(4*v);n++}}if(n)x.mult(n,'ERUPTION')},{boom:1});
S('lightning','Lightning','⚡',['Chaos','Cosmic'],2,2,'<b>Retriggers</b> 3 random symbols. 20% chance it then <b>destroys</b> itself.',
  x=>{for(let i=0;i<3;i++){const t=pickOf(x,x.all().filter(a=>a.s!==x.sym&&a.s.k!='lightning'));if(t)x.retrig(t.c,t.r)}if(x.rand()<.2)x.destroy(x.c,x.r)});
// Cosmic
S('rocket','Rocket','🚀',['Cosmic'],1,1,'<b>Grows</b> +1 each time it scores. <b>Countdown</b> 5: launches, <b>destroying</b> itself for +Mult equal to its value.',
  x=>x.grow(x.sym,1),{cd:5,cdFx:(x,c,r)=>{const s=x.at(c,r);if(!s)return;const v=Math.max(1,x.val(s));if(x.destroy(c,r))x.mult(v,'LIFTOFF')}});
S('ufo','UFO','🛸',['Cosmic','Chaos'],2,2,'Abducts the lowest-value other symbol on the board (gone from your Bag for good). +2 Mult.',
  x=>{const L=x.all().filter(a=>a.s!==x.sym&&a.s.e!='steel'&&!HE.SYM[a.s.k].noRemove).sort((a,b)=>x.val(a.s)-x.val(b.s));if(L[0])x.destroy(L[0].c,L[0].r);x.mult(2)});
// Coin
S('stock','Stock','💹',['Coin','Chaos'],2,1,'Every time it scores: 60% chance +3 value, 40% chance −3. Can go negative.',
  x=>x.grow(x.sym,x.rand()<.6?3:-3));
S('atm','ATM','🏧',['Coin'],0,2,'Pays 2% of your savings (up to a seventh of the rent).',x=>x.addC(Math.floor(Math.min(x.R.money*.02,HE.rent(x.R)/7))));
// Cursed
S('voodoo','Voodoo Doll','🪆',['Cursed'],-2,1,'Curses an adjacent symbol (Cursed: −3 coins, counts as Cursed). With Bad Omen, that\'s a gift.',
  x=>{const t=pickOf(x,x.adj().filter(a=>!a.s.e&&!a.s.temp));if(t)x.enhance(t.c,t.r,'cursed')});
S('coffin','Coffin','⚰️',['Cursed'],0,2,'+3 coins for each symbol removed from the board by a scoring effect this spin. +1 Mult for every 10 permanently destroyed this run.',
  x=>{x.addC(3*x.spinDestroyed());x.mult(Math.floor(x.R.stats.destroyed/10))});

/* ---------------- new relics ---------------- */
// Common
Rl('weathervane','Weather Vane','🌬️',0,'Machine Events happen twice as often.',{evRate:2});
Rl('umbrella','Umbrella','☂️',0,'Bad Machine Events can\'t happen to you.',{noBadEv:1});
Rl('compass','Compass','🧭',0,'Columns give +3 extra Mult.',{patBonus:{col:3}});
Rl('ruler','Straight Edge','📏',0,'Lines of 3 and Lines of 4 give +2 extra Mult.',{patBonus:{line3:2,line4:2}});
Rl('broom','Broom','🧹',0,'<b>Junk</b> and <b>Cursed</b> symbols on the board give +1 Mult each.',{score:x=>x.mult(x.all().filter(a=>x.has(a.s,'Junk')||x.has(a.s,'Cursed')).length)});
Rl('tipjar','Tip Jar','🫙',0,'Skipping a symbol pick also pays you 5% of the rent.',{tipjar:.05});
// Uncommon
Rl('stormfront','Storm Front','⛈️',1,'Any spin with a Machine Event (good or bad) also gets ×1.5 Mult.',{stormfront:1});
Rl('highroller','High Roller','🤠',1,'Winning Chips pay 50% more.',{chipBoost:1.5});
Rl('magpie','Magpie','🐦‍⬛',1,'+1 Mult for each enhanced symbol on the board.',{score:x=>x.mult(x.all().filter(a=>a.s.e).length)});
Rl('metronome','Metronome','🎵',1,'Odd spins get ×1.6 Mult. Even spins get ×0.8.',{score:x=>x.xmult((x.R.spin%2==0)?1.6:.8)},);
Rl('dicecup','Dice Cup','🥤',1,'Dice roll 1 to 20 instead of 1 to 6.',{dicecup:1});
Rl('cookiejar','Cookie Jar','🥠',1,'+1 Fortune slot. Start every Shift with a free Fortune if you have room.',{fslots:1,freeFort:1});
Rl('chipstack','Chip Stack','🥞',1,'+1 Chip slot. Start every Shift with a free Chip if you have room.',{cslots:1,freeChip:1});
// Rare
Rl('safetynet','Safety Net','🥅',2,'The first time you\'d bust, the Net catches you and the rent is waived. Then it breaks.',{safetynet:1});
Rl('doubledown','Double Down','✌️',2,'Every payout: 50% chance ×3, 50% chance ×0.4.',{doubledown:1});
Rl('lightningrod','Lightning Rod','🌩️',2,'Machine Events happen 3× as often, and good ones hit twice as hard.',{evRate:3,evPower:2});
Rl('chaostheory','Chaos Theory','🦋',2,'Every chance-based effect is twice as likely to happen.',{chaos:1});
Rl('phoenix','Phoenix Feather','🪶',2,'When a symbol is <b>destroyed</b> for good, 20% chance a random Rare symbol is added to your Bag.',{die:(x,s,c,r,perm)=>{if(perm&&x.chance(.2))x.spawn(x.randSym(2))}});
Rl('goldencalf','Golden Calf','🐂',2,'×1.3 Mult for each Gilded symbol on the board.',{score:x=>{const n=x.all().filter(a=>a.s.e=='gild').length;if(n)x.xmult(Math.pow(1.3,n))}});
// Legendary
Rl('infinity','Infinity Mirror','♾️',3,'Every Pattern scores twice.',{patTwice:1});
Rl('bigbang','Big Bang','🎇',3,'The first spin of every Shift gets ×10 Mult.',{score:x=>{if(x.R.firstSpin)x.xmult(10,'BIG BANG')}});
Rl('heist','The Heist','🦹',3,'×4 Mult. You lose 25% of your savings at the end of every Shift.',{score:x=>x.xmult(4),heist:.25});

/* ---------------- new active items ---------------- */
Object.assign(HE.ACT,{
  lasso:    {n:'Lasso',       e:'🪢', ch:4, when:'decide', tgt:'cell', d:'Swap a symbol on the board for the most valuable symbol in your Bag that isn\'t showing.'},
  coinflip: {n:'Coin Flip',   e:'🪙', ch:3, when:'decide', tgt:null,   d:'Flip for this spin: ×3 payout, or ×0.5.'},
  overclock:{n:'Overclock',   e:'🏎️', ch:5, when:'decide', tgt:null,   d:'Every symbol retriggers once this spin. Then 2 random symbols on the board are destroyed.'},
  megaphone:{n:'Megaphone',   e:'📣', ch:3, when:'idle',   tgt:null,   d:'Your next spin is guaranteed a Machine Event. Good or bad.'},
  tornado:  {n:'Tornado',     e:'🌪️', ch:4, when:'decide', tgt:null,   d:'Destroys every Junk and Cursed symbol on the board (not Debt). +1 Mult for each this spin.'}});

/* ---------------- new fortunes ---------------- */
Object.assign(HE.FORT,{
  nitro:     {n:'Nitro',        e:'🛢️', d:'Make a symbol Volatile: ×2 Mult, but 15% chance it explodes.', pick:'bag', enh:'volatile'},
  spotlight: {n:'Spotlight',    e:'🔦', d:'Make a symbol Starred: Patterns that include it give double Mult.', pick:'bag', enh:'starred', r:1},
  exorcism:  {n:'Exorcism',     e:'🕊️', d:'Remove every Skull, Spider, Web and Rat from your Bag, and the Cursed enhancement from everything.'},
  mystery:   {n:'Mystery Cookie',e:'🥡', d:'Something happens. Could be wonderful. Could be awful.'},
  blankcheck:{n:'Blank Check',  e:'🏷️', d:'+1 relic slot for the rest of the run.', r:1},
  hex:       {n:'Hex',          e:'🪬', d:'VERSUS: the leader\'s next spin gets a bad Machine Event.', vs:1}});

/* ---------------- PACTS: devil deals, 2 slots, can't be sold ---------------- */
HE.PACT = {
  greed:   {n:'Pact of Greed',  e:'🤑', d:'Every payout ×2.', cost:'Each spin, 25% chance the Devil takes the whole payout.'},
  wrath:   {n:'Pact of Wrath',  e:'😡', d:'+1 Mult for every 2 symbols destroyed this run.', cost:'Destroys a random symbol on the board every spin.'},
  gluttony:{n:'Pact of Gluttony',e:'🍖', d:'<b>Food</b> scores ×3 coins.', cost:'At the end of every Shift, 2 random Food in your Bag rot away.'},
  pride:   {n:'Pact of Pride',  e:'🦚', d:'×2 Mult on every spin.', cost:'A spin that hits no Pattern costs you 25% of your savings.'},
  sloth:   {n:'Pact of Sloth',  e:'🦥', d:'+3 Nudges and +2 Holds every Shift.', cost:'One fewer spin every Shift.'},
  serpent: {n:'Serpent\'s Bargain',e:'🐍', d:'Symbol picks are two rarities better far more often.', cost:'Every Shift, a random symbol in your Bag becomes Cursed.'},
  blood:   {n:'Blood Money',    e:'🩸', d:'Every symbol scores +2 coins.', cost:'Rent is 50% higher.'},
  borrowed:{n:'Borrowed Time',  e:'⌛', d:'+2 spins every Shift.', cost:'Rent is 50% higher.'},
  midnight:{n:'Midnight Deal',  e:'🕛', d:'Every retrigger also gives ×1.1 Mult.', cost:'A Skull joins your Bag at the start of every Shift.'},
  devil:   {n:'Devil\'s Luck',  e:'😈', d:'Every chance-based effect always succeeds.', cost:'Every payout is a coin toss: ×2 or ×0.5.'}};

/* ---------------- CHIPS: wagers placed before a payout ---------------- */
HE.CHIP = {
  dbl:      {n:'Double or Nothing',e:'🔴', d:'This payout ×2, or ×0. Fifty-fifty.'},
  allin:    {n:'All In',          e:'⚫', d:'Bet 25% of your savings: hit a Jackpot Line or Full House this spin and win 5× the bet. Miss and lose it.'},
  longshot: {n:'Long Shot',       e:'🟣', d:'Full House this spin: payout ×20. Anything else: ×0.5.'},
  parlay:   {n:'Parlay',          e:'🟢', d:'×1.4 payout for every Pattern this spin. No Patterns: ×0.'},
  snake:    {n:'Snake Eyes',      e:'🎲', d:'Roll two dice. Double ones: ×36 Mult. A seven: ×0. Anything else: ×(total ÷ 7).'},
  insurance:{n:'Insurance',       e:'🔵', d:'If this spin pays under 10% of the rent, it pays 10% of the rent instead.'},
  hottag:   {n:'Hot Tag',         e:'🟠', d:'Calls a random tag: +2 Mult for each symbol with it on the board. None showing: ×0.5.'},
  overdrive:{n:'Overdrive',       e:'⚪', d:'Every symbol retriggers once this spin. Then 3 random symbols on the board are destroyed.'},
  roulette: {n:'Russian Roulette',e:'🟡', d:'5 in 6: payout ×3. 1 in 6: payout ×0 and you lose a random relic.'},
  lottery:  {n:'Lottery Chip',    e:'🌟', d:'1 in 12: payout ×50. Otherwise ×0.7.'}};

/* ---------------- MACHINE EVENTS: the machine has a mind of its own ---------------- */
HE.MEV = {
  hot:     {n:'Hot Machine',  e:'🔥', good:1, d:'×2 Mult this spin.'},
  coinrain:{n:'Coin Rain',    e:'🌧️', good:1, d:'Bonus coins worth a third of a spin\'s share of rent.'},
  wild:    {n:'Wild Surge',   e:'🌈', good:1, d:'2 random symbols on the board turn Wild this spin.'},
  power:   {n:'Power Surge',  e:'⚡', good:1, d:'Every symbol retriggers once.'},
  fever:   {n:'Jackpot Fever',e:'🎰', good:1, d:'Every Pattern gives +3 extra Mult this spin.'},
  golden:  {n:'Golden Hour',  e:'✨', good:1, d:'A random symbol on the board gets Gilded for good.'},
  tilt:    {n:'Tilt',         e:'🥫', d:'One reel jams with Tin Cans.'},
  short:   {n:'Short Circuit',e:'🔌', d:'One random relic is switched off this spin.'},
  termites:{n:'Termites',     e:'🐜', d:'2 random symbols on the board are eaten before they score.'},
  rats:    {n:'Infestation',  e:'🐀', d:'2 Rats sneak into your Bag.'},
  cold:    {n:'Cold Machine', e:'🧊', d:'×0.5 Mult this spin.'},
  audit:   {n:'Surprise Audit',e:'🧾', d:'The House takes 5% of your savings.'}};

/* ---------------- new back-alley events ---------------- */
Object.assign(HE.EVENTS,{
  dealer:{n:'The Dealer',e:'🃏',d:'A card dealer with no table and no customers. "Chip\'s on the house. Pick your poison."',cond:R=>R.chips.length<HE.cslots(R),
    opts:R=>{const L=HE.stream(R,'dl'+R.shift,()=>{const k=Object.keys(HE.CHIP);for(let i=k.length-1;i>0;i--){const j=Math.floor(HE.rand(R)*(i+1));[k[i],k[j]]=[k[j],k[i]]}return k.slice(0,3)});
      return L.map(k=>({t:`${HE.CHIP[k].e} ${HE.CHIP[k].n}: ${HE.CHIP[k].d}`,run:()=>{R.chips.push(k);return 'He slides it across with one finger.'}}))}},
  arcade:{n:'Cursed Arcade',e:'👾',d:'A flickering cabinet labelled DOUBLE OR DAMNED. It only takes cash.',cond:R=>R.pacts.length<HE.pslots(R),
    opts:R=>{const p=HE.nice(HE.unit(R)*.4);return[{t:`Play (${'$'+HE.fmt(p)}): 50% a Legendary relic, 50% a random Pact is forced on you`,ok:R.money>=p,run:()=>{R.money-=p;
      if(HE.rand(R)<.5){const k=HE.randRelic(R,3)||HE.randRelic(R,2);if(k&&R.relics.length<HE.slots(R)){R.relics.push({k});return `JACKPOT! ${HE.REL[k].e} ${HE.REL[k].n} drops into the tray!`}R.money+=p*3;return 'The screen flashes WINNER. Coins pour out.'}
      const L=Object.keys(HE.PACT).filter(k=>!R.pacts.includes(k));const k=L[Math.floor(HE.rand(R)*L.length)];R.pacts.push(k);R.stats.pacts=(R.stats.pacts||0)+1;return `DAMNED. The screen burns a contract into your hand: ${HE.PACT[k].e} ${HE.PACT[k].n}.`}},
      {t:'Walk away',run:()=>'The cabinet laughs at you. Cabinets shouldn\'t laugh.'}]}}});

/* ---------------- unlocks + achievements ---------------- */
Object.assign(HE.LOCKED_SYM,{volcano:18,unicorn:16,eightball:12,atm:10});
Object.assign(HE.LOCKED_REL,{infinity:25,bigbang:20,lightningrod:0,doubledown:12,phoenix:10,heist:0});
HE.ACH.push(
  {k:'devil',  n:'Deal with the Devil', d:'Hold 2 Pacts at once.',                   un:['rel','heist']},
  {k:'storm',  n:'Storm Chaser',        d:'Get 8 Machine Events in one run.',        un:['rel','lightningrod']},
  {k:'allin',  n:'All In',              d:'Win an All In or Long Shot chip.',        un:['sym','eightball']});
})();
// Dice Cup: dice roll 1-20
(function(){const HE=globalThis.HE;HE.SYM.die.fx=x=>x.addC(x.roll(x.relicOn('dicecup')?20:6));HE.SYM.die.d='Scores 1 to 6 coins (1 to 20 with a Dice Cup).'})();
