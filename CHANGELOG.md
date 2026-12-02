# Swivel GP changelog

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
