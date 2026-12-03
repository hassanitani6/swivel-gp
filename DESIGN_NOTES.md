# Swivel GP: design notes (gameplay pass)

Research was a short read of public material (skimmed, not exhaustive). Where a source was only skimmed that is said below. Everything here was then checked with a headless all-AI simulator, which proves *consistency*, not human fun.

| Principle (source) | What we did |
|---|---|
| **Item odds depend on race position**: leaders get defensive or weak items, the back of the pack gets strong catch-up items; later Mario Kart games moved between "distance to 1st" and "rank" tables ([MK8 tables](https://www.mariowiki.com/Mario_Kart_8_item_probability_distributions), [MK World analysis](https://nintendosoup.com/in-depth-analysis-reveals-how-mario-kart-worlds-item-system-works/amp/)) | `pickItem` (f.js) uses a 26-item x 6-position weight table. 1st: Espresso, Staple, Wet Floor, Bubble Wrap, Jam, Shredder, Toner, Whiteboard. 5th/6th: Crunch Time, Inter-Office Mail, Reply-All, Audit, Overtime Clock, Promotion. Every item can appear at 3+ positions, smallest non-zero share is 1.3%. |
| **Catch-up should help, not feel rigged**; weak items for the leader, strong for the trailing player keeps everyone interacting, but must not erase skill ([article on MK Tour rubber-banding](https://medium.com/game-design-post/mario-kart-tours-rubber-banding-is-at-odds-with-its-monetisation-1f5b43909348), [why it feels rigged](https://www.cheatcc.com/articles/why-mario-kart-s-rubber-band-ai-feels-rigged-not-just-hard/)) | CPU speed bonus is now at most +-5% (was +10/-7%) and is cut by 65% in the last 12% of the final lap, so a win is never snatched. Leader gets low-impact items only. Dana's Lucky Streak only boosts the "strong" set. |
| **Randomness that feels random**: avoid the same item twice | Per-kart history: the previous item is impossible, the one before it is x0.35. Verified 0 immediate repeats in 20,000 draws at each of 6 positions. Roulette now shows a random icon every 85 ms (no immediate repeat); the real item is drawn when the reel stops. |
| **"Feel bad" control loss**: hard stuns frustrate even when balanced; soft effects (slows) and recovery windows are better ([Game Developer: stuns and armor lock](https://www.gamedeveloper.com/design/an-issue-of-feelings-and-not-mechanical-balance-fears-stuns-and-armor-lock), [mercy invincibility](https://alltheTropes.org/wiki/Mercy_Invincibility)) | One `hitKart` rule: spin, then a blinking grace period (2.75 s). A second hit within 6 s is 25% shorter, max 3 spins per 10 s, shield pop also grants 0.6 s grace, the same trail/puddle owner cannot hit a kart twice within 3.5 s, own puddles are safe for 3 s. All *new* items cost at most ~1.5 s of control (slow-motion and input lag are soft). Reverse Keys 4 s -> 3 s, Fire Drill 5 -> 4, Reply-All 3.2 -> 2.4, pop-ups 7 -> 5 s, sticky notes 4.6 -> 3.4 s. After any prank ends you are immune to the next one for 3.5 s (no stacked screen-blockers). |
| **Counterplay and telegraphing**: every attack should be readable and answerable | Incoming shots show an orange arrow warning with direction and name before impact; Audit still warns its target; all new world objects are visible 3D objects with bounded lifetime; Shredder, shields, Crunch Time and lane changes are answers; cooldown bar for chair abilities; cannon gets a smoke puff 0.8 s before firing. |
| **Vehicle balance via trade-offs, not strictly better stats**; use data | Tops were calibrated so deterministic solo laps are to within roughly +-3% (clean runs; worst single cell 5.5%) on all tracks, then race results were tuned until every chair's average finish sat within 0.26 of the field mean. Personalities now live in acceleration, handling, drift, weight and ability. Passive defences got real costs: Feet Up shield is 7 s every ~30 s and -5% speed while up; Bean Bag has the lowest handling. Offensive abilities were cut (Royal Flush trail only during the burst and lasts 3.5 s; stomp radius 6 -> 4.8 m; cannon 14 -> 18 s). |
| **AI should play the same game**: difficulty from decisions, not hidden bonuses | CPU racers now drift (skill by class), steer around puddles, walls and toner clouds, and hold items until they make sense (hold a shield for a threat, fire at a racer in the lane). The old "free boost after every corner" cheat was removed; class speeds were re-based so lap pace is unchanged (+-3%). |
| **Game feel and feedback ("juice")** ([Juice it or lose it](https://gdcvault.com/play/1016487/contactUs), [Game feel](https://en.wikipedia.org/wiki/Game_feel)) | Position call-outs ("Passed X"), slipstream streaks + bar, shredder blades and paper, promotion beam, turret model, per-effect overlays inside the victim's own view (and split-screen half). |
| **Onboarding**: teach the one skill that matters (drift) just in time ([design origins of drifting in Mario Kart](https://gamedeveloper.com/design/the-design-origins-of-drifting-in-i-mario-kart-i-), skimmed) | Controls hint for the first two races; a drift hint appears after 8 s and goes away for good the first time you finish a drift boost (stored as `tut` inside the existing save object, no new storage key). |

## New items (all original, office themed)
Shredder, Toner Cloud, Whiteboard Wall, Overtime Clock, Coffee Run, Stapler Turret, Lucky Promotion, Elevator Music. Online: each is a validated `netEv` kind; victims decide; world objects are re-spawned from the event numbers on every client with fixed lifetimes and counts (walls 5, clouds 3, pads 9, projectiles 40).

## Not done / limits
AI-vs-AI results cannot predict human balance (humans drift better, dodge better, and use items less evenly). Shredder (fixed in 0.13.0-beta): every client also runs the shredder's destruction for a remote shredder (`shredTick(k,dt,true)`), so the victim's own client no longer takes a shot the shredder destroyed; the only window left is the network delay of the `shred` event (about 0.1 s).


## M2 mechanics (0.10.0-m2)
Everything below is a pure function of race time, lap and track position, so every client agrees without messages.
- Lap phases: lap 1 is phase 1, the final lap is phase 3, the laps between are phase 2. Zone and hazard `lap:[lo,hi]` windows are phase numbers, so a 2-lap and a 4-lap race both get a "lap 3" surprise on their last lap.
- Zones: conv (carries along the road), side (carries across it), slow (top speed multiplier), ice (grip multiplier), boost. Optional `on:[period,duty,phase]` makes a zone pulse. They only affect grounded karts that are not on a shortcut.
- Hazards: swing and spin (arm tip test), bar (closes on a duty cycle), impact (warning ring 1.4 s, strike 0.4 s). The victim decides the hit, like items. Filtered by height so a hazard on the deck does not hit a kart under it.
- Elevation: each track may carry a height profile (monotone cubic, no overshoot). Karts store absolute y and the road height under them (k.gH); anything that cared about "height above ground" (tricks, air, shadows, projectiles, puddles, camera) uses y minus gH. A road that falls faster than 7 m/s launches a grounded kart (the drop).
- Crossovers need 5.2 m of vertical separation (validator) and are resolved by the nearest-segment window, not by special cases.
- Wedge assist: kart has gas, is at the wall, on the ground, slower than 2 m/s: after 1 s (AI) or 1.3 s (player) it eases the heading off the wall until the error is under .25 rad or speed passes 9. AI uses a strong turn, players a weak one.
- AI: brakes for tight corners and closing bars, picks lanes around swing/spin arms and strikes, skill-gated.
- Saves: best times are keyed by track id (name based), Cup 2 trophies use the new `cups2` key; old keys are untouched.
- Limits: hazard phase online equals the clients' GO skew; AI-vs-AI statistics cannot judge fun.

## Driver perks (0.12.0-cast): fourteen drivers, one perk each
All perks are decided by the kart that is affected (the victim's own client, like every other prank), so there are no new network messages. Each perk is a flag on `k.st` set in `newKart` (c.js) from the driver's perk name.
| Driver | Perk | Effect (final numbers) |
|---|---|---|
| Bdog | Lucky Streak | strong-item weights x1.9 (f.js itemWeights) |
| Jordan | Showboat | jump, air-time, trick and boost-pad boosts x1.5 |
| Ben | Heavy Duty | obstacles slow him x0.85 (others x0.5), wall hits x0.985 (others x0.82) |
| Hassan | Corner Office | drift charges 25% faster |
| Evan | Smooth Talker | the first hit or prank of each lap is ignored (a shield is used first); at least 32 s apart; a shrugged hit still costs a 28% speed wobble |
| Coulton | Whale Song | blocks one prank per race (after a shield); the incoming-shot warning appears 5.6 s ahead instead of 3.2 s |
| Zero | Caffeinated | every boost lasts 20% longer (was 30%: Zero finished 3.01 vs mean 3.51 in the 600-race gate sample) |
| Vessey | Firewall | starts with a 7 s shield; spin-outs 20% shorter |
| Taylor | Mud Tires | slow zones (mud, wet cement) cost half the top speed; mass x1.25 so he wins shoves |
| Yakob | Low Profile | acceleration x1.10, mass x0.85, projectile hit radius 1.55 m instead of 1.9 m |
| Spinny | Rock Solid | never displaced by kart-kart shoves (the other kart takes the whole separation), wall hits x0.97, obstacles x0.8; acceleration x0.94 but top speed x1.02 |
| Alex | Classified | for 2.5 s after using an item homing shots (staple, plane, audit) pass through him, Meeting and Keyboard Swap are ignored, and shooters skip him when choosing a target; a HUD strip shows every rival's held item (local and CPU rivals; held items are not sent online) |
| Michael | Deadline | top speed +0.4% ramping in over 120 s, +1.2% on the final lap |
| Mason | Unsettling Calm | rivals slipstreaming him gain half as much; prank timers (swap, fire drill, lag, pop-up, toner, slow-mo) run 1.6x faster; spin-outs 12% shorter |
Signature chairs (Bdog on The Porcelain Throne, Jordan on The Open Bar, Zero on Redline GX) are cosmetic: a gold star on the select screens and sparkles in the race, no stat change.
Balance (all-AI, 750 races across Intern, Manager, Executive, random 6-of-14 fields, random chairs, 2 laps; mean finish 3.50, win rate expected 7.1% per race):
| Driver | Mean finish | vs mean | Wins per race |
|---|---|---|---|
| Evan | 3.23 | -0.27 | 8.4% |
| Vessey | 3.34 | -0.16 | 8.5% |
| Michael | 3.37 | -0.13 | 9.1% |
| Spinny | 3.41 | -0.09 | 8.0% |
| Hassan | 3.43 | -0.07 | 9.6% |
| Coulton | 3.43 | -0.07 | 7.5% |
| Zero | 3.46 | -0.04 | 7.5% |
| Mason | 3.52 | +0.02 | 6.9% |
| Yakob | 3.53 | +0.03 | 6.7% |
| Jordan | 3.53 | +0.03 | 6.7% |
| Bdog | 3.60 | +0.10 | 5.5% |
| Taylor | 3.63 | +0.13 | 5.9% |
| Alex | 3.73 | +0.23 | 5.3% |
| Ben | 3.80 | +0.30 | 4.5% |
Every driver is within +-0.30 of the mean (limit 0.45) and wins 4.5 to 9.6% of races. Sampling noise is about +-0.1. Human balance is unknown.

## Track mechanics (0.13.0-beta)
All of it hangs off ext.js (simKart and updateCam are wrapped, so c.js is untouched) and the per-track TRK_DATA table; art lives in m2.js (m4Build).
- Bounce pad: grounded kart inside a 2.5 m disc and within 2.5 m of the road height gets vy 14 (times the chair's jump, capped 1.12) once per 0.9 s. Drift charge is dropped.
- Cannon: entering the mouth (3 samples, 2.5 s lockout) starts a guided flight along the road centre line from index i0 to i1 in T seconds with a parabolic arc; the lateral offset eases to the landing lane. On landing the kart gets the constant speed vx (31) along the road. Walls are not involved while it flies, so wall collision stays segment accurate. The AI simply drives into the mouth.
- Panels: tile state is tileU = frac(t/period + col/lanes + row*stag + phase) with t = hzT(); gone while u < duty[phase-1]. No row is ever fully gone. The AI scores lanes ahead and keeps off a tile that will be gone when it arrives. After a fall the field is safe for the kart (pfSafe) until it leaves the field, so there is no drop and fall loop.
- Tunnel: pure visual (roof, lamps, scene dimming, camera pull-in), no collision change.
- Weather: the rain window is a phase window like zones; grip multiplies in zoneFx. Wind gusts use hzT() and push only the local kart; the AI leans into them.
- Split: Downtown's S strand is a full width road. Lap counting, position and the minimap use the existing S plumbing.
- Known limits: Cloud Nine lap times rise by the tile walk (a hazard, not a shortcut); Gridlock Garage has no new mechanic and Cubicle has no crowd because both sit at the High triangle limit.
- Geometry (late pass): Terminal Velocity's two chicane bends around the Duty-Free Cut were widened (corner radius 8 to 12, 24 m offset) so the natural line no longer pins at about 22 m/s; the cut's gain (pure-pursuit, Intern/Manager/Exec) went from 0.85/1.47/3.02 s to about 2.5 (noisy)/1.1/1.3 s with ssp .9. Downtown's East Alley bulge was pulled in from 21 m to 9 m, so it is 124 m against 155 m for the west alley and gains 1.3/1.1/0.9 s.


## Integration gate (0.13.0-beta): balance, tuning and notes
Samples are all-AI races (2 laps, 8 tracks, 3 classes pooled, random 6-of-14 fields, human slot cycling every chair and driver). Mean finish 3.5; sampling noise about +-0.1 per entry (600 races) so a single sample can move an entry by 0.15. These tables are the 750-race sample taken after Zero's retune; Drafting Stool was nudged once more afterwards (top .972 to .969). The full run_all (200 races per class, limit +-0.45, FULL mode printed in the report) passed all 30 race checks on the tree before the later hit-zone, QA and netcode edits by other agents; balance and soak numbers therefore predate those edits.
| Chair | Mean finish | vs mean | Wins |
|---|---|---|---|
| Drafting Stool | 3.11 | -0.41 | 17.6% |
| Exercise Ball | 3.30 | -0.21 | 18.5% |
| Bar Stool | 3.32 | -0.20 | 18.2% |
| The Porcelain Throne | 3.36 | -0.16 | 14.8% |
| Task Chair | 3.36 | -0.16 | 17.5% |
| The Open Bar | 3.37 | -0.15 | 18.9% |
| Lawn Chair | 3.37 | -0.15 | 18.8% |
| Redline GX | 3.43 | -0.09 | 22.7% |
| The Executive | 3.57 | +0.05 | 16.7% |
| Golden Throne | 3.60 | +0.09 | 12.5% |
| Recliner | 3.62 | +0.10 | 14.5% |
| Captain's Chair | 3.69 | +0.18 | 15.7% |
| Ergo 9000 | 3.73 | +0.21 | 12.7% |
| Barber Chair | 3.79 | +0.27 | 11.2% |
| Bean Bag Dolly | 3.81 | +0.30 | 16.9% |
| Shopping Trolley | 3.85 | +0.34 | 12.5% |

| Driver | Mean finish | vs mean | Wins |
|---|---|---|---|
| Jordan | 3.15 | -0.36 | 22.9% |
| Michael | 3.25 | -0.25 | 23.6% |
| Evan | 3.26 | -0.25 | 20.3% |
| Hassan | 3.33 | -0.18 | 16.2% |
| Vessey | 3.40 | -0.11 | 16.2% |
| Zero | 3.43 | -0.08 | 20.8% |
| Mason | 3.57 | +0.06 | 11.5% |
| Bdog | 3.61 | +0.10 | 13.9% |
| Yakob | 3.62 | +0.12 | 14.5% |
| Coulton | 3.64 | +0.13 | 14.8% |
| Spinny | 3.68 | +0.17 | 16.1% |
| Alex | 3.69 | +0.18 | 15.6% |
| Taylor | 3.71 | +0.21 | 10.5% |
| Ben | 3.76 | +0.25 | 14.6% |

Retunes this pass: Drafting Stool top .977 to .969 (best chair in three samples: -0.36, -0.52, -0.41), The Executive top 1.003 to 1.007 and Shopping Trolley .9975 to 1.001 (both worst-side), Zero's Caffeinated boost x1.3 to x1.2 (3.01 in the first full run, 3.28 and 3.29 in two other samples, so about -0.25 +- 0.15). Jordan sits at -0.36 to -0.40 in every sample: inside the limit, not touched.

### Executive and the pilot bot
CPU pace Executive .915 to .907, plus a per-class kart-to-kart speed spread (`CLASSES[].vs`, Executive .12 = +-6 percent, others .06 as before) so some rival is slower than a weak pilot. Pilot-bot measurements (64 races, 8 tracks x 8): ai .915 mean 4.38 and last in 40 percent (32 races); .908 4.44/37 percent; .90 4.19/39 percent; .885 3.75/31 percent; .865 3.56/22 percent. The bot is 5 to 10 percent slower than any rival on Cubicle, Downtown, Server Farm and Topping Out (wall scraping from its random drifting) and always ends last there whatever the CPU pace (rubber band only limits the gap, it never lets the player pass), so "mean 4.3 to 4.9" and "last under 35 percent" cannot both be met by CPU speed. Chosen: mean about 4.2 to 4.5, last 30 to 47 percent. Manager (mean 3.5, n 32) and Intern (3.2, n 32) were measured at the end with the same code as before the pass.

### Shortcut gain, Terminal Velocity Duty-Free Cut
Pure-pursuit controller, deterministic (identical on repeat runs). ssp .9: Intern 2.03, Manager 2.34, Executive 1.22 s; ssp .88: 0.60 / 2.24 / 1.12 s. The main-road run on Intern and Manager clips the hairpin wall (vmin 1 m/s), which inflates the gain by an amount that jumps between classes. Set to .89. Downtown East Alley 0.9 to 1.3 s.

### Pop-Up Virus
Windows are 4 (phone portrait 4) of 0.3 to 0.38 of the view width (0.58 to 0.7 in portrait) and at most about half the height. Mean peak coverage of the central 60 percent: 0.77 (640x360), 0.79 (400x800), 0.74 (800x400), 0.69 to 0.75 (1280x720); single runs vary from 0.55 to 0.88.

### One live implementation of rival name tags and Alex's strip
cast.js defines KG.tags and KG.hud; ux.js (loaded later) assigns both again, so the ux.js versions are the only ones that ever run (d.js calls KG.hud() by name every frame, KG.hud calls KG.tags). The cast.js copies are dead code and can be deleted when convenient. A view has exactly one `.tags` box (v.tagEl) and one `.spy` strip (v.spyEl), both created lazily by the ux.js code, so nothing is drawn twice.

### Performance budget (distance culling)
Batch meshes are baked in world space in 70 m cells, so frustum culling kept many cells that fog had already hidden. ux.js hides chunks whose bounding sphere lies entirely beyond min(fog end x .64, 340 m) on High and min(fog end x .55, 260 m) on Low from every camera; only chunks it hid itself are restored. With six karts every track is inside High 600k triangles / 450 calls and Low 350k / 320.


## Hit zones (0.13.0-beta)
Rule: the hit zone is what is drawn. `HIT` (ext.js) holds convex polygons fitted from the real meshes (every triangle clipped to the kart body band 0..1.9 m) or ground discs, with a height band. A kart is hit when its centre is closer than a contact radius to a shape: harmful things 0.9*KR (0.675 m, a visible overlap first, never larger than the drawn footprint swept by KR), solid things KR, pickups (boxes, boost pads, run pads) 1.12*KR.
- Timed hazards use one function for mesh and hit: `barLift(t)` (boom arm: lowers over .55 s before the closed window, rises over .35 s after), `tramC(t)` (car position), `swingAng`, `impactPhase`. A boom arm is solid only where its drawn height is below the kart's top; the Gridlock Garage booms cover 62% of the road from alternating booths so a free lane (about 3 m of kart-centre positions) is open at every moment. Metal detector, x-ray and tram are timing gates (open at least 55% of the cycle, amber lamp / signals warn first).
- Effect radii equal their rings: stomp 4.8, Audit blast 6.3, shredder 5.5 (all drawn as flat rings), toner cloud .85 R (ground ring), whiteboard board thickness .2 + kart radius.
- Whiteboard: the first touch smashes it for all clients (`wallx` event, same validation style as the other events), so a kart can never be left wedged; spawn is refused or moved if two boards would leave less than 1.5 m of free road.
- AI: aiHaz steers into the boom's free lane; curtain / tram gates still brake; spin arms use the fitted reach.
- Debug: `window.__hit=1` draws every active shape (white footprint, red / green / orange swept zone, cyan kart body). Audit: `t/playtest/hit_page.js` + `t_hit.js` (`node run_all.js --only hit`).
- Not changed: kart-vs-kart (discs 1.9 apart; drawn chair footprint about 2.0 x 1.5, so contact is within +-.25 m), walls (t_walls), zone strips and panels (centre-point tests), swing / spin bases (scenery on the wall).
