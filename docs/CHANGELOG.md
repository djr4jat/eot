# Changelog

Earth Over Time has two editions. **1.x** (releases v1 to v23, the tags such as "(v22)" in older code comments) is the voxel edition, built from blocks. **2.0 "Living Worlds"** is the realistic edition, built in the steps below.

## 2.3 "Explore together"

- **Online play** (👥 Online): explore with other people in a public world, or in a private room by sharing a 6-character code. Other players appear as explorer figures with their avatar and name above them. You can send quick phrases ("👀 Look here!", "⚠️ Predator nearby!"…) and see when someone discovers a new organism, with how far away and in which direction they are.
- **Built to be safe for children**, enforced by the server:
  - **No typing anywhere.** Names are chosen from word lists, for example "Curious Trilobite 7".
  - **Chat is 10 fixed phrases** with fixed emoji.
  - **Room codes** cannot spell words.
  - **Anyone can be hidden** on your own screen, along with their messages.
- **Limits:** at most 100 people online at once and 20 in each era; the game refuses to travel into a full era while you are online.
- **8 avatars**, each with its own colour, hat and badge.
- **Free server:** a Cloudflare Worker (free plan). See `server/README.md` to put it online once; then set its address in `js/mp-config.js`.
- **Progress stays on each device;** only the name, avatar, era and position are shared.

## 2.2.3

- Fixed animal parts that floated free of the body. Every one of the 65 animal models is now checked by a script that finds mesh pieces not touching the body:
  - **Deinotherium:** the tusks hung in the air below the head. They now grow from the down-turned tip of the lower jaw and curve down and back, as in the fossils. It also has broad, flat elephant-like ears instead of small upright spikes, and no painted mouth line on the cheek (the trunk hides the mouth).
  - **Megaloceros (giant deer):** the palm of each antler floated above the head like a plate. The beam now runs into the palm, and the palm is tilted more upright.
  - **Ankylosaurus:** the rearmost back studs floated above the hips; they now follow the slope of the back.
  - Small fixes where thin tips were thinner than the mesh could show and broke off: butterfly antennae, Hallucigenia back spines, orthocone arms.
- Fixed animals walking straight up cliffs. Walking animals can no longer climb or descend ground steeper than about 40° (checked one body-step ahead on the smooth ground), and their bodies tilt at most about 20° on slopes, so none stand vertical against a cliff face.
- Fixed a dark rectangle around the campfire flames. The flames added light correctly, but also raised the picture's transparency value above 1, so the sky layer was subtracted there.

## 2.2.2

- Computers and laptops use the classic layout again: eon and era rows at the top, the status box, the notes panel with its picture, the title, and the six-button bar (Journal, Notes, Help, Tour, Sound, Photo). Phones and tablets keep the touch layout (one time control, guide, arrival card). Both layouts have every 2.2 feature: the name under the crosshair, the food-chain line, plants, climbing and binoculars.
- Fixed: fleeing and hunting animals could get stuck against water, steep ground or trees, frozen in a running pose. They now look for the nearest open direction, slow down when blocked, and give up the chase or escape if they stay stuck. Herds also spread out a little as they flee instead of piling up.
- Phones (portrait): the button bar sits above the 🔭 and Fly buttons instead of overlapping them.

## 2.2.1 (Windows app)

- Fixed: the Windows app opened a window that said "127.0.0.1 refused to connect". Edge hands its window to another process, so the launcher thought the window had closed and stopped serving. The page now checks in every 5 seconds and the launcher keeps running until about 3 minutes after the last window closes. It also writes a log file and shows a message if it cannot start.

## 2.2 "Living Worlds": easier to use, a living food chain, more accurate

**Easier on every device**
- One time control at the top: ◀ the era name and dates ▶. Tap the name (or press `Y`) for the **timeline**: Earth's whole history drawn to scale, then every era as a card with its dates, Earth-day clock time and how many living things you have found there. A strip of coloured ticks (ICS chart colours) shows where you are.
- A **guide** under the time control always says what to do next: how many living things you have found, the nearest new one with its distance and an arrow, "Era complete → travel on", and recall questions that are ready.
- An **arrival card** welcomes you to each era (dates, Earth-day clock, a short overview, your task) instead of a long notes panel opening by itself.
- Look at an animal or plant and its **name appears under the crosshair**; the crosshair turns gold when something can be examined. Tapping or clicking an animal anywhere on screen now examines it, with a little aim assist.
- Less on screen: the title, the status box and the "Nearby" box are gone (rank and XP live in the journal), the minimap is smaller, and the bottom bar has four buttons (Journal, Notes, Photo, ☰ Menu). Tour, sound and the timeline are in the menu.
- Phones: put your left thumb **anywhere** on the left side to move (the joystick appears under it), bigger labelled buttons (Fly, Jump, Examine, 🔭), and the toolbar moves out of the way in portrait.

**The food chain in action**
- A kill leaves a **carcass**. The predator feeds, other carnivores come to **scavenge**, then **decomposers** suited to the era break the body down (bacteria; fungi and mites from the Devonian; millipedes and early insects in the Carboniferous; flies and carrion beetles from the Triassic and Jurassic; worms and crustaceans on the sea floor). **Bones** are left, and **new plants grow** where the nutrients went back into the soil.
- Plant-eaters leave **cropped patches** that grow back, and land animals leave **footprints** you can follow (rain washes them out faster).
- A green line under the guide names what is happening near you, such as "Allosaurus caught a Stegosaurus. Energy passes from prey to predator".

**More to explore**
- **Plants can be examined**: 47 plants and plant-like sea-floor organisms each have what they are, when they lived, their place in the food chain and their **fossil record**. Your plant records are counted.
- **Biome notes** appear when you walk into a new habitat (coal swamp, mammoth steppe, savanna…).
- **Climb trees**: walk into a tall trunk and keep pushing forward. **Climb onto large animals**: press Jump next to one; it carries on with its day and ignores you.
- **Binoculars** (`B`, the 🔭 button, or hold the right mouse button) to watch animals from a distance.
- Flying animals land and rest much more: on branches, on the ground and on plants, not only at night.
- Animals open their mouths when they call (dinosaur "booms" stay closed-mouthed, as in birds and crocodiles that boom).
- Frogs call at night in the Jurassic and Cretaceous.

**Physics**
- Real gravity (9.81 m/s²) and a realistic standing jump of about 0.6 m.
- While swimming the screen shows your depth and the water pressure (P = 1 atm + ρgh, about +1 atmosphere per 10 m of sea water). You float up slowly when you stop swimming.

**Light and graphics**
- Sky light: the sky's colours are turned into a soft environment light every few seconds, so surfaces are lit from the whole sky and pick up its colour at dawn and dusk. Off on Low quality.
- Less haze close by (fog starts further away), softer shadow edges.
- Auto quality now changes resolution in small steps and raises it again when there is spare speed (dynamic resolution).

**Science fixes**
- Era dates updated to the ICS chart (v2024/12; the 2026/06 update changed only stage dates not shown here): Archean 4031, Ordovician 486.85, Devonian 419.62, Carboniferous 358.86, Triassic 251.902, Cretaceous 143.1 and Neogene 23.04 Ma.
- Dunkleosteus: about 3.4 m long, the largest about 4.1 m (Engelman 2023), not 6–10 m.
- Anomalocaris: about 38 cm long (older estimates up to 1 m), with a mouth ring of three large plates that probably sucked prey in.
- Ages: Coelophysis ~215–205 Ma, Stegosaurus ~155–150 Ma, Allosaurus ~155–147 Ma, Machairodus ~12.5–8.7 Ma; clearer wording for reindeer.
- Carboniferous oxygen: about 30% (was 30–35%).

**Files**
- New modules: `js/eco.js` (food chain, tracks, decomposers) and `js/plants-info.js` (plant field notes). Windows app: see `windows/`.
- Version 2.2.

## 2.1 "Living Worlds" with ray tracing

- New **Ray tracing** setting in the Help panel (on by default; the choice is saved in `eot-rt`). Browsers cannot reach ray-tracing hardware, so the game traces rays through the depth buffer (screen-space ray tracing), as most games do in real time:
  - **Ambient occlusion:** soft shading where surfaces meet and light from the sky is blocked: under ferns and bellies, at the foot of trees and rocks, in creases of the land.
  - **Contact shadows** (computers only): a short ray towards the sun adds the small shadows the shadow map is too coarse for, such as under feet, pebbles and leaves.
  - **Light shafts:** rays towards the sun check whether trees, hills or clouds hide it, so light glows through gaps when you look towards a low sun.
  - **Water reflections:** rays bounce off rivers, lakes and seas and pick up the banks, trees and animals they hit, rippling with the waves. Where a ray finds nothing it falls back to the sky reflection.
- Made to be easy on the eyes: no flickering noise (the effects use a fixed pattern that a blur removes, not random noise that changes every frame), gentle strengths, soft fades at screen edges and with distance, bright reflections clamped, light shafts only in the air in front of the scenery (the sky and sun are drawn exactly as before), and every effect fades in and out over about a second.
- Optimised: the effects run at half resolution. Computers use the full level; phones, and the Low and Medium presets, use a light level with fewer rays and no contact shadows. In Auto quality the game first drops to the light level and, if the frame rate is still low after the other savings, switches ray tracing off for that session.
- Version 2.1.

## 2.0.3

- At nightfall the people of the camp walk back to the camp and go into the tents and the mammoth-bone hut, and nobody stays outside. At sunrise they come out of the doors one by one and start the day.
- Every vertebrate's eyes now sit properly in the head instead of sinking under the skin: each eyeball is moved outwards along its gaze until it meets the skin. Eyeballs are meshed on their own fine grid, so even small eyes (Plateosaurus, Stegosaurus, Velociraptor) are round and show an iris, pupil and shine. Dinosaur eyes are a little larger.
- T. rex has a face: a bony brow and upper eyelid over each eye, a dark lip line with darker lips along the jaw, and nostrils at the tip of the snout.
- Eyelids blend into the head, so there are no more thin flaps above the eyes (reindeer, giraffe, Hipparion, hare). The brow ridge of small dinosaurs is no longer jagged, and Velociraptor's arm feathers are a slim vane along the forearm instead of a large oval.
- Insects, trilobites, sea scorpions, Anomalocaris and Opabinia keep dark compound eyes, without a pupil, as in life.

## 2.0.2

- Photos carry the address rajat-ed.github.io/eot2/ in the bottom-right corner.
- Altitude zones: every land animal and plant lives within a height range above sea level. Swamp trees (Lepidodendron, Sigillaria, Calamites), horsetails and reeds grow at the water's edge; palms, tree ferns and cycads in warm lowlands; Cordaites, Walchia, Araucaria and spruce climb the slopes; dwarf shrubs grow highest. Frogs and Eryops stay near water, the big grazers (mammoths, rhinos, Triceratops, sauropods, giraffes) keep to plains and valley floors, and wolves, reindeer, hares and cave bears range high up the mountains. The heights are scaled to the game's mountains (the tallest are about 170 m).

## 2.0.1

- People sleep lying flat on their backs on the hides round the fire, feet towards the hearth, legs straight.
- A day now lasts 5 minutes and a night 2 minutes (it was 3 and 3). The sunset and sunrise countdowns, the time-of-day labels and the dawn chorus follow the new timing.

## 2.0 "Living Worlds": the realistic edition

### Step 8: real speeds, landforms and the new name

- Every animal moves at its real everyday speed and sprints at its real top speed for as long as it really can: for example a wolf trots at about 2 m/s and runs at 16 m/s, a reindeer reaches 22 m/s, a mammoth about 6.7 m/s (like an elephant), T. rex walks at about 1.3 m/s and at most reaches a fast walk of about 5.5 m/s, and Megalodon cruises at 1.4 m/s. Extinct animals use published biomechanical estimates or living relatives (see docs/SCIENCE.md).
- Landscapes have large landforms that fit each era, beyond a gentle area around the arrival point:
  - Hadean: rugged volcanic ridges among craters and lava.
  - Archean to Devonian seas: seamounts and submarine canyons on the sea floor.
  - Carboniferous: a flat coal-swamp lowland with uplands in the distance.
  - Triassic: red-bed plateaus and mesas with escarpments, and dry valleys.
  - Jurassic: river valleys and floodplains with a mountain range beyond.
  - Cretaceous: a wide coastal plain with a distant range.
  - Paleogene: forested hill country cut by valleys.
  - Neogene: savanna plains, rift-valley escarpments and uplands.
  - Quaternary: high mountains with snow above the snowline, U-shaped glacial valleys and moraine ridges.
- Bare rock on high ground, a snowline in the Ice Age, and a treeline above which no trees grow.
- The realistic edition is named Earth Over Time 2 "Living Worlds" (version 2.0).

### Step 7: natural hunting, and wild animals keep away from people

- Wild animals do not appear within about 38 m of the Homo sapiens camp and do not wander into it; animals already there when the camp is set up move away.
- Predators choose the easiest target, as living hunters do: a young animal, an old or weak one, a wounded or tired one, or one that has strayed from its herd. A lone hunter leaves healthy adults in the middle of a herd alone.
- Pack hunters (wolves) chase a herd and switch to whichever animal falls behind, as wolves do when they test a herd.
- About one in seven herd animals is old or weak: it runs slower, tires sooner, trails behind the herd and is easier to bring down. The field guide labels it "old or weak".
- Big herbivores standing together defend each other, so an attack on one of them in a tight group is more likely to fail.

### Step 6: faces, and a home for Homo sapiens

- Eyes have an iris, a pupil and a wet shine. Pupil shapes follow the animal: round for cats, dogs, bears, dinosaurs and birds, vertical slits for crocodilians, horizontal bars for horses, deer, giraffes and frogs. Each species has its own iris colour (amber for wolves and lions, dark brown for hoofed animals, gold for fish and pike).
- Upper eyelids give animals an alert look. Predators look forwards; prey animals look out to the sides.
- Faces show a mouth line and lips, nostrils, a paler or darker muzzle and chin, eye rings and the inside of the ears, painted as soft gradients.
- People's heads are built at finer detail: eye sockets, eyes with whites, eyelids, brow, nose and nostrils, lips, cheekbones, chin, ears and a hairline. Australopithecus has a low brow ridge, a forward-jutting jaw and a flat nose.
- Allosaurus has its horns over the eyes. Crocodiles and the phytosaur show a row of teeth along the jaw.
- The Quaternary scene has a hunter-gatherer camp: two hide tents on wooden poles, a hut framed with mammoth bones and tusks (as at Mezhyrich, Ukraine, about 15,000 years ago), a stone-ringed hearth with a fire, smoke, a drying rack, spears and flint flakes.
- The Homo sapiens band now lives at the camp: by day they forage, hunt and make tools within about 45 m of it; in the evening they come back and sit by the fire or make tools; at night they sleep, some inside the shelters and some lying on hides round the hearth. The fire lights the camp at night. Walking into the camp shows a short note about Ice Age camps.

### Step 5: realistic animals, batch B (every remaining animal)

- The other 36 animals are rebuilt from anatomy too, so all 63 animals now are (the stromatolite mound stays as it was):
  - Fish and sharks: Dunkleosteus with its head armour and jaw plates, Cladoselache, Megalodon, Xenacanthus with its head spine, Knightia, northern pike, Ceratodus lungfish, armoured ostracoderm.
  - Sea reptiles and whales: ichthyosaur, mosasaur, Basilosaurus. Endoceras with its long banded shell and arms.
  - Crocodilians and early four-legged animals: Nile-type crocodile, Deinosuchus and the phytosaur with rows of back armour, Dimetrodon with its spined sail, Eryops, Tiktaalik with fin-limbs, a frog and a freshwater turtle.
  - Flyers: a songbird-sized bird, Archaeopteryx with clawed wings and a feathered bony tail, Pteranodon with its crest and skin wings, Rhamphorhynchus with its tail vane.
  - Arthropods and Cambrian animals: trilobite, eurypterid, Arthropleura, beetle, bee, butterfly, dragonfly, Meganeura, Anomalocaris, Opabinia (five eyes), Hallucigenia.
- Fins, wings, flaps and insect legs are animated as before: tails sweep, paired fins and flippers paddle, wings flap and fold, six-legged walkers walk.
- Fins, wings and skin membranes are meshed at finer detail so they stay in one piece.
- Sizes match the previous models.

### Step 4: realistic animals, batch A (large land animals)

- 27 land animals are rebuilt from anatomy instead of converted from block models: wolf, cave lion, Machairodus, cave bear, reindeer, Megaloceros, Hipparion, Eohippus, giraffe, woolly mammoth, Deinotherium, woolly rhino, Uintatherium, hare, cynodont, Homo sapiens, Australopithecus, Allosaurus, Coelophysis, Velociraptor, Plateosaurus, Parasaurolophus, Gastornis, Stegosaurus, Ankylosaurus, Triceratops and Brachiosaurus.
- Each is described in metres from published skeletal proportions: legs bend at real joints (shoulder, elbow, wrist, fetlock; hip, knee, hock), skulls have a braincase, muzzle, jaw, cheeks, eyes and ears, and the back line, chest, belly tuck and tail follow the animal's real build.
- Antlers, horns, tusks, plates, frills and ears are shaped separately at finer detail, so they no longer break up: reindeer antlers with brow tines, the giant deer's broad palms, Stegosaurus plates seated along the spine, the Triceratops frill and horns.
- Colour markings stay sharp (giraffe patches, sabre-tooth spots, pale throats and bellies). Fur and scale texture fade out with distance instead of flickering.
- Sizes match the previous models, so herds, hunting, collisions and the field journal behave as before. On phones the animals are built with fewer triangles.
- Fish, sea reptiles, whales, crocodilians, amphibians, pterosaurs, birds, insects and Cambrian animals still use the automatic conversion; they are the next batch.

### Step 3: smooth animals

- All 64 organisms are now smooth animals instead of block models. Each keeps its proportions, colours and patterns, and is built from the same shapes as before, so the science (sizes, features such as plates, frills, crests, tusks and antlers) is unchanged.
- Bodies bend at the joints: knees flex as animals walk and run, tails curve, heads turn and wings fold when birds and pterosaurs perch.
- Skin depends on the group: scales for reptiles and dinosaurs, fur for mammals, feathers for birds and feathered dinosaurs, glossy shells for arthropods, smooth wet skin for amphibians and whales, fine scales for fish.
- Animals cast real shadows. Each animal is now one mesh instead of several, which makes drawing faster.
- Behaviour, hunting, herds, calls, the field journal and saved progress are unchanged.

### Step 2: plants

- Every plant is now a 3D model instead of blocks: Lepidodendron and Sigillaria with their leaf tufts, Calamites with whorled branches, Cordaites, Sanfordiacaulis, Walchia, Glossopteris, Archaeopteris, Prototaxites, Dicroidium, cycads and bennettitaleans, ginkgo, araucarians, redwoods, magnolias, palms, acacias, broadleaf trees, birch, spruce, kelp, corals, sponges, crinoids, Charnia fronds, stromatolite mounds and boulders.
- Bark shows the right surface for each group (diamond leaf cushions on Lepidodendron, ribbed Sigillaria, jointed Calamites, armoured cycad trunks, white birch).
- Ground plants are repainted at high resolution and sway in the wind; mosses, mats and lily pads lie flat on the ground.
- Trees sway more in storms, cast shadows and let light through their leaves when the sun is behind them.
- Plant positions, collisions and perching are unchanged.

### Step 1: terrain, light, sky and water

- Smooth terrain replaces the block ground. The landforms are the same (craters, maars, rifts, mesas, kettle lakes); the ground blends turf, soil, rock, sand, snow, lava, mud and reef, with rock on steep slopes.
- Real lighting: sun and Moon light with shadows near the player, sky light, and tone mapping. Night stays readable.
- New sky shading with drifting clouds; stars, Moon phases, comets and horizon landmarks are kept.
- New water: depth colour, see-through shallows, sky reflections, sun glitter and shoreline foam.
- View distance is longer (up to about 360 m on High).
- T. rex is the first smooth, code-built animal, with bending knees, a curving neck and a following tail. Other animals and the plants are still voxel models for now.
- The app is now a small folder of files with Three.js 0.187 bundled, instead of one file loading Three.js from a CDN.
- Saved progress and settings carry over unchanged.

## 1.x: the voxel edition

### v12: in-world clouds

- Clouds are now blocky voxel clouds that match the landscape. They have shaded tops, sides and undersides, and fade into the distant sky.
- Animals no longer sleep: they stay active day and night.
- The keyboard-controls line on the start page was removed (it is still in Help).

### v11: natural movement and gentler land

- Minecraft-style wandering (walk to a spot, look around, choose again) and turning on the spot.
- Gaits: diagonal walk with foot lift, gallop at speed, hopping for frogs and hares, swimming undulation, wingbeat bob.
- Animals no longer overlap. Flyers keep above tree canopies, and birds and pterosaurs perch in trees.
- Plant-eaters avoid predators that could hunt them.
- Gentler terrain, with cliffs only in places and gradual slopes and beaches into lakes and seas.
- Sunrise/sunset countdown clock, shooting stars, and fireflies from the Cretaceous on.
- New: frog, freshwater turtle, mountain hare.

### v10: biomes and live pictures

- Biomes for every era (wetland, woodland, dry upland, highlands, lake, river, coast, sea, reef), each with its own plants.
- New plants: kelp, seagrass, rudist reefs, reeds, *Glossopteris*.
- 13 new species, including lake and sea specialists. Mosasaur, ichthyosaur and basilosaurus now live in the sea biome.
- Pictures load live from Wikipedia, or are not shown at all. The "Image unavailable" box was removed.

### v9: living world

- Animals have activities and ignore the player.
- Player collisions with animals and plants (a plant-placement mismatch was fixed).
- 19 new species, mountain ranges, badlands and lakes.
- Random weather, a 3 + 3 minute day–night cycle with Moon phases, and animal calls.
- Cleaner organism cards.

### v8: presentation

- Shader water, a day cycle, horizon landmarks, the end-Cretaceous impact simulation, size diagrams, a lightbox, the guided tour, and accessibility options.

### v7: movement and sound

- Swimming, the survey drone and procedural sound design.

### v6: two-row navigation

- Eon/Era navigation following the Nepal CDC textbook, Textbook vs. ICS dates, Nepal connection tabs, and the "Which came first?" game.
