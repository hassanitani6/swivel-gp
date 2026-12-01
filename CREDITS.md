# Credits and licences

Swivel GP's own code, procedural models, music and sound effects are original to this project.
Every third-party file below is released under **CC0 1.0 (public domain)** or the permissive MIT licence
(code only). No attribution is required for the CC0 files; they are credited here anyway.

None of the assets come from any commercial game, and there are no brand logos or real people.
The game still starts and plays if any of these files is missing (it falls back to the built-in
procedural textures and models).

## HDR environment maps (image-based lighting)

Source: Poly Haven HDRIs (https://polyhaven.com/hdris, CC0), taken from the npm package
`@pmndrs/assets` v1.7.0 (https://github.com/pmndrs/assets, licence CC0-1.0, "a selection of Polyhaven HDRIs",
resized to 512x256). They were re-encoded from EXR to Radiance `.hdr` (RGBE), flipped to the standard
orientation and clamped to a maximum radiance of 16 to avoid a second "sun". No other change.

| File | Used for |
| --- | --- |
| `as_env_apartment.hdr` | Cubicle Circuit lighting, menu backdrop |
| `as_env_sky.hdr` | Downtown Dash lighting |
| `as_env_warehouse.hdr` | Server Farm lighting |
| `as_env_night.hdr` | Lunar Lunchbreak lighting |

## PBR surface textures

Source: ambientCG (https://ambientcg.com, licence CC0: https://docs.ambientcg.com/license/), fetched from the
CC0 mirror repositories `zuujis-cc0/ambientcg-materials-*` on GitHub (each carries the CC0 legal text).
1K JPG Color / NormalGL / Roughness maps, resized (512 or 1024 px) and re-compressed. The suffix is `_c` colour,
`_n` normal map, `_r` roughness.

| Files | ambientCG material | Used for |
| --- | --- | --- |
| `as_off_floor_c/n/r.jpg` | Carpet012 | office carpet (off-track floor) |
| `as_off_road_c/n/r.jpg` | Tiles036 | office polished tile (track) |
| `as_city_ground_c/n/r.jpg` | Tiles038 | city pavement and sidewalks |
| `as_city_road_c/n/r.jpg` | Asphalt003 | city asphalt (track) |
| `as_srv_ground_c/r.jpg` | Metal028 | server room floor |
| `as_srv_road_c/r.jpg` | Metal033 | server room track plating |
| `as_moon_ground_c/n/r.jpg` | Ground002 | lunar regolith |
| `as_moon_road_c/n/r.jpg` | Asphalt001 | lunar track surface |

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
| `RGBELoader.js` | three.js r128 `examples/js/loaders/RGBELoader.js` (MIT) |

three.js itself is still loaded from cdnjs, as before.
