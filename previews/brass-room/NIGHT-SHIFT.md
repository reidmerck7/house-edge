# House Edge: Night Shift

Standalone graphics scene player. Main, the approved 0.4.2 Balanced Preview, and the pinned Encore art preview remain unchanged. Night Shift keeps the Encore reels' size and perspective, and keeps the exact strike choreography, celebration code, fixture boards, and scoring engine.

## What 0.3.0 gets right

Reviewed Reid’s attached `HE bomb patch(2).html` first-party reference and cross-checked the live 0.3.0 commit `804f4a3ce2595c6e103b1957d203676714ba66b4`. The strike renderer, reel timing, particle renderer, score events and payout choreography match exactly. The live mobile edition adjusts marquee size and labeling.

| Mechanism | What 0.3.0 actually does | Design takeaway |
|---|---|---|
| Strikes | `play(e)` passes actual match cells and the tag's color into `G.beam`. `drawLines` reveals a path in 280 ms, layering soft strokes, a thick saturated body, and a white core when the board isn't crowded. More than six cells get individual frames instead of one continuous line. Beams can overlap but are dimmed together; the nominal life is 1.6 seconds, with a half-second fade. | The apparent brightness comes from putting a hot core against a dark board, not from making the whole board luminous. Keep Encore's longer, braided traces and node timing that Reid liked. |
| Reel stops | `G.startReels` stages the stops 170 ms apart at 1× speed. `G.update` lands each reel over 260 ms; the tile draw applies an overshoot. Audio and a small burst help sell contact. The original also has a delayed-reel suspense treatment. | Keep the strong brake/settle rhythm. No new near-miss or anticipation behavior in this art pass. |
| Score events | Each scoring event can trigger a sound, local pulse, rim light or text; multipliers, real jackpots and explosions get separate stronger beats. Playback speeds up over an event sequence so small events don't bury the payoff. | Use stronger lighting only when the action earns it. Save any new pacing work for a production integration pass. |
| Payout and heat | Big wins are rated relative to rent-per-spin, not just their dollar amounts. The roll-up, coins, fanfare, and confetti scale with that tier. Multiplier heat ramps up faster than it decays, moving the environment from warm gold toward pink and, only at the extreme, cycling colors. | Bring back a small version of the warm-to-rose cabinet response, tied to actual scoring events. Leave the Encore finale intact and don't borrow 0.3.0's full-screen flashes. |

Source entry points: `G.startReels` (1423), `drawCabinet` (1547), `drawLines` (1632), `play(e)` (1940), and `payoutFx` (1984). These line numbers are from the attachment.

## Art

Obsidian and deep plum lacquer, machined bluish chrome, and a narrow warm metal lip preserve the Deco silhouette. Small rose light channels and ice-blue pips are modeled in the cabinet and aligned to a colored practical pass. The reels stay dark between wins. The hand-built digital marquee uses a high-contrast Deco wordmark that echoes the original title without loading a font.

The 12 symbols have new high-contrast vector treatments built from the original silhouettes. Coin and Star stay gold; fruit has saturated coral/green; mechanical symbols move toward cyan and steel. Strong ink edges, brighter highlights, and controlled shading read clearly without the old tile backplates. Reduced motion keeps the cabinet's static lighting and disables the multiplier-driven color movement.

Payouts have a small numeric readout under the reels instead of a resting coin pile. Encore’s airborne finale is unchanged; the amount stays available after that animation clears.

## Build

```sh
cd previews/brass-room/assets
blender -b -t 7 -P author_night.py -- --blend
python export_plates.py
python build-night-icons.py
cd ..
HE_PREVIEW_OUTPUT=../../graphics.html node build.mjs ../.. assets assets
node --test *.test.cjs
```
