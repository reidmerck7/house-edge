# The Brass Room · graphics and sound pilot

Separate, playable House Edge review stage. It shares the rules and musical scoring from the finalized 0.4.2 branch but has no campaign/save state, wagers, metaprogression, or checkout. Four repeatable Classic 5 × 3 scenes:

- **The Reel Stop:** seeded regular payout. A short mechanical pull, staggered brake, and restrained finish.
- **A Line by One:** the prepared reserve contains a Coin. Use the real nudge on reel five to earn the line, or pay the current board for comparison.
- **Powder Chain:** two adjacent Bombs drive the real score event stream. Light travels across the inner brass and neighboring enamel; the receipt separates permanent breaks from tiles returned to the bag.
- **Jackpot Line:** real five-tile tag match. Lamp chase and the longer roll-up will not play for an ordinary payout.

Sound starts muted until activated. Compare the same scene with Mechanical layer on and Classic audio only (same tune and mix gain). Reduced motion removes most animation and camera-like hit effects; muting light passes leaves the same payout. There is a 2D compositing fallback if WebGL is not available.

## Asset and timing decisions

The original fixed camera, lacquer/brass cabinet, plates and reusable geometry are authored in Blender 4.3. The full 1400 × 900 base, practical, and bounce plates align exactly. The WebGL shader uses independently controlled strengths and a moving reflection, not prebuilt winner frames. The tile plane is a separately clipped, DPR-capped Canvas 2D layer so text and silhouettes remain clean. All 12 illustrated symbols are original vectors. Original procedural lounge music and scoring melody are unmodified; five short original AAC foley cues supplement individual effects. Download budget for this self-contained preview is 512 KiB, desktop plate resolution 1400 × 900, frame buffer capped at 1920 × 1200, approximately 15 MiB decoded texture storage for the three cabinet plates, excluding buffers.

The timing data lives in the FX table in player.js. Reel one brakes at about 0.76 s, reels stagger by 106 ms, and each settles over about 140 ms. Ordinary, bomb, and jackpot roll-up targets are 360/480/710 ms before sound or device jitter. The tuning is authored for the pilot, not a measurement of real casino hardware. No physical phone frame-rate claim is made. Artwork is not yet integrated across the campaign, shops, or alternate cabinets.

## Rebuild

Run from this directory in the preview branch:

```sh
HE_PREVIEW_OUTPUT=../../graphics.html node build.mjs ../.. assets assets
node --test fixture.test.cjs
```

The tests replay all four boards against the original score and check that a real nudge earns five matching tiles. Expected payouts: ordinary $33; nudge after moving $385; Bomb chain $64; Jackpot Line $319. The figure can be reviewed without changing balance. Cabinet source: assets/author_cabinet.py and assets/export_plates.py. Mechanical source: assets/build-audio.py. Tile masters: assets/icons.json.
