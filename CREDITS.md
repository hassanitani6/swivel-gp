# Credits and licences

Swivel GP's own code, procedural models, music and sound effects are original to this project.
Every third-party file below is released under **CC0 1.0 (public domain)** or the permissive MIT licence
(code only). No attribution is required for the CC0 files; they are credited here anyway.

None of the assets come from any commercial game, and there are no brand logos or real people.
The game still starts and plays if any of these files is missing (it falls back to the built-in
procedural textures and models).

## Style pass 7 (toon look)
All HDR environment maps and all ambientCG photo texture sets from earlier passes were removed: the cel-shaded look paints its
own flat canvas textures in code and needs no image-based lighting. Nothing new from a third party is shipped in this pass.
Evaluated but not shipped: KayKit Furniture Bits, City Builder Bits, Space Base Bits and Adventurers (Kay Lousberg, CC0 per the
`LICENSE.txt` in each repo on https://github.com/KayKit-Game-Assets); they are palette-textured GLTF and would need the vertex-colour
baking step the existing Kenney packs went through, so they are staged under assets-src3 only.

## 3D props (GLB)

Source: Kenney (https://kenney.nl, "Creative Commons Zero, CC0", `License: (Creative Commons Zero, CC0)`
text included in the packs; support Kenney at https://kenney.nl/donate). The models were taken from a GitHub
mirror of the Kenney library (https://github.com/ismetcabbar9-oss/kenney-assets, its README and LICENSE.txt state
CC0) and cross-checked against Kenney's own starter-kit repositories (https://github.com/KenneyNL, CC0).
Each source model had its texture/material colours baked into per-vertex colours, was re-centred on the ground,
and several of them were packed into one GLB per theme (positions float, normals/colours quantised to 8 bit,
`KHR_mesh_quantization`). Moon rocks were desaturated.

| File | Kenney kits used |
| --- | --- |
| `as_office.glb` | Furniture Kit (desks, monitors, chairs, plants, bookcases, sofa, coffee machine, ...) |
| `as_city.glb` | City Kit (Commercial) buildings, Car Kit vehicles, City Kit (Roads) street lights and cones, City Kit (Suburban) trees, Racing Kit tree |
| `as_server.glb` | Space Station Kit (computers, display walls, containers, pipes), Modular Space Kit (cables, gates) |
| `as_moon.glb` | Space Kit (rocks, craters, hangars, dishes, rover, rocket parts, generators, astronauts, barrels) |

## Code (vendored, MIT licence)

| File | Source |
| --- | --- |
| `GLTFLoader.js` | three.js r128 `examples/js/loaders/GLTFLoader.js` (https://github.com/mrdoob/three.js, MIT) |
| `EffectComposer.js`, `RenderPass.js`, `ShaderPass.js`, `MaskPass.js` | three.js r128 `examples/js/postprocessing/` (MIT) |
| `UnrealBloomPass.js`, `SMAAPass.js` | three.js r128 `examples/js/postprocessing/` (MIT) |
| `CopyShader.js`, `LuminosityHighPassShader.js`, `SMAAShader.js` | three.js r128 `examples/js/shaders/` (MIT) |

The post-processing scripts are only used on High graphics in single-player views; nothing else loads them. `s.js` (toon layer) and `v.js` (comic VFX/animation) are our own code.

three.js itself is still loaded from cdnjs, as before.

## Drivers (character pass 8)

The seven drivers are original designs built entirely in code (`h.js`): body, clothing, hair, hands, face features, the
visitor badge / intern card / shirt-print atlas (canvas-painted at runtime) and all animation. No external model, texture or
font file is used for them. The earlier MakeHuman-derived `as_drv.glb` and `as_drv_skin.jpg` (visual pass 4) were removed
from the folder together with their loader, so the MakeHuman credit no longer applies to any shipped file.

## Fix pass 5
No new third-party assets. Office ceiling tiles, light panels, light shafts, dust, drifting clouds and blinking LEDs are generated in code (canvas textures and geometry). Eye catch-light texture is drawn in code. Hair, brows and accessories are procedural.
