# Swivel GP changelog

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
