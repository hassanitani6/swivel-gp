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
AI-vs-AI results cannot predict human balance (humans drift better, dodge better, and use items less evenly). Shredder is applied on the shredder's own client, so in online games a shot it destroys can still reach a racer simulated on another client.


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
| Zero | Caffeinated | every boost lasts 30% longer |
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
