# AEGIS Update Notes — Stark Expansion & Laptop-Friendly Controls

This update resolves every gameplay, rendering, and layout issue identified in the Stark fork and implements the full 36-suit roster, Hall of Armor 3-wing exhibition, Combat Simulation wave scoring, Stark Tower service gantry, and J.A.R.V.I.S. / F.R.I.D.A.Y. / VERONICA first-person tactical visor.

## 36-Suit Roster & Procedural 3D Hardware

- **Expanded to 36 suits** with bespoke finish palettes, propulsion profiles, movement tuning, and 36 distinct procedural Web Audio synthesizer profiles (`src/suits.js`, `src/sound.js`, `src/gear30.js`):
  - **Mark 50** (`28`), **Bleeding Edge** (`29`), **Mark 47** (`30`), **Mark 85** (`31`), **Starboost / Mark 39** (`32`)
  - **Hulkbuster / Mark 44** (`33`): Heavy exo-frame cowl, hydraulic chest yoke, piston gauntlets, twin dorsal boosters, `+65%` punch force, `94%` frontal guard, Juggernaut Charge bulldozing, Seismic Slam (`8`), and Seismic Overdrive Breaker (`Enter`).
  - **Rescue / Mark 49** (`34`): Blue-and-champagne gold armor with 6 dorsal wing-pack drones that detach into an autonomous 3D orbiting escort halo (`0`, zapping nearby threats and trickling repairs) plus a wide repair barrier (`9`, `+30` Armor HP).
  - **Stealth / Mark 15 "Sneaky"** (`35`): Matte gunmetal armor with dorsal radar-deflecting chines, deployable translucent stealth forearm blades (`Y`), and active optical camouflage (`Enter`) that fades armor opacity, evades incoming fire, and grants `2.2×` ambush damage on the opening strike.
  - **Silver Centurion / Mark 33** (`36`): Crimson-and-brushed-silver heavy munitions armor with terraced pauldrons, glowing energizer forearm blades (`Y`), wrist rotary gun (`7`), missile pods (`I`), and an autonomous swiveling 4-barrel shoulder gatling turret (`0`).
- **Veronica Orbital Hulkbuster Drop**: Pressing `Enter` on **Mark 47** (or `Shift + Enter` on **Mark 85**) calls down an orbital pod strike that deals area slam damage, repairs armor, recharges boost, and hot-swaps live into **Hulkbuster** (`Shift + Enter` ejects back into the prior suit).

## Laptop-Friendly Controls (Zero `=` or `-` Bindings)

All punctuation/symbol combat bindings (`=` and `-`) have been removed in favor of standard laptop keys, and `Z` is restored to **180° Flight Reversal** across all 36 suits:

| Key | Action |
|---|---|
| `Z` | 180° Flight Reversal (all 36 suits) |
| `7` | Retractable rotary gun (`Alt + 7` or non-gun suits visit Skyport Meridian) |
| `I` | Guided rocket pods / micro-rockets (recalls to Aegis Tower on non-rocket suits) |
| `Backspace` / `Home` | Recall to Aegis Tower on all 36 suits |
| `Y` | Physical nanoblades / stealth blades / energizer forearm blades (dedicated close-quarters melee slash) |
| `8` | Nanohammer / Refocused Nanohammer / Hulkbuster Seismic Slam |
| `9` | Nanoshield / Rescue Wide Repair Barrier (`+30` Armor HP) |
| `0` | Crab Cannon Array / Rescue 6-Drone Escort Halo / Silver Centurion Auto-Tracking Shoulder Gatling |
| `Enter` | Energy Displacer Cannon / Veronica Hulkbuster Drop / Hulkbuster Seismic Breaker (`Shift + Enter` Eject) / Stealth Optical Camo |
| `F3` | Toggle F.R.I.D.A.Y. / J.A.R.V.I.S. / VERONICA Third-Person Tactical AR HUD |
| `CapsLock` / `F2` | Toggle J.A.R.V.I.S. / F.R.I.D.A.Y. / VERONICA First-Person Tactical Helmet Visor |
| `F4` / `Shift + F3` | Toggle FPS, frame time, and resolution counter |
| `←` / `→` *(on Stark Gantry)* | Live field armor hot-swap on Aegis Tower's service pad |

## New Systems & Bug Fixes

- **Zero-Freeze Stealth Optical Camo**: Replaced runtime `transparent` / `depthWrite` / `needsUpdate` material mutations with a precompiled `stealthCloak` screen-space dithered refraction shader uniform on `armorMaterial` and Stealth hardware (`src/hero.js`, `src/gear30.js`, `src/main.js`), completely eliminating GPU shader recompilation freezes when pressing `Enter`.
- **NPC-Based Tony Stark & Biomechanical Walking Animation in Hall of Armor**: Rebuilt Tony Stark directly on the in-game `people21` NPC sculpts (`streetKit`) with a chest Arc Reactor, trimmed Stark goatee, tinted eyewear, full 2-bone IK knee/ankle/elbow/torso/head walking & jogging animations, and live articulated Iron Man stride & flying-plate assembly when suited up (`src/hall.js`).
- **Effortless Free Mouse Look (No Clicking Required)**: Moving the mouse alone immediately steers where the player looks in both Hall of Armor and flight/ground play (with unlocked cursor delta fallback, Look Sensitivity / Invert Y support, and smooth screen-edge pan assist on laptop trackpads).
- **Third-Person F.R.I.D.A.Y. / J.A.R.V.I.S. Tactical HUD (`F3`)**: Added a third-person holographic AR HUD mode (`F3`) with Stark corner reticles, left/right armor & flight diagnostic wings (Hull Integrity, Arc Output, Altitude, Airspeed/Mach, G-Load, Threat Radar), a 3D-projected rotating Arc Halo around the suit, 360° compass, and live 3D target lock boxes while keeping the chase camera and visible armor (`src/jarvis-visor.js`, `src/style.css`).
- **Stark Tower Roof Service Gantry**: Mechanical 4-arm gantry pad on Aegis Tower's open rear apron (`x = -156, z = 184.5`) that repairs `+32 HP/s`, recharges boost, and hot-swaps suits in the field via `←` / `→` (`src/gantry.js`).
- **Combat Simulation Overhaul**: Combo streak multiplier (`×1.0` to `×3.0`, resets on taking damage), between-wave nano-repair (`+45` Armor HP & full boost), live `#race` wave/score/combo HUD banner, clean KO/retry counter resyncing, pause-menu CSS alignment, and `localStorage` high-score persistence (`src/arena.js`).
- **Additional Bug & Geometry Fixes**:
  - Fixed portrait/mobile Hangar `TypeError` crash when displaying more than 30 suits (`src/hangar.js`).
  - Fixed Three.js `Mesh(EdgesGeometry)` rendering artifact on Nanoshield by switching to `LineSegments` + physical gold torus boss (`src/gear30.js`).
  - Replaced the 32 m Solar Sweep beam reuse on nanoblades with a dedicated physical close-quarters `nanoblade` slash action (`src/pilot-actions.js`, `src/motion32.js`).
  - Fixed mobile touch `Tactics → Tower` button to dispatch `'Home'` and updated the `Nano` touch bank (`src/touch33.js`).
  - Added a `Stark & Nanotech` preset group to **Motion Lab** (`/lab`) so all 36 suits and deployable hardware rigs can be scrubbed frame-by-frame (`src/lab.js`).
