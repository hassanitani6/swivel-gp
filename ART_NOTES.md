# Swivel GP art notes

**Direction: grounded, stylised-realistic.** Believable proportions, PBR materials, soft physically plausible light, one calm palette per track. Not toy-like: no outlines, no rubber shine, no comic type. The charm comes from the idea (office chairs at speed), so the image can stay serious.

**Palettes (60/30/10, backgrounds less saturated than actors)**
- Cubicle Circuit: warm late-afternoon office. Sun 0xffdca8, warm hemisphere, grey-beige carpet and desks; chairs and drivers carry the colour.
- Downtown Dash: clear morning. Blue-to-pale horizon, neutral concrete, warm sun.
- Server Farm: cool neon hall. Deep navy, cyan and magenta accents only on edges and lanes.
- Lunar Lunchbreak: stark. Hard white sun, black sky, neutral grey regolith, one orange accent.
- Cloud Nine Skyway: aurora night, teal/violet sky over pale fog.

**Lighting plan.** One key (sun, shadowed), a tinted hemisphere fill, HDR image-based light for reflections, and bloom/ACES grade on High single view only. Rim comes from the sky/env on the drivers. Post is restrained (no vignette stacking, bloom threshold high) and off in split-screen and on Low.

**Characters.** CC0 MakeHuman base mesh, decimated to about 8.5k triangles, rigged with a 52-bone skeleton and seated by two-bone IK on each chair. Six builds, skin tones, hair and a single accessory each (lanyard, headset, tie, hard hat and beard, bun, glasses). Calm, slightly simplified faces to avoid the uncanny valley. Animation is procedural: feet scoot, arms up on boost, lean and head turn into corners, drift lean, flail on spin, hands on armrests at rest, spring-driven hair, lanyard and tie.

**Principles used** (value structure, limited palette, key/fill/rim lighting, consistent texel density, readable silhouettes in a grayscale squint test, restrained post). Sources: Fox, Cherry and Rim lighting primers (general three-point lighting), MakeHuman project docs for the rig and licence, three.js r128 docs for PBR and tone mapping.

**Deliberately not attempted:** facial animation, cloth simulation, fur hair cards, new fonts (no third-party hosts), baked global illumination, per-track full re-modelling of scenery, 2-player post-processing, new light-shaft or dust particle systems. Menu type still falls back to system fonts when Bungee is unavailable.
