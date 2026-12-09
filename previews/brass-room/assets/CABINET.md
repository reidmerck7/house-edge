# House Edge — dimensional Art Deco cabinet

A fixed-camera, low-yaw product render authored in Blender 4.3.2 from
original procedural meshes and materials. No external asset, model,
font or texture is used. The scene replaces the flat frontal plate
with an Encore close-up of the real beveled reel throat, deep black-cherry casing, carved side
panel with joinery, separate feet and a transparent contact shadow.

## Runtime contract

All plates use the same 1680 × 1120 camera pixels, top-left origin,
and straight-alpha compositing. Apply normal alpha and change layer
opacity per effect; do not reframe individual images.

- `cabinet-base.webp`: full 3D cabinet and transparent contact/cast shadow.
- `cabinet-practicals.webp`: physically aligned bulb core and halo pass.
- `cabinet-bounce.webp`: amber response on the side and well trim, zero within the play plane.
- `cabinet.json`: physical camera calibration and exact projected quads.

Use `openingQuad` to project the 5:3 reel rectangle. Points are
clockwise **top-left, top-right, bottom-right, bottom-left** in normalized
top-left image coordinates. No letters or symbols are burned in.
`titleQuad` and `titleCenter` define an independent safe marquee area.

## Build

```bash
blender -b -t 7 -P author_depth.py -- --blend
python export_plates.py
```

The second command needs Python with NumPy and Pillow (WebP).
Use `--preview` instead of `--blend` to create a smaller, quick draft.
The `.blend` is optional and uses Blender's built-in file compression;
the runtime needs only the three WebPs.
