# House Edge — Art Deco cabinet plates

An original fixed-camera cabinet authored in Blender 4.3.2. No external
textures, typefaces, imagery or meshes. Materials use process noise and
anisotropic bump; artwork intentionally omits labels, symbols, scores and
controls. The title space is blank for accessible responsive type.

## Runtime contract

All files use the same exact 1400 × 900 frame and straight alpha.
Composite base, warm practicals, then bounce (as needed); then draw the
interactive reels and title as separate layers. Practical faces are visible
in the base so the cabinet still looks complete without effects.

- `cabinet-base.webp`: shaded cabinet, default dressing.
- `cabinet-practicals.webp`: bulb cores and gold-panel warm wash, animated
  via opacity. Try opacity 0.45–0.8 for idle, briefly 1.0 for events.
- `cabinet-bounce.webp`: inner-edge and kick-plate amber spill. Leave at
  zero until a blast. The opening is unpainted by this pass.
- `cabinet.json`: dimensions, opening, title area, bulb positions.

The opening is 5:3 and bounds use a normalized top-left origin:
x = .1590909091, y = .2525252525, w = .6818181818, h = .6363636364.
Inner corners are 0.037 Blender units, about 3 px at full resolution.
Safe title x = .2337662338, y = .0959595960, w = .5324675325,
h = .0858585859. Each plate shares the same transform.

## Reproduce

```bash
blender -b -t 7 -P author_cabinet.py -- --blend
python export_plates.py
```

The second command requires Pillow with WebP support and NumPy.
Add `--preview` after Blender’s `--` to render a faster smaller draft.
The .blend and Python source are authoring assets; the runtime needs only
the three WebPs and optionally the JSON.
