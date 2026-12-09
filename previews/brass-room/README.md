# The Brass Room · graphics and sound pilot

Separate, playable House Edge review stage. It shares the rules and musical scoring from the finalized 0.4.2 branch but has no campaign/save state, wagers, metaprogression, or checkout. Five repeatable Classic 5 × 3 scenes:

- **The Reel Stop:** seeded regular payout. A short mechanical pull, staggered brake, and restrained finish.
- **A Line by One:** the prepared reserve contains a Coin. Use the real nudge on reel five to earn the line, or pay the current board for comparison.
- **Powder Chain:** two adjacent Bombs drive the real score event stream. Light travels across the inner brass and neighboring enamel; the receipt separates permanent breaks from tiles returned to the bag.
- **Jackpot Line:** real five-tile tag match. Lamp chase and the longer roll-up will not play for an ordinary payout.

Sound starts muted until activated. Compare the same scene with Mechanical layer on and Classic audio only (same tune and mix gain). Reduced motion removes most animation and camera-like hit effects; muting light passes leaves the same payout. There is a 2D compositing fallback if WebGL is not available.

## Asset and timing decisions

The original fixed camera, lacquer/brass cabinet, plates and reusable geometry are authored in Blender 4.3. The full 1400 × 900 base, practical, and bounce plates align exactly. The WebGL shader uses independently controlled strengths and a moving reflection, not prebuilt winner frames. The tile plane is a separately clipped, DPR-capped Canvas 2D layer so text and silhouettes remain clean. All 12 illustrated symbols are original vectors. Original procedural lounge music and scoring melody are unmodified; five short original AAC foley cues supplement individual effects. Download budget for this self-contained preview is 768 KiB, desktop plate resolution 1400 × 900, frame buffer capped at 1920 × 1200, approximately 15 MiB decoded texture storage for the three cabinet plates, excluding buffers.

The timing data lives in the FX table in player.js. Reel one brakes at about 0.76 s, reels stagger by 106 ms, and each settles over about 140 ms. Ordinary, bomb, and jackpot roll-up targets are 360/480/710 ms before sound or device jitter. The tuning is authored for the pilot, not a measurement of real casino hardware. No physical phone frame-rate claim is made. Artwork is not yet integrated across the campaign, shops, or alternate cabinets.

## Rebuild

Run from this directory in the preview branch:

```sh
HE_PREVIEW_OUTPUT=../../graphics.html node build.mjs ../.. assets assets
node --test fixture.test.cjs
```

The tests replay all five boards against the original score and check that a real nudge earns five matching tiles. Expected payouts: ordinary $33; nudge after moving $385; Bomb chain $64; Jackpot Line $319. The figure can be reviewed without changing balance. Cabinet source: assets/author_cabinet.py and assets/export_plates.py. Mechanical source: assets/build-audio.py. Tile masters: assets/icons.json.

## Strike Pass

This revision keeps the approval-pinned 0.4.2 scoring code and the original preview link unchanged. The revised cabinet has a real case, side panel, foot blocks, and recessed reel pocket authored in Blender. A tilted product camera shows the turning planes. The five-by-three reel canvas is projected onto the exact four inside corners of that render; the cabinet lighting receives the same projected hit location. This is a fixed-camera 2.5D pilot, not a runtime orbitable model.

The tile overlay replaces glossy enamel illustrations with 12 original burnished relief sprites. Brushed reel plates and warmer glass keep depth cues visible without drowning low-value symbols in color. The repo retains both sprite and cabinet generation scripts. Assets are original and need no Rodin models.

Five scenes now include **The V Strike** (a true five-Tool V), plus the original regular spin, nudge, Bomb, and Jackpot boards. The strike charges the first scored socket, moves along the scored path, heats and lights individual tiles on contact, then drops to a warm afterimage. Normal patterns and Jackpot have separate timings and light intensity. Reduced Motion uses a steady path instead of a moving head. Lights muted preserves score and timing; it suppresses much of the reactive spill. Browser effects only consume events emitted by the game engine.

Run `node --test fixture.test.cjs strikes.test.cjs` here to verify scorer-backed examples, different strike tiers, visible-corner mapping, and no animations for unscored cells. Cabinet, art, and payout choreography are isolated from campaign changes. Plain checkout can regenerate `graphics.html` with the same command above.
