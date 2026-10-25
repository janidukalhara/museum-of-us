# Museum of Us — editable architectural source

`museum-of-us-v2.blend` is an original procedural Blender 4.3 scene. The supplied photographs are packed into this editable source. It contains the complete connected architectural layout, render lights, separately pivoted entrance doors, theater curtains, actual framed photographs, and detailed bevel modifiers.

Rebuild from the project root with Blender 4.3 or later:

```sh
blender --background --python scripts/build-museum-v2.py -- --render
blender -b source-assets/museum-of-us-v2.blend --python scripts/render-museum-hd.py
```

The builder exports:
- `public/models/museum-v2.glb`: a Draco-compressed interactive model with 31 mesh draw calls. Photo surfaces and the cinema playback surface are intentionally supplied by the app using `public/gallery-layout.json`.
- `public/panoramas/exterior.jpg`: an architectural exterior view.
- `public/panoramas/{hall,room0,room1,room2,room3,theater,future}.jpg`: full spherical 4096 × 2048 renders after running scripts/render-museum-hd.py for a WebGL-independent experience.
- This editable `.blend` source with packed personal photographs.

Coordinates in the layout and exported GLB use Three.js Y-up; forward is -Z. The Blender source uses Z-up. The panorama center faces world -Z, increasing horizontal image position turns right. Hall camera is [0, 1.7, 2]. Other panorama camera positions are specified in each room's `center`.

Animated nodes are `DoorLeftPivot`, `DoorRightPivot`, `CurtainLeft`, and `CurtainRight`. Entrance doors rotate around Three.js Y. Curtains extend along Three.js Z. The theater screen faces +X on the left wall so the central path remains open. Final-frame and photo-slot transforms are in the layout JSON.

The interactive export keeps the modeled fluting, moldings, coffer geometry, arches, capitals, dome ribs, chandeliers, frames, seats, landscape and fixtures, but omits render-only bevel tessellation. The source preserves bevels for higher-quality offline rendering. Local Draco decoder support is included in `public/draco/`.
