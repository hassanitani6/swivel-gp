# Swivel GP style guide (visual pass 7: "ink and sticker" cel-shaded comic)

**Decision.** The realism goal is dropped. The reference is the look of a loud, thick-outlined, cel-shaded multiplayer brawler
(*Friends vs Friends*, Brainwash Gang): hot saturated colour, a few flat tone bands, heavy dark ink outlines, comic-book energy and a
sticker/card UI. We copy the *rendering techniques and mood*, not the property: no characters, logos, card art, maps or wording are taken.
Swivel GP keeps its own cast (Dana, Kev, Sam, Margo, Lou, Tess, Dejevan), chairs, tracks and name.

## The look in one paragraph
Everything is lit by one sun and one tinted hemisphere through a **3-band toon ramp** (shadow / mid / lit) whose shadow band is
**coloured per track** (purple, indigo, magenta) instead of grey. Every character, chair and prop gets a **constant-pixel-width ink outline**
(inverted hull on racers, depth-Laplacian edge pass on the whole world), a thin **fresnel rim light** in the track's sky colour, and flat painted
surfaces with big readable shapes (no photo textures, no normal maps, no PBR). Palettes are bold and low-count; backgrounds are less
saturated than actors. A restrained post chain adds ink lines, tiny chromatic aberration, film grain, halftone dots in the darkest pixels and a soft
shoulder instead of filmic tone mapping. UI is thick-bordered stickers with hard offset shadows, tilted cards and bouncy transitions.
Action reads through squash and stretch, onomatopoeia bursts, star bursts, dust rings and speed lines.

## Rules
**Shading.** `MeshToonMaterial` only (`s.js` converts every Standard/Lambert/Phong the game creates). 3 bands, ramp texels nearest-filtered.
Shadow band = theme `toon.shadow` colour scaled by `shK` (~.55-.62); mid band = `toon.mid` lerped to white; lit = white. Rim: `toon.rim` colour,
`rimK` .5 (server/sky .7-.8). Hemisphere intensity ~.72x, sun ~.72x of the theme values (toon doubles up if overlit; avoid blown whites).
**Outlines.** Racers: inverted-hull shell, screen-space width 2.4 px at any distance (`TOON.px`), smoothed (position-welded) normals so hard-edged
chairs do not split, vertex-cluster decimated to 20% triangles, no hull on the skin mesh (faces go black), on tiny parts (<150 tris or radius <.075) or transparent parts.
World (High, single view): depth-Laplacian pass on inverse depth, only on the nearer side of a discontinuity, faded out beyond 140-420 m. Low and split-screen: hulls only.
Ink colour is per track (`toon.ink`, near-black violet/navy), never pure black.
**Palette per track (60/30/10).**

| Track | Sky top / horizon | Ground | Road + kerb | Walls (face / face2 / cap) | Shadow tint | Rim | Ink |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cubicle Circuit | #ffe7c2 / #ffe7c2 | #5d57c9, #6f69dc | #f6e6c0, kerb #ff6b4a #fff4de | #ff8a5b / #ffc857 / #2b2347 | #6a4fb0 | #ffd9a8 | #1c1233 |
| Downtown Dash | #2fa8ff / #ffefc4 | #e4d8c4, #d9ccb4 | #4f5778, kerb #ff5a5f #ffffff, dash #ffd23f | #ff5a5f / #f6efe2 / #2b2347 | #5a4fb0 | #fff0b8 | #1a1030 |
| Server Farm | #0b0720 / #2a0f5c | #1b1148 + #2de2e6 grid | #2a1f66, edge #2de2e6, dash #ff3d9a | #3a2a8c / #2a1f66 / #2de2e6 | #1a0f5a | #2de2e6 | #07031a |
| Lunar Lunchbreak | #07061a / #1a1040 | #bdb2d6, craters #a095c0 | #8e86a8, kerb #ff9a3c #f2efe9 | #ff9a3c / #f2efe9 / #2b2347 | #4a3f9a | #ffc89a | #0e0820 |
| Cloud Nine Skyway | #13123a / #5a3aa8 | clouds #c7b8ff | #2b2a5c, edge #7dffd9 | #4a3a98 / #3a2f7a / #7dffd9 | #24206a | #7dffd9 | #0a0722 |
| Gridlock Garage (M2, look `garage` on the office pack) | #2c2a70 / #f2a07c (dusk through the open sides) | grey concrete deck | asphalt, yellow edge lines | #cdc6da / #b2abc4 / #ffc83a | cool violet | warm orange | navy |
| Terminal Velocity (M2, look `airport`) | #3fa9ff / #dff4ff | pale terrazzo | #8696c4 road (kept dark for contrast with belts), kerb blue and cream | #2f7dd1 / #f6efe2 / #ffd23f | violet | warm white | navy |
| Topping Out (M2, look `rooftop` on the city pack) | #5576e0 / #ffc58e (sunset) | no ground plane, skyline below | grey slab, orange kerb | #ff8a1f / #f6efe2 / #2b2347 | violet | warm yellow | navy |

UI palette: ink #171027, cream #fff4de, yellow #ffd23f, pink #ff5a8a, cyan #52d6ff, violet bg #241545 / #2d1a5c.
**M2 content (0.10.0).** Hazards and zones follow the same rules: flat colour, ink outline, hazard stripes (yellow/ink) on anything that hurts, comic chevrons on anything that pushes (conveyor, wind), pale blue crosses on ice, grey cracked concrete with a yellow dashed line for wet cement, orange ring on the floor for every strike (a warning ring 1.4 s before the hit). Raised decks are slabs with a pitched cap, columns every 10 samples, no columns where another road passes underneath. New props are all built from the Batch box/cyl/cone/sph helpers in `m2.js`; no new image or model files.
**Textures.** Canvas-painted only: two-tone tiles, dashed kerbs, big craters; no noise (the `speck` helper is 1/14 strength), no photos.
**Characters.** Original stylised drivers built in code (`h.js`), see *Characters* below. The old MakeHuman mesh is gone.
**VFX.** Ink-outlined star/twinkle/puff sprites (never additive glow dots), comic burst words ("WHAM!", "ZOOM!", "THUD!", "OOPS!", "MEGA!", "YES!"),
flat expanding dust rings, white hit-stop flash with ink frame in the victim's view, speed lines from 120 km/h, FOV +7 (+6 boost).
**UI.** 4 px ink borders, 5-6 px hard shadows, cards rotated +-0.5 deg, hover = lift + tilt, Bungee/Lilita One headings with ink stroke (system fallbacks), cream stickers for HUD numbers,
dial speedometer (blue / yellow / red boost zone), loading screen with a striped progress bar.
**Markers.** Distance posts every ~48 m, chevron boards (1-3 chevrons by sharpness, yellow/red) ahead of corners, 3-2-1 JUMP boards before ramps, SHORTCUT boards at the mouth, bold arrow pads, pink bollards on open edges of the sky deck.
**Walls are drawn at `hw - .4` (kart-centre limit `hw - .95` + ~.55 kart radius, `TR.wallOff`); self-overlapping inner segments are clipped.**
**Do:** keep line weight constant, keep shadow tints saturated, keep 2-3 accent colours per track, keep actors brighter than scenery.
**Don't:** use pure black, grey shadows, photo textures, specular highlights, additive glow dots, bloom on UI, more than 3 tone bands, or any text/characters/art from the reference.

## Research (what shaped these rules)
- Reference style (reviews: TapTap review, tryhardguides review; store text; TV Tropes): cel-shaded, "thick outlines and a gritty, warm, urban comic book style", animated-opening look, RPG-style hit numbers, card-based chaotic UI, glitch gags. Store pages give no shader specifics, so band count, line weight and palette are our own choices.
- Toon/NPR in three.js: `MeshToonMaterial` + gradient ramp (nearest filtering), inverted hull vs post-process edges, depth+normal Sobel (Maxime Heckel, Moebius post-processing), depth weighted higher than normals, thickness as one global knob, distance fade. We use the Laplacian of inverse depth instead of Sobel because it needs no extra normal pass (draw-call budget) and is zero on flat planes.
- AI-built / code-built game workflow (three.js "AAA graphics builder" skill, others): art direction before polish, authored forms before effects, a material library, effects tied to gameplay events, screenshot -> score -> upgrade loops, verification of diagnostics (renderer.info). We followed: style guide first, one global material layer, VFX driven by state transitions, screenshot iteration, renderer.info budgets, contact-sheet audits.
- Assets: GitHub-hosted CC0 stylised kits found (KayKit Furniture/City/Space/Adventurers by Kay Lousberg; Kenney mirrors). The shipped Kenney GLB packs are already vertex-coloured, which toon shading suits; KayKit was verified CC0 and staged in /home/claude/assets-src3 but not shipped (needs vertex-colour baking).

## Assets shipped
`as_office/city/server/moon.glb` (Kenney, CC0, vertex colours). Drivers, chairs and everything else are code. See CREDITS.md.

## Characters (pass 8)
**Approach.** Each driver is purpose-built stylised geometry, not a restyled anatomical mesh: one skinned body mesh (rigid or two-bone
blended weights on a 44-bone rig whose bind pose has identity rotations, so every part is modelled straight in its bone's frame), one
face mesh, and one ink hull built from a second, coarser pass of the same shapes (inflated 4.5 mm so lines survive close-ups). Three draw
calls per driver. One shared toon material with vertex colours and a small canvas atlas (white texel, Dejevan's shirt print, the
VISITOR/DEJEVAN badge, Kev's INTERN card).
**Proportions.** About 5.5-6 heads tall: big head (r ~0.14 local), long legs (thigh .44, shin .47) so feet reach the floor from
office-chair seats, clear shoulders, chunky 4-part hands (palm, 3-finger block, index, thumb) so poses can grip, point, thumbs-up and
finger-gun. Elbow and knee balls plus blended sleeves/trousers keep joints round when bent.
**Clothes are volumes, never paint.** Shirts stand off the body with a flared hem over the trousers; collars, plackets, pockets,
lapels, hoods, vests, reflective bands, roll necks and cuffs are separate shapes that catch the hull and make inner lines. Torso shells
are closed at the bottom so their hull never shows through the hem. No belts under untucked shirts (they poked through).
**Hair is sculpted shells** (a sphere pushed out where there is hair and sunk 10% into the skull where there is not, with a smooth
hairline), plus bold extra shapes: cones for Kev's crest, a two-link swinging ponytail, a bun with a pencil, a bob that hangs to the
jaw with a clean cut, curls for Dejevan. Every head must read from behind at chase distance by shape and colour alone.
**Faces.** Unlit-looking flat features on their own mesh with no hull (small parts would become ink blobs at distance): eyes with an
ink rim and heavier upper lash, iris, pupil and catch-light; a skin upper lid for focused/smug looks; thick brows on bones; six mouth
shapes (smile, open grin with teeth, O, gritted teeth, smirk, frown) swapped by bone scale with a fast pop. Features are tilted
toward the front (the lower face recedes, so a surface-aligned mouth vanished from cameras above face height). Glasses are coloured
frames with no lenses so they never read as a dark mask. Blinks squash the whole eye to a line.
**Cast** (colour identity / silhouette / attitude): Dana cobalt shirt, red glasses, high ponytail, adjusts her glasses; Kev mustard
polo, khaki shorts, socks, ginger crest, lanyard card, hype fist pumps; Sam green hoodie with hood and pocket, teal headset, chill
half-lids, hand on the headset; Margo crimson blazer with dark lapels and padded shoulders, silver bob, chin-up crossed arms, smirk;
Lou navy work shirt, lime hi-vis vest with silver bands, yellow hard hat, boxed beard, gloves, broad and heavy, thumbs up; Tess hot
pink bomber, plum bun with a pencil, gold hoops, showboat hand-behind-head pose with a wink; Dejevan loud tangerine print shirt,
visitor badge, chunky gold watch, curls, big grin, finger guns.
**Seating.** `CAST.SEAT[model]` gives every chair explicit anchors in chair space: hip position, recline, pelvis tilt, foot target and
kind (floor / ring / deck / footrest / plate / dangle), hand kind (armrest, knee, side rail, ship's wheel, balance, bag, mail cart) and
an armrest box used to lift arms over the frame. Office chairs derive armrests from `ch.arms` and `ch.w`. The pose is analytic two-bone
IK (elbows point back/out, knees forward), blended between scoot / boost / spin / drift / air with smoothed weights, then gesture overlays
from `m.fx` (v.js), tricks (`k.trick`, `k.trickT`), signature idles (`fx.sig`), breathing, sway, blinks, expressions and spring
secondary motion on ponytail, bun and lanyard/badge/tie driven by world acceleration and gravity (so hair hangs correctly in flips).
**Chair fixes made while seating:** office seat-mechanism slab and barber armrest pads were inheriting a stale batch transform; caster
stars now leave a gap straight ahead for the feet; the captain's wheel moved in front of the driver on a brass arm and turns with the
steering; barber footplate lowered; lawn chair got real armrests and its back bars no longer pass through the driver; bean bag reshaped
(low front lip, deep sink, back hump, bolsters); exercise ball lowered; the tallest backs (recliner, barber, Executive, Gamer, Golden)
lowered so heads clear them from the chase camera.
**Budgets.** High: driver 8.3-10.4k triangles incl. face and hull, worst racer (Lou on the Captain's Chair) ~16.6k incl. chair hull.
Low: driver 4.5-6.6k (coarser shapes, cheaper hull). Pose costs ~0.06 ms per racer per frame.
**Audit.** `/home/claude/t/seat_audit2/run.js` renders every chair with all seven drivers (idle front/side/back, drift L/R, boost,
a trick, spin-out, finish) on High, and a Low sample. Run it after any change to drivers or chairs and look at every sheet.
