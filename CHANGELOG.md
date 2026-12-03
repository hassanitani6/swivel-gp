# Swivel GP changelog

## 0.13.0-beta (2026-12-03)

### What is new for players
- **Photo-matched drivers.** All 14 drivers are rebuilt as 3D characters matched to photos of the real people (hair, glasses, outfits, signature poses), with a new front-on picture in menus and lobbies.
- **Everyone sits properly.** Seating was re-fitted on all 16 chairs: feet on the footrests and plates, hands on the armrests, no bodies sunk into seats (the only allowed overlaps are a few centimetres on the soft chairs and a few signature gestures).
- **Hit zones match what you see.** Item hits, barrier arms, boost pads, whiteboards and hazards now use the drawn shapes. A boom arm leaves a free lane and driving through the free lane no longer hurts; gates are centred on the road.
- **Whiteboards break on the first hit** and can no longer wedge a chair against the wall; two boards can never seal the road.
- **Typing a room code works.** The lobby no longer rebuilds the text boxes while you type, keys typed into a box no longer drive the game, Escape leaves the box and Enter joins.
- **Online is steadier.** Racers that lose their connection stay visible with a "reconnecting" tag instead of vanishing, clocks for gates and hazards re-sync, and failures say what to try.
- **Rooms hold up to 8 players** (CPU rivals still fill the grid to 6).
- **New track mechanics.** Bounce pads, launch cannons, collapsing tiles, tunnels, rain and wind, cheering crowds, and a true two-alley split on Downtown Dash.
- **Balance.** CPU pace retuned per class (Intern easier, Executive no longer unbeatable), Zero's boost perk toned down, chair tweaks, Terminal Velocity shortcut and metal detector re-placed.
- **Pop-Up Virus and Sticky Notes cover more of the screen.**
- **Phones.** Taps on ITEM and DRIFT can no longer be lost on a slow frame, the place number no longer hides under the BRAKE button in landscape, toasts dock inside the results panel.
- Tunnel walls are lighter so the road edges can be read.

### Known issues in this beta
- Online rooms were tested only on a mock transport and in headless browsers, never on real networks; some school, office and mobile networks block WebRTC.
- No tab-hidden auto-pause in single-player, no DNF or timeout rule if a human stops racing online, no WebGL context-loss recovery (reload the page).
- An AI or auto-driven kart pinned at speed was seen once in the online test harness (kart idle near the grid for 155 s); a no-progress rescue (12 s) now resets such karts, but the original cause was never reproduced.
- The pilot-bot balance numbers are a proxy: human balance is unknown. Executive is still measured by a bimodal bot (it either keeps up or finishes last).
- The seat check allows 4.5 cm on Yakob in the Barber Chair and 4.5 to 11 cm on a few signature gestures (e.g. Hassan on the Porcelain Throne).
- Name tags can pile up over the start gantry in split-screen; on 1100x700 the 8th lobby row and the buttons need a scroll.
- Cubicle Circuit and Gridlock Garage have no new track mechanic; the Duty-Free Cut on Terminal Velocity still gains more at high class speeds than the other shortcuts.
- Low-end phones: High graphics needs a decent GPU; use Options > Graphics > Low.

### Developer notes (this release)
- Difficulty (SGP-038): CPU speed retuned per class (Intern .915, Manager .895, Executive .915 of the old base, with a new per-class catch-up strength `rb`) so a human-like pilot bot finishes about 3rd on Intern, 4th on Manager and 5th on Executive (was 4th, 6th, 6th; Executive 6th in 10 of 10).
- Pop-Up Virus (SGP-010, SGP-052): windows are spread over the whole view (low-discrepancy placement), 14 windows (10 on phones) every 0.1 s; central coverage at final size is at least 0.6 on 640x360, 400x800, 800x400 and 1280x720; still ends within 5.6 s and closes by tap, click or item key.
- Toner Cloud timer now ends at exactly 0 (SGP-034).
- Shortcuts (SGP-058): `ssp` speed factor on the shortcut surface (a.js) brings the gain to about 1 to 2 s on Cubicle, Topping Out, Server Farm, Lunar and Garage. Terminal Velocity's cut skips a hairpin and still saves more at high class speeds (needs track geometry).
- Online (SGP-047): rooms hold up to 8 players (CPU fill still tops the grid up to 6). Results show an ellipsis for racers who have not finished instead of an estimate (SGP-053).
- Connection problems (SGP-048, SGP-065): a room call that never answers times out after 16 s; every failure message says what to try (other network, phone hotspot, 2 Players on one screen, or solo).
- Shredder (SGP-059): a shredder simulated on another client now also destroys shots, puddles, walls and clouds near it on your client, so a shredded shot cannot still hit you.
- Alex's item strip (SGP-072): online it lists only CPU rivals your client simulates, never a "?" for remote humans; perk text says so.
- Name tags: tags that would overlap stack upwards (twice) or hide the farther one, fade out between about 38 m and 58 m, and only the three nearest show during the countdown.
- Phone layout: toasts that arrive while results are open dock inside the results panel instead of floating over the table and buttons.
- Build id (SGP-049): shown on the title and pause screens; Credits has a "copy build info" button for bug reports.
- Fixed: title attract mode could take over a test race that was waiting for assets (the 1-in-200 soak "unfinished, state menu"); tests set `__sim`/`__fast`, which now blocks attract mode. Console warnings: none left (the suite no longer filters flatShading).
- Outfit cosmetic on kit drivers (SGP-070): uses `KIT.tint` (character agent); the tab is hidden with a note only if the kit cannot tint.
- Playtest: pilot bot now brakes for hairpins and lets go of a drift at the wall; new t_backlog.js and t_online8.js (8 mock clients).
- Integration gate (QA pass, all of the above tested together):
  - Chair balance retuned in small steps: Drafting Stool top .977 to .969 to .961 (final gate), The Executive 1.003 to 1.007, Shopping Trolley .9975 to 1.001. Driver: Zero's Caffeinated boosts last 20 percent longer (was 30; he finished 3.01 vs mean 3.51 in the 600-race gate sample). Tables in DESIGN_NOTES.
  - Pop-Up Virus now peaks at 0.69 to 0.79 mean central coverage (was 1.0): 4 windows (4 on phones) of about a third of the view each, still closable by tap, click or item key, over by 5.6 s.
  - Executive class: CPU pace .907 with a wider per-kart speed spread (CLASSES.vs, +-6 percent), so the pilot bot is not always last. Manager and Intern unchanged.
  - Terminal Velocity Duty-Free Cut surface factor .9 to .89.
  - Performance: static scenery chunks wholly beyond a fog-based distance are hidden (ux.js), so every track is inside the budget with six karts (High at most 600k triangles and 450 draw calls, Low 350k and 320).
  - Art: sign posts no longer cover the edge letters (Cloud Nine "STORM LIGHTNING" and every other sign), bounce pads squash deeper, overshoot and send out a ring when they fire, lobby thumbnails show the driver from the front.
  - Rival tags and Alex's strip: ux.js is the only live implementation (cast.js copies are overwritten at load).
  - Tests: Deadline perk check measures the speed cap directly; online8 was overwriting the online suite's result file (suite name) and now runs last three times; castonline counts distinct models against the grid size; touch Decline check no longer depends on where a random virus window lands; run_all prints FULL or QUICK and the balance limit used; new gate suite (screens vs rel9, rel9 save migration).

- Final release gate (/*REL*/): Terminal Velocity's metal detector moved from f .1884 to .13 (it sat 4 m before the Duty-Free Cut mouth and cost a timing-unlucky kart 3 s) and the cut factor .89 to .93, giving shortcut gains 1.3 / 1.2 / 1.3 s; touch taps latched; landscape place number; tunnel walls lighter; no-progress rescue for AI and auto karts; dead KG.tags / KG.hud copies removed from cast.js; seat allowance for Yakob / Barber Chair / cheer 4.0 to 4.5 cm; BUILD 0.13.0-beta 2026-12-03.
- Hit zones (`/*HIT*/`, ext.js `HIT`): every hit test now uses the drawn footprint (polygons fitted from the meshes, ground discs for strikes) swept by the kart radius (.675 harmful, .84 pickups, .75 solid). Root cause of "the barrier arm hits you wherever you go": gates were built with `lat = side*hw`, so every boom / detector / x-ray / tram was drawn half a road off to one side while the hit test was an infinite strip across the road. Gates are now centred, the Gridlock Garage boom covers 62% of the road from alternating booths and leaves a free lane, arm lift and tram position are pure functions of the hazard clock (`barLift`, `tramC`) shared by mesh and hit, the curtain and x-ray flaps exist only while closed. Swing / spin arms use their real arm width, obstacles / movers / pads / boxes / shots / puddles / clouds use their mesh footprints, stomp, Audit blast and the shredder show a ring equal to their radius, whiteboards hit at their drawn thickness, the first kart to touch one smashes it for everyone (new `wallx` event, nothing else added) and a new board is never placed where it would seal the road. Debug overlay: `window.__hit=1`. New t_hit.js audit.

### Track mechanics (0.13.0-beta)

- Bounce pads (Downtown Dash awnings, Topping Out nets): twin pads, about 1.2 s of air, 4 m apex, no loss of speed. The AI steers over them.
- Launch cannons (Terminal Velocity baggage launcher, Lunar Lunchbreak moon cannon): a 3.0 s and 2.6 s guided flight to a landing zone, then control returns at 31 m/s. Worth about 1.5 s per use. Lucky boxes moved out from under the flights.
- Collapsing panels (Cloud Nine Skyway tile walk): a 3 lane tile field that drops and refills on the shared hazard clock, warns first (flash steady under reduced flashing), and drops more tiles on the final lap. Falling puts the kart back before the field on solid ground and the rest of the field is then safe.
- Tunnels (Downtown harbour tunnel, Server Farm cable tunnel): roof, lamps, dimmed scene and camera pull-in. Fewer segments on Low graphics.
- Weather: rain (Downtown, Topping Out, Cloud Nine) lowers grip to .86 to .88 on its lap window with a CSS overlay, splashes and puddles; wind gusts (Server Farm, Cloud Nine) push karts sideways with visible streaks. Reduced motion stops the overlay animation, Low graphics drops the 3D rain and uses fewer particles.
- Crowds on six tracks (not Cubicle Circuit or Gridlock Garage, which are at their triangle cap) that cheer when a kart passes. Fewer spectators on Low.
- Downtown Dash Zigzag Alley is now a true split: a second full width alley (East Alley) replaces the narrow cut, with signs at the fork and the rejoin.
- Terminal Velocity chicane eased and Duty-Free Cut retuned (ssp .9); Downtown East Alley shortened to a real 1 s shortcut.
- No new network messages and no change to drift, items, chairs or perks. All timed parts use hzT() and the lap phase.

## 0.12.0-cast (2026-12-02)
- New cast: the seven old drivers are replaced by fourteen friends (Bdog, Jordan, Ben, Hassan, Evan, Coulton, Zero, Vessey, Taylor, Yakob, Spinny, Alex, Michael, Mason), each with a skinned 3D model from the character kit (as_drv_<id>.glb High, _lo.glb Low graphics) and one perk. Old Dejevan is now Evan.
- Perks: seven existing mechanics kept (Lucky Streak Bdog, Showboat Jordan, Heavy Duty Ben, Corner Office Hassan, Smooth Talker Evan, Caffeinated Zero, Firewall Vessey) and seven new ones: Whale Song (Coulton), Mud Tires (Taylor), Low Profile (Yakob), Rock Solid (Spinny), Classified (Alex), Deadline (Michael), Unsettling Calm (Mason). All decided by the victim's own client, no new message shapes. Smooth Talker now needs 32 s between uses and a shrugged hit still costs a small speed wobble, Firewall's spin-out cut is 20 percent (was 30), Lucky Streak odds x1.9 (was x1.6), tuned in the 14-driver sim.
- Signature chairs: Bdog and The Porcelain Throne (was "Bdog"), Jordan and The Open Bar (was "Jordan"), Zero and Redline GX (the restyled Gamer Throne, red, gold and RGB trim). Chair ids, order and stats are unchanged. A driver on their signature chair gets a gold star on the select screen, a few gold sparkles in the race, and no stat bonus. AI rivals pick their signature chair about 70 percent of the time. Chair select labels signature chairs.
- Kit loading (cast.js): only the drivers on the grid (6 karts, plus the Time Trial ghost driver) and only the LOD in use are fetched, behind the existing loading overlay together with the track assets; the menu preview loads the hovered driver on demand and keeps the previous model on screen until then. Everything is cached for the session. A missing or slow model (6 s budget) means that driver uses the code-built fallback; nothing blocks menus or race start.
- Menus: 14-card driver select (4 columns, 2 on phones) with name, role, perk, description and signature chair; compendium, stats ("favourite driver", "Former cast"), results, lobby and minimap dots use the new roster (each driver has an accent colour). Out-of-range online driver indices fall back to driver 0.
- Readability: floating name tags above rival karts (Options > Name tags, on by default; your own kart only in split-screen), accent-coloured minimap dots. Hassan pulls his wrap down and Michael drops his hood on the finish celebration, podium and select idle (fx.reveal).
- Progression: six drivers from the start (Bdog, Jordan, Ben, Hassan, Evan, Zero); the rest by level 2, 4, 6, 10, cup 1, cup 2 and the challenges Untouchable and Prank Master. New challenge "Matching Set"; "Team Player" now needs all 14 drivers (id drivers14, earned status kept). Save version 4: old driver stats move to Evan / "former cast", records and ghosts keep their times with renamed chairs, unlocked-driver counts never go down.
- Housekeeping: Alex sees rivals' held items in a small HUD strip (local and CPU rivals; held items are not sent online). Playtest suite: new t_cast.js and t_cast_online.js, M3 tests updated for the new unlock table.
- Balance (all-AI, 750 races, random 6-of-14 fields): every driver within +-0.30 of the mean finish and 4.5 to 9.6% wins (DESIGN_NOTES, Driver perks). Perf per frame with six racers: High at most 588k triangles and 433 draw calls, Low at most 341k and 309; driver downloads are 0.37 to 0.41 MB (High) or 0.12 to 0.15 MB (Low) each.
- Fixed: the code-built fallback driver crashed for three hair styles (missing scrunchie colour), found by the failed-load test.
- Known: the Outfit cosmetic recolours only code-built (fallback) drivers; the kit models ignore it (SGP-070).

## 0.11.0-m3 (2026-12-02)
- Profile and progression: coins and XP from every race (placement, tricks, drift boosts, hits, clean laps), 30 levels, unlocks for chairs, drivers, tracks and cups, 36 challenges with toasts, cheap cosmetics (chair paint, outfit, trail colour, horn). Cup 2 opens by finishing Cup 1. Golden Throne stays the prestige unlock. Options has "Unlock everything". Online and 2-player never lock anything. M2 saves migrate (Cup trophies carry over as unlocks and XP); a corrupt save falls back to defaults.
- Onboarding: skippable "First day at the office" tutorial (7 steps, pass or retry), first-time hints that stop once done, refreshed How to Play, compendium of items, chairs, drivers and tracks.
- Options: key rebinding for both players with conflict swap and reset, gamepad layout display with swap and invert, separate music, effects and voice volume, Low/High graphics, shake and flash sliders, reduce motion, colour-blind cues, HUD size, hold or toggle drift, auto-accelerate, captions and visual cues for audio warnings. Pause menu has a controls card.
- Records: per-track best race and best lap per class with chair and driver, Time Trial medals (bronze, silver, gold, developer) from bot data, a ghost of your best Time Trial lap, stats screen, Grand Prix podium ceremony, results with per-lap times and awards.
- Audio: per-track music with intro, loop and final-lap variant, menu, results and podium themes, ducking, more varied effects, crowd and ambience, UI sounds, mobile unlock on first input.
- Online: lobby with driver and chair previews, ready states, host picks cup or track, laps, class, items and CPU fill; rematch and next track; emotes; clear connection errors; rejoin by code after a reload; name validation. Message shapes unchanged (new fields only).
- Hazard phase online: the host's race time rides in the kart packet and clients slew their hazard clock toward it, so swinging arms and spinners agree to within about one network hop instead of the start skew.
- Balance: Lawn Chair and Gamer Throne retuned (top speed) so every chair wins 14 to 21 percent (400 races per class) and averages within 0.3 places of the mean (was Lawn Chair 31 percent, Gamer Throne 28).
- Fixes: start-line lap counter flicker, minimap raised roads now cyan, split-screen overlay test no longer flakes (pranks are only dropped during Star or Rocket, by design; the test now clears those states), credits screen, title attract mode.
- Playtest suite: new t_m3.js and t_m3b.js.

## 0.10.0-m2 (2026-12-02)
- Eight tracks in two cups. Cup 1, Nine to Five: Cubicle Circuit, Gridlock Garage, Terminal Velocity, Downtown Dash. Cup 2, Beyond the Building: Server Farm, Topping Out, Lunar Lunchbreak, Cloud Nine Skyway. Every track has a signature set-piece and lap-by-lap changes (hazards and zones switch on or reverse on lap 2 or 3).
- New mechanics: zones (conveyor, wind, slow, ice, boost, some on a timer), timed hazards (swinging arm, spinner, bar, impact strike with a warning ring), elevation with raised decks, crossovers (a road passing over itself) and drops. All deterministic from race time, lap and track position: no new online messages, the packed kart state is unchanged.
- Three new looks: garage, airport, rooftop (plus the existing office, city, server, moon, sky). Hazard props and zone surfaces are drawn in the comic style so they read at speed (hazard-striped belts, chevrons, warning rings).
- Nose-in-the-wall assist: AI karts always recover themselves; players get a gentle turn-and-nudge after about 1.3 s stuck on a wall with the gas held.
- Grand Prix is now one cup at a time (4 races) with a cup select screen. Trophies are per cup and class. Old saves keep their trophies (Cup 1 uses the old key; Cup 2 is a new key).
- Track select shows 8 tracks (desktop and phone width). Online lobby has 8 track chips. Best times are stored per track id, so the old 5-track bests that still match a track name are kept and new tracks start empty.
- Per-track music picks (garage, airport and rooftop have their own tunes) and a track name card at the start of each race.
- Playtest suite extended to 8 tracks (new t_m2.js: zones, hazards, elevation, crossovers, drops, lap phases, wedge assist).
- Fix: an AI kart that wedged itself after the last human finished was never rescued (the rescue only ran while the race was live); it now resets in that phase too.
- Scenery density trimmed (nearest-desk detail radius, city block grid, parked cars) so every track stays under about 530k triangles and 360 draw calls on High (Low: under 420k).
- Known limit: hazard timing is driven by each client's own race clock, which starts at its own GO, so online hazard phase differs by the start skew between players (typically well under a second).

## 0.9.0-m1 (2026-12-02)
- New comic cel-shaded look: bold outlines, flat colours, halftone shading.
- Seven redesigned drivers, including a brand-new driver: Dejevan.
- Drift retuned: less slide, much more controllable.
- Air tricks: pull off a trick in the air for a landing boost.
- Walls now stop you where they are drawn.
- The winner is always first across the line.
- Items always fire (the Head-Hunter no longer gets stuck), and pranks are bigger (the Pop-Up Virus now covers the view).
- Speedometer and trackside markers added.
- Touch and phone control fixes.
- Executive class rivals eased slightly; The Executive chair accelerates a bit better.
