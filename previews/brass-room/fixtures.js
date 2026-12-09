(() => {
  'use strict';
  const H = globalThis.HE;
  const specs = {
    ordinary:{name:'The Reel Stop',eyebrow:'Weight & timing',seed:7919,hint:'A regular seeded deal. Feel the pull, brake, and settle without a victory effect.'},
    nudge:{name:'A Line by One',eyebrow:'Player agency',seed:15838,hint:'The prepared reserve holds a Coin. Nudge reel five down to finish the top row, or pay the board you have.'},
    relay:{name:'The V Strike',eyebrow:'Pattern depth',seed:39595,hint:'A genuine V of five Tool symbols. Watch the charge follow its diagonal bends without triggering a jackpot.'},
    bomb:{name:'Powder Chain',eyebrow:'Reactive light',seed:23757,hint:'Two neighboring Bombs. Watch the fuse, the light spill across the reels, and the difference between pieces blown back into the bag and pieces that break for good.'},
    jackpot:{name:'Jackpot Line',eyebrow:'Earned spectacle',seed:31676,hint:'Five shared-tag tiles really land in a row. The machine earns its full light chase and payout, not just a cosmetic flash.'}
  };
  const rows = {
    nudge:[
      ['coin','coin','coin','coin','lemon'],
      ['gear','moon','geode','lemon','star'],
      ['wrench','cherry','piggy','star','wrench'],
    ],
    relay:[
      ['gear','moon','cherry','star','wrench'],
      ['lemon','wrench','moon','gear','coin'],
      ['star','geode','gear','cherry','moon'],
    ],
    bomb:[
      ['star','coin','gear','coin','wrench'],
      ['geode','bomb','bomb','piggy','coin'],
      ['cherry','lemon','gear','strawberry','moon'],
    ],
    jackpot:[
      ['wrench','star','moon','gear','cherry'],
      ['coin','coin','coin','coin','coin'],
      ['strawberry','geode','lemon','wrench','star'],
    ],
  };
  function prepare(which) {
    if (!Object.hasOwn(specs,which)) throw Error('Unknown reel fixture');
    const R = H.newRun({unl:H.allUnlocked(),kit:'open'},'classic',0,specs[which].seed);
    R.bag=[]; R.boss=null; R.mev=null; R.relics=[]; R.pendEv=[]; R.held=[]; R.nudges=0;
    function piece(k){const p=H.newSym(R,k);R.bag.push(p);return p;}
    if(which==='ordinary'){
      ['coin','coin','cherry','lemon','star','gear','wrench','geode','piggy','lemon','strawberry','moon','cherry','gear','coin','wrench','strawberry'].forEach(piece);
      H.deal(R);R.mev=null;return R;
    }
    const grid=rows[which].map(row=>row.map(piece));
    R.board=Array.from({length:R.cols},(_,c)=>grid.map(row=>row[c]));
    R.rest=which==='nudge'?[piece('coin')]:[];R.nudges=which==='nudge'?1:0;
    R.spin=1; R.phase='decide'; R.disabled=-1;
    if(which==='bomb') R.board[3][1].g=4;
    return R;
  }
  const keys=R=>R.board.map(col=>col.map(s=>s&&!s.dead?s.k:null));
  globalThis.BrassFixtures={specs,prepare,keys};
})();
