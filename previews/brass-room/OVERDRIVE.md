# Night Shift: Overdrive

Separate motion-only preview built on Night Shift. Same cabinet plates, 12 symbol vectors, background, sound assets and 0.4.2 scoring engine. The test suite checks that the embedded art and engine are byte-identical to Night Shift. Each scene runs the actual rules; effects consume scoring events and use their own visual-only random stream. No fake near-miss, payout exaggeration, or post-win coin pile.

| Beat | Adapted from 0.3.0 | Implementation in Overdrive |
|---|---|---|
| Launch, coast, brake, land | Staggered reel stops, separate landing ease and local sparks. | Continuous keyed strips with a short wind-up, brake blur, 141 ms stop spacing, 154 ms damped settle and a local rim tick. Symbols already on a settled reel remain on that strip as it starts to move. |
| Nudge | Cyan player-action language and a deliberate mechanical beat. | One-symbol move with a slight overshoot and a brief cyan sweep on reel five only. There is no celebratory effect just for nudging. |
| Lines | Saturated additive body, white-hot center, tag-color signal and fewer overlapping glows. | Quick regular hits, richer gold/pink jackpot and teal/lilac V. The hero trace retains the braid and sends a single answer pulse down the same scored path. Check/full matches light scored cells separately. |
| Bomb, return, destruction | Local ring, brief spark burst, separate bag-return and permanent destruction cues. | Angular shockwaves, warm shards for broken pieces, cool rising chevrons when they return. No new claims about what broke; the existing receipt is authoritative. |
| Payout | Stronger beats and longer count-up for bigger moments; effects dump out when finished. | Quiet ordinary readout, distinct powder/cascade dressings, two-part jackpot release and a stepped Deco crown. The meter preserves the final score after airborne effects disappear. |
| Reduced motion | Preserve what earned the score, not the screen movement. | No traveling marks, showers, braking bounce, impact particles, or animated amount. Holds the static score underlines and receipt. |

## Reproduce
```sh
cd previews/brass-room
HE_PREVIEW_OUTPUT=../../graphics.html node build.mjs ../.. assets assets
node --test *.test.cjs
```
