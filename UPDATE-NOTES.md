# AEGIS update notes — Mark 50 / Bleeding Edge batch

This source update preserves the in-progress changes already present in the supplied project archive and includes the control/manual/test corrections made during this pass.

## Included suit work

- Adds Mark 50 and comic-inspired Bleeding Edge as separate suit profiles (29 total suits).
- Adds physical extruded nanotech blades rather than beam-shaped sword effects.
- Adds deployable nanoshield and nanohammer attachments.
- Adds retractable wrist rotary gun and retractable rocket rack as independent skills; ordinary palm repulsors remain available.
- Adds Mark 50 boost vanes that deploy only while powered flight boost is active and fold away when boost ends.
- Removes the oversized shoulder shell and forearm cuff on the two nanotech suits for a cleaner silhouette.
- Adds nanotech hardware profiles, suit colors, motion variation and runtime attachment cleanup when changing suits.

## Controls (Mark 50 / Bleeding Edge only)

| Key | Ability |
|---|---|
| `Z` | Retractable rotary gun — sustained ballistic hitscan rounds with muzzle flashes and impact effects |
| `/` | Retractable rocket pods — short salvo using the existing projectile simulation |
| `-` | Physical nanotech blade melee sweep |
| `8` | Nanohammer impact |
| `9` | Nanoshield |

The rocket key is `/` (`Slash`), deliberately avoiding `C` (descend) and `,` (settings shortcut).

## Validation performed

Passed:

- `node --check` across JavaScript and MJS files in `src`, `scripts`, and `test`.
- `node test/mark50.mjs`.
- `node test/nano-weapons.mjs`.
- `node test/suits.mjs`.
- `node test/armor25.mjs`.

Not fully validated in this Linux workspace:

- `npm run build` could not run because the supplied `node_modules` contains the Windows esbuild binary, while this workspace is Linux. A Linux `npm ci` attempt timed out; the original Windows dependencies were restored from the upload afterward.
- `npm test` progressed through multiple existing suites but exceeded the execution time limit during `collapse18`.
- `test/armor21.mjs` refers to `test/v21/previous/assets19/titan.glb`, which is absent from the supplied ZIP.
- `test/audio.mjs` requires a Playwright Chromium executable not installed in this workspace.

Run `npm.cmd run setup` on Windows from the project directory to reinstall platform-correct dependencies, build the offline HTML, and run the project verification. Then run `npm.cmd test` for the complete test suite.

## Scope note

This is a concrete Mark 50 / Bleeding Edge implementation batch, not a claim that every item from the wider wishlist (additional suits, new enemies, expanded city, Stark facility, Desert Operations, Combat Simulation, and other systems) has already been implemented. Those larger items remain subsequent development work.
