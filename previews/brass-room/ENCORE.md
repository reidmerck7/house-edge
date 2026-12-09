# The Brass Room: Encore

Encore is a standalone presentation study layered over the pinned 0.4.2 Balanced Preview rules. It does not replace the live game, the approved balance preview, or Strike Pass. No score, random draw, content pool, or campaign progression changes.

## Direction
- The reel aperture occupies 72% of the image width (was 59%). The physical cabinet is photographed closer, at a slightly more frontal angle. The marquee and dimensional sidewall are still visible, but they frame the reels rather than competing with them.
- Edge-to-edge continuous smoked reels replace the separate rectangles behind each piece. The embossed icons, their silhouettes, and material treatment remain. Subtle column shaping, reflections, and stronger contours provide separation.
- Scored cells drive the show. A V uses a turquoise-and-lilac braid with timed flashes at the bends and a teal finale. The Jackpot Line gets a hot gold trace, apron follow spots, an embossed payout title, and a paired launch of tumbling foil and brass coins. Bombs retain a separate copper look. An ordinary spin ends quietly.
- The celebration uses its own deterministic presentation seed. It cannot change the engine's outcome. Reduced motion shows the result without the moving spots, shower, or camera-style title movement. Skip restores the final board and exact receipt immediately.

## Rebuild and check
From this directory, with the pinned 0.4.2 `index.html` at the repository root:
```sh
HE_PREVIEW_OUTPUT=../../graphics.html node build.mjs ../.. assets assets
node --test *.test.cjs
```
`assets/author_depth.py` and `assets/export_plates.py` recreate the camera, straight-alpha WebP layers, and the calibrated aperture. The script-only runtime tests drive the supplied buttons through all five fixtures plus skip and reduced motion. They verify the actual scoring results and distinguish the rendering tiers.
