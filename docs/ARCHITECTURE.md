# Architecture

The app is plain HTML, CSS and JavaScript modules with no build step and no framework:

- `index.html` and `css/app.css`: page and interface.
- `js/app.js`: eras, data, behaviour, learning layer, audio, controls and the main loop.
- `js/terrain.js`: smooth terrain tiles and the ground textures, which are generated on the GPU at start-up.
- `js/creature.js`: code-built smooth animals (signed-distance shapes, surface nets, skinning).
- `js/rt.js`: screen-space ray tracing. With it on, the scene is drawn without the sky into a high-range buffer with a depth texture; half-resolution passes compute ambient occlusion, contact shadows and light shafts in one shader (a fixed 4x4 pattern) and a 4x4 edge-keeping blur removes the pattern; a half-resolution copy of colour and distance is kept for the next frame. The sky dome is then drawn straight to the screen and the scene is tone-mapped over it, so the sky looks exactly as without ray tracing. The water shader marches its reflected ray through last frame's copy (`WATER_SSR`, uniforms `uSSR*`). Two levels (`setLevel(1|2)`); every effect fades over about 0.9 s.
- `js/camp.js`: the Quaternary hunter-gatherer camp (tents, mammoth-bone hut, hearth and fire, rack, spears); `campSetup()` in app.js places it and the band rests by the hearth at dusk, then walks to the shelter doors (`CAMP.shelters`); at the door a person is hidden for the night and reappears there after sunrise.
- `js/anatomy.js`: body plans in metres (`mammal`, `quadDino`, `biped`, `hominin`) plus `horn`, `antler` and `topAt` helpers.
- `js/species.js`: one anatomical description per species (`SPECIES`), measured in metres.
- `js/anatomy-b.js`: body plans for fish and sea reptiles (`swimmer`), sprawling reptiles and amphibians (`sprawler`), birds and pterosaurs (`flyer`) and arthropods (`segmented`, `jointLeg`), plus `fin()` for fins, wings and membranes.
- `js/species-b.js`: the second batch of species (`SPECIES_B`), merged into `SPECIES`.

## Dependencies

| Library | Version | Loaded from |
|---|---|---|
| Three.js | 0.187 | `vendor/three.module.min.js` (bundled) |

Everything else is written by hand: the noise functions, terrain, models, audio, UI and saving.

## Rendering

Linear lighting with Neutral tone mapping. A directional light is the sun by day and the Moon by night; it casts shadows in a box that follows the player (2048 px on computers, 1024 px on phones, off on Low). A hemisphere light gives sky and ground light. The sky dome, water and clouds are custom shaders.

## Main systems

| System | What it does | Key functions and data |
|---|---|---|
| **Eras** | 13 scenes with sky, terrain settings, plants, animals and notes | `P` (era array), `DOS`, `NEP`, `HZN`, `SKYT` |
| **Terrain** | Deterministic height field built from value noise. It adds mountains, local cliffs, gentle beaches, lakes, rivers and shallow seas. | `H(x,z)`, `vn()`, `hs()`, `tcol()` |
| **Biomes** | Classifies each spot as wet, mid, dry, mtn, shore, river, lake or sea (or reef, deep and land in marine eras) | `bioK(x,z)`, `bioAt()` (names) |
| **Terrain** | `H(x,z)` gives whole-metre heights for game rules; `hcI(x,z)` gives the smooth height the mesh uses. Tiles are 32 m with four detail levels and skirts. `ground(x,z)` returns the height of the drawn triangles. `surfAt()` sets colour and the blend of turf, soil, rock, sand, snow, lava, mud and reef. | `js/terrain.js`, `surfAt()` |
| **Plants** | Biome-aware lists per era, placed on a 5×5 grid by `plantsAt(a,b)` (also used for collision, perching and canopy height). `js/flora.js` draws each type as a code-built 3D model (trunks, fronds, leaf cards, corals, rocks) with variants, two levels of detail, instancing, wind and shadows. Leaves come from a painted atlas (`js/flora-tex.js`); bark patterns are baked on the GPU. Positions are cached and shared with collision. | `BPL`, `plantsAt(a,b)`, `stamp()`, `blocked()` |
| **Ground-plant chunks** | 16×16 chunks of ground plants (grass, ferns, flowers, moss) drawn as crossed cards and ground-hugging patches, built within a time budget of about 5 ms per frame | `chunk()`, `faces()`, `manage()` |
| **Organisms** | Models built from code and drawn as smooth skinned meshes. T. rex has a hand-written anatomical description (`TREX` in `js/creature.js`). Species listed in `SPECIES` (`js/species.js`) are built from a body-plan template in `js/anatomy.js`, measured in metres; `entGeo()` scales them with `scaleSpec(spec, 1/e.s)` so one model unit is `e.s` metres, as for the old models. Thin hard parts (horns, antlers, tusks, plates, frills, ears, eyes, fins, wings) are meshed on a finer grid (`fres`), and eyeballs on a third grid of at least about 5 cells per eye. Before meshing, each eyeball is moved along its gaze until it sits on the skin (`eyeFix`; `eyeSink` sets how deep). Shapes marked `neg` carve hollows (eye sockets, nostrils, the mouth) and shapes marked `post` are added after carving. Eyes store their centre and gaze in vertex attributes (`aEye`, `aLook`) so the skin shader draws iris, pupil and shine per pixel; each species sets `eye: { iris, ir, pr, pupil, white }` and `eyeFwd`. Only the stromatolite is still converted automatically: while its block builder runs, the helpers `ellf`, `tube`, `eb` and `put` record the shapes they draw on each part (`v.P`), and `buildAuto()` turns those shapes into one smooth surface, takes colours from the blocks, and makes each part a bone (legs get a knee, tails three joints). To improve a species by hand, give it an `sk` description like T. rex. Parts (body, head, tail, legs, wings) are animated separately; for smooth species they are invisible drivers that `rig.apply()` turns into bone rotations. | `E` (data), builders such as `thero()`, `quad()`, `fishM()`, `crocM()`, `insect()`; `entGeo()` |
| **Behaviour** | Activity choice: graze, browse, drink, go, look, hunt, flee, forage, perch, feed, fish, cruise. Also predator avoidance, separation between animals, canopy clearance for flyers, and tree perching. | `chooseAct()`, `lifeTick()`, `CLS`, `HAB`, `STRICT` |
| **Animation** | Gait tied to distance travelled: diagonal walk with foot lift, gallop at speed, hopping, swimming undulation, wingbeat bob | inside `lifeTick()` |
| **Player** | Walk, swim, drone, climb and ride modes; real gravity; depth and pressure readout. Collisions with terrain, plants and animal body capsules. | main loop, `canGo()`, `collideAnimals()` |
| **Sky** | Shader sky dome with sun, Moon phases, stars, shooting stars, horizon landmarks and the impact plume. A 7-minute day–night cycle (5 minutes of day, 2 of night). | `dome`, `todTick()`, `metTick()` |
| **Clouds** | Drawn in the sky shader from noise; cover grows and darkens with the weather | `puffTick()` |
| **Water** | Shader with ripples, Fresnel reflection, sun glint, shoreline foam (from a height texture), a lava mode and an underwater view | `WU`, `foamUpd()` |
| **Shared material** | The terrain and animal material gets a day–night tint and underwater caustics via `onBeforeCompile` | `MAT`, `GU` |
| **Weather** | A random Markov cycle (clear, overcast, storm, clearing) with era-specific particles and lightning | `WS`, `wxSet()`, `wxNext()`, `wxTick()` |
| **Audio** | Web Audio synthesis: ambient layers, footsteps by surface, splashes, thunder, the biophony of each era, and animal calls | `SND`, `sfx()`, `CALLS`, `sndTick()` |
| **Learning layer** | XP, ranks, journal, daily mission, quizzes, "Which came first?", guided tour | `award()`, `jhtml()`, `QD`, `MA`, `tourTick()` |
| **Pictures** | Live Wikipedia summary images. A figure is removed if the picture fails to load. | `WIKI`, `WIKIE`, `wkFig()`, `wkLoad()` |
| **UI** | Time control and timeline picker, guide chip, arrival card, look-at label, info cards with size diagrams, lightbox, minimap, sunrise/sunset clock | `markTL()`, `tpOpen()`, `guideTick()`, `arrive()`, `lookAt()`, `showOrg()`, `scaleSVG()`, `drawMap()`, `clkTick()` |
| **Food chain** (`js/eco.js`) | Carcass stages (scavengers, era-specific decomposers, bones, regrowth), grazing patches, footprints and the event line. Cosmetic: it never changes saved progress. | `createEco()`, `ECO.carcassStep()`, `ECO.tick()` |
| **Plants** (`js/plants-info.js`) | Field notes and fossil records for examinable plants; picked along the view ray | `PLANTS`, `plantPick()`, `plantCard()` |
| **Sky light** | A tiny sky scene turned into a PMREM environment map every 2 s | `ENV`, `envTick()` |
| **Climbing** | Tree climbing (around the trunk) and riding large animals | `climbTry()`, `rideTry()`, `climbStep()` |

## Adding an organism

1. Write a model builder that returns parts:
   ```js
   [{v: voxelMap, t: 'b' | 'h' | 't' | 'l' | 'w', p: [pivot x, y, z], ph: phase}]
   ```
   Reuse `quad()`, `thero()`, `fishM()`, `crocM()` or `insect()` where you can.
2. Add an entry to `E` with these fields:
   - `n` (name), `a` (age), `i` (description), `m` (movement: `walk`, `swim`, `crawl`, `fly` or `static`)
   - `sp` (speed), `z` (size text), `h` (habitat text)
3. Add the supporting data:
   - `EV` (evidence and its strength) and `QD` (quiz question).
   - `MA` (first appearance in Ma, for the game) and `SZ` (length, height and silhouette type, for the size diagram).
   - `WIKI` (Wikipedia article title).
   - Optionally `HAB` (biomes), `CLS` (diet and prey) and `CALL` (sound).
4. Push its id into `P[era].an`.

Set the scale `s` with `autoS(id, realLengthInMetres)`.

The block model is converted to a smooth one automatically, so use the shape helpers (`ellf`, `tube`, `eb`) rather than writing blocks directly where you can: single blocks (`put`) become small rounded bumps.

## Debug hook

If `window.__EDBG` is defined before the page loads, the app passes it an object of internals (state, era loader, entities, terrain functions). The test scripts use this; it has no effect for normal users.

## Testing

The app was tested in headless Chrome (Playwright, software WebGL) with checks for:

- Era loading.
- Valid habitats for all animals.
- Collisions.
- Swimming and flying.
- Behaviour states.
- Picture loading online and offline.
- The tour.
- The quiz game.
- Script errors.

Real-device testing on phones and GPUs is still recommended.


## Landforms and speeds (2.0)

`LF` in js/app.js lists each era's large landforms (mountain range, plateau, valley, hills, plains, rift, seamounts, snowline, treeline) and `landform()` adds them to the height function `Hc0()` beyond a gentle area around the arrival point. `REAL` sets each animal's everyday speed (`E[id].sp`) and its top speed and stamina (`SPD`).
