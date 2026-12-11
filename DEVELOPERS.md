# Silver Rush developer walkthrough

This is a living guide. Each checkpoint adds the reason for the change, a small experiment you can try, and a way to tell whether it worked. You do not need to write the boilerplate from scratch.

## Live playtest build

`vercel.json` is the deployment contract. Vercel gets the source from GitHub, uses Node 24, installs locked dependencies with `npm ci`, and runs `npm run build`. Vite produces the site in `dist/`, and the staging script also makes a standalone HTML file in the repo root for local use. The live playtest serves only `dist/`. The Angry Chicken favicon lives in `public/favicon.svg`: Vite copies it into `dist/` and the standalone build embeds the same SVG so it needs no separate file.

To reproduce a deployment locally, run `npm ci`, `npm run build`, then `npm run preview`. Open the preview, look for **Build your adventure**, and apply a new outfit and mining rule. If a build looks old, compare the deployment's Git commit and open the deployment's exact URL before changing code.

## Checkpoint 12: Choose your terrain

In **The Silver Hunt → Your world**, pick Woodland, Snowy Mountain, or Beach. Each has four seeded route families. The lantern keeps its fixed Woodland map because its props and clues are placed against that layout.

| From the workshop to the game | What to follow |
| --- | --- |
| Change the dropdown | `src/main.js` keeps a classic draft terrain. `paintMap()` draws the matching routes and colors from the world plan. Switching to the lantern shows Woodland without erasing your classic choice. |
| Start or reroll | `src/terrain.js` defines names, routes, materials, and the Beach's land edge. `makePlan()` in `src/world.js` keeps the same seed-based generation, with a route family from the chosen terrain. The ore, spawn, path, and blockers must all fit those bounds. |
| Walk through the scene | `src/view.js` draws snow-capped pines and rock formations or palms and wave lines. The wave animation is decorative: `src/sim.js` clamps the player to the beach side of the coastline. No swimming, ice physics, or slopes were added. |
| Edit, resume or replay | `begin()` stores the applied terrain in the current plan. Replaying reuses that plan's terrain and seed; resuming doesn't apply the workshop draft. |

**Try this:** Start on Snowy Mountain, open **Edit adventure**, and select Beach. Resume first to see the same snowy route. Then go back and start a new run to see the shoreline. Look in `tests/terrain.test.js` for the reachability checks: a different map should still let you walk to every deposit.

## Checkpoint 11: Floating hearts

Shooing a critter still ends in a cartoon puff. After the puff, a pickup bobs where the critter was. A chicken or goose leaves half a heart; a pig, bear, or raccoon leaves a full one.

| Follow the change | What owns it |
| --- | --- |
| Set a critter's reward | `src/animals.js`: the `heart` field is separate from the animal's hit points. |
| Land the last shoo hit | `src/sim.js`: the transition to zero animal HP makes one pickup, keyed by that animal's ID. The pickup waits briefly for the puff, then stays in the run even if its section unloads. |
| Walk over a heart | `step()` checks proximity, leaves it alone at full health, and heals up to three hearts before deleting it. A bump still costs one heart; half a heart can be lost to a bump and sends the hero to the Trailhead. Replay starts with an empty pickup map. |
| See and hear the result | `src/view.js` draws full and half sprites with reusable art and a bobbing motion. `src/main.js` fills each HUD icon and reports the exact health to assistive technology. A separate one-tick healing event triggers a short chime without replacing shoo or mine sounds. |

**Try this:** Start a hunt with one Angry Chicken. Let it bump you once, then shoo it and walk onto the pickup. The HUD should show two full hearts and one half. Replay restores three hearts and clears the old pickup.

## Checkpoint 10: Dense critter mixes and faster mining

In **Your rules**, set each animal count from 0 to 10 and select 1, 3, 5, or 10 silver per swing. Defaults are unchanged. The two controls travel through the same workshop draft but change different parts of a new run:

| Follow the change | What the code does |
| --- | --- |
| Submit the form | `index.html` exposes the choices; `draftRules()` in `src/main.js` passes numbers to `adventureRules()`. `src/rules.js` clamps whole animal counts and accepts only the four listed yields. |
| Generate the critters | `generateSection()` in `src/world.js` keeps the first three authored slots per animal. `bonusHomes()` uses a separate seeded grid, skips trees, boulders, paths and the story nest, then selects the extra homes before filtering by the chosen counts. A bigger mix doesn't change the map or shift existing homes. The Trailhead stays empty. |
| Swing the pickaxe | `makePlan()` gives the trail-side ridge boulder enough silver for the selected yield, without moving it or changing smaller deposits. `step()` in `src/sim.js` still mines the lower of the yield and what's left. The classic goal stays ten; the lantern still needs four. |
| Edit, resume or replay | `begin()` passes the rules to world generation and snapshots them for the simulation. A paused run won't be affected by draft edits. Replay keeps its applied rules. |

**Try this:** Choose The Silver Hunt, set ten chickens and the other animals to zero, and pick **Up to 10 silver**. One successful swing at the trail-side Silver Ridge boulder can finish the hunt. Mine a smaller boulder first and compare the amount it actually gives you.

## Checkpoint 09: Light the Lost Lantern

Play **Light the Lost Lantern** from the workshop. Choose a broken lantern post or footprints as the clue. Find the lens in Midwood, gather at least four silver, then use the beacon on Silver Ridge. Finishing opens **Remix adventure**. **The Silver Hunt** is still in the adventure picker and still supports rerolls.

| Follow the code | What to look for |
| --- | --- |
| `src/mission.js`: `adventureChoice()`, `lanternMission()` | The workshop describes the next run. The story uses the stable Fern Switchbacks seed. The lens shares the clear approach to Midwood's hidden boulder; the beacon sits at the end of the trail. The clue changes, not the destination. |
| `src/main.js`: `begin()`, `syncSections()`, `frame()` | Play snapshots the mission and rules. The streamer still loads nearby sections as needed; `storySection()` moves an enabled goose without changing the requested count. The action button picks up or lights the nearby story object before falling back to the equipped tool. |
| `src/mission.js`: `useStory()` | This is the rule you can test without graphics: proximity, lens, four silver, then light the beacon once. A premature interaction tells you what's missing. Progress stays in the run when you edit and resume, but resets when you start over. Silver still goes to the wardrobe. |
| `src/mission-view.js` and `src/sound.js` | The clue, lens, and beacon are built from small reusable meshes. When `lanternLit` flips, the view warms a point light and expands a gold ring; a short success sound plays once. Replaying disposes the old scene parts. |

**Try this:** Turn critters off and play with the signpost. After finishing, choose **Remix adventure**, switch to tracks, and hand over the controls. The replay starts unlit without erasing the wardrobe. In `tests/mission.test.js`, find the checks that prevent lighting with only one of the two required parts.

**Still to learn:** Which clue does a child notice without prompting? Does seeing the dark beacon at the start help them understand where they're going? Keep those questions separate from whether the rules pass automated tests.

## Checkpoint 08: Wild Woodland

Try **Reroll map** a few times in the workshop. Every press changes trail family, not just the tree placement. The preview redraws the route and clearings, but does not mark hidden silver.

1. **A route is more than a seed.** `LAYOUTS` in `src/world.js` provides four silhouettes and palettes. `makePlan()` adds seeded jitter, and `trailX()` blends the anchors with a bend whose slope is zero at both ends. That lets sections meet without a seam or a kink. `nextMapSeed()` guarantees a different route family when you reroll.
2. **A hunt still contains ten silver.** `oreSite()` places one boulder near the trail and one in a grove in each of Midwood and Silver Ridge. Stashes can move between sides and between early and late positions. Candidate sites must stay clear of the trail, critter homes, and the bright glades. `groveAt()` reserves nearby trees, and `generateSection()` keeps a walkable approach free of blockers. The exact same plan drives Replay.
3. **Plan first, stream later.** `paintMap()` draws only the trail and glades from the plan. `createStreamer()` still adds and removes nearby 3D sections as you walk. In `src/view.js`, the selected palette changes ground, foliage, and clearings; the trail ribbon widens side-to-side to stay readable through steep bends.
4. **Actions make sounds, not button presses.** `step()` emits a one-tick effect for successful mining or shooing. The game counts actual distance moved for foot shuffles, so pushing against a tree does not keep making footsteps. `src/sound.js` makes the clink, rustle, and poof from short synth envelopes; it only starts audio after a user gesture. The mute preference is local and no music is played.

**Try this:** Follow the trail into Midwood, then take a detour among the trees. Mine a hidden boulder and hear the clink; toggle **Sound effects** and mine again. Replaying the run keeps its layout, while rerolling changes the draft only until you start a new run.

## Checkpoint 07: Silver Wardrobe

Mine a little silver, open **Edit adventure → Wardrobe** and unlock **Sunrise** for 3 silver. It is selected in the hero preview. Start a new hunt to wear it; resuming or replaying the paused hunt keeps that hunt’s original outfit.

1. **One swing, two numbers.** In `src/main.js`, compare `run.silver` before and after `step()`. Only the positive difference goes into the Wardrobe balance. The same two silver from a small boulder still counts toward the ten-silver goal. Replaying starts a new ore ledger but does not reset the wallet.
2. **Catalog and wallet.** In `src/wardrobe.js`, each option lives in one of four slots. Each picker lists even locked items, with their prices and a native disabled state. `pickerOptions()` turns ownership into a label and enabled/disabled state; `normalizeLook()` still prevents locked items from being applied. `unlockItem()` checks ownership and balance before spending, and selects the unlocked item only in its slot. Starter looks never cost silver.
3. **Preview versus play.** `src/wardrobe-ui.js` updates the SVG and saves the selected look. `draftRules()` copies that look into a new run. `lookColors()` keeps the preview swatches and the Three.js materials in sync. `makeHero()` switches between the hat models and adds pockets and trim for the Trail Vest. None of the looks changes gameplay.
4. **Save boundary.** The browser stores only the balance, unlocks, and chosen look, under `silver-rush-wardrobe-v1`. This is local to the browser and site, not a login, a cloud save, or a mid-hunt save. If storage is blocked, changes still work for the current page visit.

**Try this:** Mine a two-silver boulder with **Up to 3 silver**. You should see two silver both in the hunt and in the Wardrobe. Replay, mine it again, then unlock Sunrise. The wallet drops from four to one while the current hunt still shows two. Reload: the dye and one unspent silver are still in the workshop.

### Reading the upgrade icons

The shop uses garment silhouettes, not color dots. In `src/wardrobe-ui.js`, `shopIcon()` copies the current look, applies just the upgrade being shown, and calls the same `lookColors()` used by the hero preview. That lets a hat dye preview on the current hat shape and a clothing dye preview on the current jacket or vest. It never changes the player's real look or wallet. Selecting a different style redraws the shop icons; purchasing still goes through `unlockItem()`. The SVGs are decorative because each row already names the upgrade, category, and price.

## Checkpoint 06: Adventure Workshop

The game opens in **Build your adventure**. The form has practical defaults so a family can press **Play adventure** without tuning anything. The map card previews the trail rather than trying to render an entire level.

| Follow the flow | Where to look | What happens |
| --- | --- | --- |
| Change the hat, coat, counts, or yield | `index.html`, `src/main.js`: `draftRules()` | The form is the editable draft. Changing it alone never touches the active run. |
| Press **Reroll map** | `src/main.js`: `paintMap()`, `src/world.js`: `trailX()` | Only the draft seed changes. The little SVG samples the same route that the world generator follows, without generating terrain or needing WebGL. |
| Press **Play adventure** or **Start new run** | `src/main.js`: `begin()`, `src/sim.js`: `startRun()` | The draft seed and validated rules become a fresh run. WebGL initializes on first play, so opening the editor doesn't start the game. |
| Press **Edit adventure** then **Resume current run** | `src/main.js`: `showSetup()` and `showGame()`; `src/input.js`: `setEnabled()` | The game loop stops and held inputs clear. Resume keeps the run's place, mined silver, and rules; it does not submit the form. |
| Press **Replay** in the hunt | `src/main.js`: `begin(plan.seed, run.rules)` | Replay resets progress using the active map and rules, even if the editor holds a different draft. |

**Try this:** Launch with up to three silver per swing, then edit the draft and reroll the map. Resume first and check that the in-game seed and yield are unchanged. Go back into the editor and start a new run. The new values should take effect and the score should be zero. This separation is also a starting point for saving adventures later.

## Checkpoint 05: Critter Mix

In the workshop, open **Your rules → Critters per level**. Originally this checkpoint offered 0–3 per animal; Checkpoint 10 raises the limit to 10. All zeros leave the seeded trail and silver intact but remove every animal. **Replay** restores the applied mix; **Reroll map** changes only the draft map.

1. In `src/main.js`, `draftRules()` reads the five form fields. The `critterCounts()` boundary in `src/rules.js` limits counts to whole numbers from zero to the current maximum and ignores unfamiliar types. Zero is intentional, not a missing value.
2. In `src/world.js`, follow `CRITTER_HOMES` to `generateSection()`. Each animal has three reserved home slots split across Midwood and Silver Ridge. The seed determines the trail and therefore the world positions of those homes. Turning slots on or off never moves trees or ore, because every reserved home is clear even when empty.
3. `src/animals.js` contains the new stats and labels. `animalModel()` in `src/view.js` builds the goose's long neck and the raccoon's face mask and striped tail. Both still use the same cartoon shoo effect and safe Trailhead boundary.

**Try this:** In `tests/critter-mix.test.js`, find the test comparing peaceful and full levels. Predict what would change if trees were cleared only for enabled homes. The equality assertion protects the promise that the family can change just one rule and compare results on the same world.

## Checkpoint 04: Woodland Critters

Start with the pickaxe in slot 1. In Midwood, switch to the toy sword with **2**, get close to Angry Chicken, then tap **E**. It runs away instead of leaving a body. Switch back with **1** to mine. Grumpy Pig takes two swings; Hungry Bear takes three. The Trailhead is safe even if you lead an animal toward it.

| Follow the action | File | What owns the behavior |
| --- | --- | --- |
| Press 1 or 2, or click a slot | `src/input.js`, `src/main.js` | Both set the same equipped tool; `aria-pressed` shows the active slot. |
| Swing the tool | `src/sim.js`: `step()` | The action branches on equipment. The sword looks for a nearby animal; only the pickaxe can award silver. |
| Enter a new section | `src/world.js`, `src/animals.js`: `loadAnimals()` | The seed places the animals. The run keeps each animal's state under a stable ID, so returning doesn't revive one you shooed away. |
| An animal spots you or bumps you | `src/animals.js`: `updateAnimals()` | Each animal has a notice radius and speed, and won't stray far from home. Only one bump can count during a short protection window. The last heart sends you to spawn without touching your silver. |
| See a tool or a creature | `src/view.js` | Models, hearts, short animations and a puff display the outcome; they don't decide it. |

**Try this:** Change Angry Chicken's notice radius in `ANIMALS` and predict how close you must get before it follows. Then run `npm test`. The safe Trailhead test should still pass because the boundary check is independent of the notice radius. Replay starts a fresh hunt with all animals, hearts, and ore restored.

## Checkpoint 03: Create and Play

**Try the loop:** In the workshop, choose a new hat and outfit, and compare them in the small preview. Pick **Up to 3 silver**, then start a new run. Find the same first boulder you used at one silver per swing. It only starts with two silver, so the new setting empties it in one swing and adds exactly two. A three-silver boulder at Silver Ridge awards all three at once.

| Follow the action | File and symbol | Why it lives here |
| --- | --- | --- |
| Change a select box | `index.html`, `src/main.js`: `paintDraft()` | The form holds draft choices. The SVG preview shows them without changing a hunt in progress. |
| Apply your recipe | `src/rules.js`: `adventureRules()` | The UI sends input; the rules boundary accepts only supported values and returns a frozen object. |
| Start a fresh hunt | `src/main.js`: `begin()`, `src/sim.js`: `startRun()` | The run snapshots its rules. Applying a draft resets mined state on the same map. Replay uses applied rules, not draft edits; Reroll map changes only the draft seed. |
| See the new explorer | `src/view.js`: `dressHero()` | Swaps visible hat meshes and changes only the hero's copied coat material. Nothing about appearance changes collision or scoring. |
| Mine silver | `src/sim.js`: `step()` | A valid swing awards the lesser of the selected yield and the node's remaining silver. Both the award and deduction use that same value. |

**Developer experiment:** In `tests/rules.test.js`, trace the test that awards two from a small node and three from a big one. Predict what would happen if `step()` added `silverPerSwing` to the score directly. Run the test, try the change, then revert it. The cap is what prevents a family from creating silver that wasn't in the map.

The editor is ordinary HTML now; there is no save-to-disk project file or native installer yet. Don't add public sharing or account setup just to try a different recipe.

## Checkpoint 02: Generated Woodland

**Play first:** open `Silver-Rush-02-Generated-Woodland.html`. You start with one section nearby, and the bottom line shows the seed and loaded section count. Follow the trail, mine one silver, walk back to the Trailhead, and return. The node still has one less silver. **Replay** keeps that seed and starts a fresh run. **Regenerate** rolls a new one. The three areas together contain four nodes and ten silver. No enemies, editor, saved projects, or desktop wrapper yet.

### Follow one section from plan to screen

1. **`makePlan()` in `src/world.js` only makes a plan.** It stores the seed, the 56 × 42 bounds, the trail anchors between sections, and silver budgets of zero, four, and six. There are no trees or meshes in the plan. The budget reserves enough material to complete this prototype's goal before a section exists.
2. **`generateSection(plan, i)` makes one section.** Give it the same seed and index and its local random number stream starts in the same state. Visiting section 2 first does not consume the randomness section 1 needs. One endpoint is the next section's starting point. Both sides also flatten their slopes at that seam, so even independently rendered trail ribbons meet cleanly. Trees stay clear of the path and the mineable approach to each node.
3. **`createStreamer()` works out which sections should exist nearby.** The hero's z position selects a strip plus anything inside the preload distance. The result has two change lists, `added` and `removed`. That lets the renderer create and tear down only changed pieces. The safety margin in `LOOK_AHEAD` covers what the chase camera can see plus a bit of movement; this is different from the map size.
4. **`syncSections()` in `src/main.js` wires those pieces together.** It hands the change lists to `src/view.js` and refreshes the active trees and boulders used by collision. The view makes one group per section and disposes owned geometry and instances on removal, leaving shared materials and meshes reusable. No mesh decides how much silver a player owns.
5. **`remainingAt()` in `src/sim.js` reads the run's mined-state ledger.** A boulder gets a stable key such as `1:0` (section 1, first node). Its full amount comes from the generator; its remaining amount after a swing comes from the ledger. If its section leaves memory, that key and mined amount don't. When the same section is rebuilt, the mesh reads the remaining amount and doesn't magically grow crystals back.
6. **`begin(seed)` is shared by Replay and Regenerate.** Both clear the mining ledger and active map, snap the camera to spawn, and load the starting section. Replay gives it the current seed. Regenerate supplies a different seed. The default seed is fixed on page reload for repeatable testing; this isn't save-to-disk support yet.

### Try it as a developer

- Change `DEFAULT_SEED` in `src/world.js`, refresh twice, and predict what should change and what should match. The trail and trees should differ from the old seed; both refreshes should match each other. The goal still has ten silver.
- Read the preload test in `tests/woodland.test.js`. If you shrink `LOOK_AHEAD` too far, the test fails before a player sees an unfinished horizon. Observe what stays the same: movement and the size of the world.
- In `tests/sim.test.js`, find the check that finishes the hunt from all four nodes. In `tests/woodland.test.js`, follow the check that removes and rebuilds a mined section. They test separate promises: enough silver exists, and the same silver cannot be farmed by walking away.

**What's next:** expose a few decisions in the creator UI, starting with appearance and mining yield. Keep enemies out until creating, replaying, and comparing two rules feels clear.

> The earlier walkthroughs below refer to their original checkpoint archives. File names still match, but older symbols like `CLEARING` and `canMine()` have been replaced in Checkpoint 02.

## Checkpoint 01B: Woodland Trail

The initial clearing fit in one screen. George wanted to discover terrain beyond the edge of the camera, so the prototype now starts at a **Trailhead**, winds through **Midwood**, and ends at **Silver Ridge**. The art, controls, and three-hit boulder work the same way. Generation is still a separate checkpoint.

### Read the change in this order

1. **Open `src/world.js` first.** The boundaries now span **56 × 42 world units**; the previous clearing was about 16 × 11. The trail, trees, decorative stones, and ore are still authored data. The hero starts at `(-11, 14)` and the ore sits at `(8, -14)`. Increasing bounds without placing landmarks would make the hike bigger but not more interesting. Watch how the trail uses the clear gaps between groups of trees.
2. **Compare `framing()` and `follow()` in `src/camera.js`.** The old camera followed only a fraction of the hero's position, because it also tried to hold the whole board in view. The new camera chases the full position while its viewing window stays about the same size. On a 16:9 display the visible width is about 20 units, well short of the map's 56. The `1.1`-unit z offset gives a little room in front of the explorer along the trail. The exponential blend eases the chase in a way that stays consistent across frame rates. A reset deliberately snaps to the starting point.
3. **See how `src/view.js` uses the result.** Its fixed-angle orthographic camera receives the focus and looks toward it. The light and its shadow region follow that same focus, so shadows work at the far end of the woods. The renderer groups repeated tree parts in `InstancedMesh` batches: one geometry and material can be drawn many times at different transforms. The level has more trees, but it doesn't need a separate draw call for every treetop.
4. **Follow the rules through `src/sim.js`.** It didn't need a new movement algorithm. The same collision checks read the new bounds and tree positions. `src/main.js` updates the district label from the hero's z position, but the label never changes mining or collision rules.

**Try this:** Change the first `5.75` in `framing()` to `8`. Predict what happens to the explorer's on-screen size and to how much forest fits around them. Run the prototype and compare. Restore the original, then try changing `8*dt` to `3*dt` in `follow()`. The camera should feel looser, without making the explorer smaller. These are two independent controls: zoom and follow speed.

**Verify:** Open the standalone HTML. Check that the boulder is not visible from the Trailhead. Follow the tan route north, turn right through Midwood, then head north again. The boulder should come into view at Silver Ridge, yield three silver as before, and reset back to the Trailhead. `tests/woodland.test.js` checks camera scale, follow behavior, and a walkable simulation route through all three districts.

## Checkpoint 01: The Woodland Clearing (original walkthrough)

**What you can do:** Walk a tiny explorer around a hand-placed clearing, approach a marked boulder, mine three silver, and reset. The actual **Silver Hunt** comes later: generated terrain, an editor, and a goal of 10 silver. This boulder is a test instrument for controls and feedback, not the final adventure.

### 1. Start with the game open

Open the prebuilt HTML or run the project as shown in [README.md](README.md). Try to mine before moving. The prompt should tell you to get closer without giving you points. Follow the path to the blue-white crystals. When the proximity prompt changes, tap **E** three times with a brief space between taps. The crystals disappear one by one and the counter reaches three. Reset and make sure the silver and the explorer return to their original state.

### 2. Walk the code in play order

| Open this file | Look for | Why it's separate |
| --- | --- | --- |
| `index.html` and `src/style.css` | Canvas container, score, status, reset, and touch buttons | The instructions and controls are real HTML. They don't get painted into the 3D canvas, so focus, layout, and live text work like a webpage. |
| `src/main.js` | `createView()`, `createInput()`, then `frame()` | The entry point wires the rest together. It doesn't decide how much silver a rock contains or what a tree looks like. |
| `src/input.js` | `createInput()` and `sample()` | Converts keys and touch controls into the same tiny input object. The rules don't know which device the player used. |
| `src/world.js` | `CLEARING` and `obstacles()` | Stores the authored level as data: bounds, spawn, ore, trees, and the trail. The same tree and ore coordinates feed the rules and the 3D view. A later generator can return this shape. |
| `src/sim.js` | `startRun()`, `moveLeg()`, `canMine()`, `step()` | Owns the rules. Node can test it without a browser, WebGL, or images. |
| `src/view.js` | `createView()`, `makeHero()`, `makeOre()`, `draw()` | Turns coordinates and run state into meshes, camera motion, and feedback without awarding any silver. |
| `tests/sim.test.js` | `near()` and the depletion test | A test can place the hero at an exact point, tick the rules, and assert the outcome. It doesn't depend on how long a browser took to draw. |
| `scripts/build.mjs` | Vite build and the standalone bundle | The standard output is for serving over HTTP. The standalone output embeds JavaScript and CSS so a family can open one local file without a terminal. |

The loop to remember is **Input → Rules → View**. When debugging, ask where the first wrong thing appears. A key that never reaches `sample()` is an input bug. A point awarded too far away is a rules bug. A score that changes correctly while a crystal stays visible is a view bug.

### 3. Trace one movement

1. Holding **D** puts `KeyD` into the input set. `sample()` produces a positive x direction. Up maps to negative z. Three.js uses y for height, so the two ground axes are x and z.
2. `frame()` adds elapsed time to an accumulator and advances the rules in 1/120-second steps. Rendering might happen less often. A stalled tab can't dump an unlimited amount of accumulated time into one frame.
3. `step()` normalizes diagonal movement. Without normalization, moving right and up together would be about 1.41 times faster than moving only right.
4. `moveLeg()` checks x and z separately. If the x step hits a tree, a clear z step can still go through. This makes the hero slide around simple blockers rather than snag on them. The trees have circular ground footprints, not giant colliders around their canopies.
5. The view moves the hero mesh to the resulting position. The camera eases toward a fraction of that position with no rotation; the view can follow the kid without swinging the world around.

### 4. Trace one mining press

1. **E**, Space, and **Mine** all request the same action. When Space is used on a focused button it keeps its normal button behavior. Holding a keyboard key doesn't generate repeated mining swings.
2. The frame loop latches the action until there's a rules step, then delivers it once. Calling the same action on every substep could turn one press into several hits.
3. The rule checks center-to-center distance, whether any silver remains, and a short swing cooldown. A hit subtracts one from the boulder and adds one to the player's total. On the third hit, the result becomes `done`.
4. The view reads `remaining` to show veins and a sparkle. The HTML score and status read the same run object. None of these UI changes award points.
5. **Reset** creates a new run from the same authored level. No level objects need to remember how much was mined. This separation is what will let us replay a generated world later without rerolling it.

### 5. Understand the camera before adding more world

The camera is orthographic: distant objects don't shrink the way they do in a perspective camera. That gives the clearing a toy-diorama feel and keeps ore recognizable. The camera's **position offset** determines the viewing angle; its **left/right/top/bottom bounds** determine how much fits in frame. Those are separate controls. Wider screens show more of the set. In 01B, both wide and narrow screens follow the hero fully, but show different widths of the woodland.

Try standing behind a tree beside the trail and approaching the boulder from both sides. Pay attention to moments where a canopy obscures your immediate next step. If this becomes frustrating on larger maps, test smaller foreground trees, a shifted trail, or selective fading before adding a freely rotating camera.

### 6. Small developer experiment

Increase `MINE_REACH` in `src/sim.js` from `1.82` to `2.2`. Before running it, predict which two things should change: the distance at which the prompt appears and the distance at which the swing succeeds. Walk toward the boulder and check that they still agree. Then put the value back and run `npm test`. If you want a regression exercise, add a test just outside the old reach but inside the new one and watch it fail before adjusting the constant.

**Optional camera exercise:** Change the camera's y and z offsets in `draw()` from `14, 13` to `17, 11` without touching movement. Compare how easy it is to see the hero behind a tree. Restore the original angle or write down why the new one feels better.

### 7. What to test before checkpoint 02

- Can someone spot the boulder without being told where it is?
- Is it obvious when they are close enough to mine, and can they tell the first swing worked?
- Can they walk around the central tree without losing their bearings?
- Does **Reset** work after all three hits? Does the browser stay put when the arrow keys are used?
- Walk the narrow layout before assuming laptop results apply to touch. Emulation is not a substitute for a real-device feel test.

Next checkpoint: move the same level data behind a seeded Woodland generator. Keep the camera and mining unchanged so we can tell what regeneration alone did.


## Checkpoint 13: Follow a shared adventure from the workshop to the next player

1. In `index.html`, **Share your adventure** lives inside the workshop form. It has a different button from **Play adventure**: clicking **Copy play link** validates the form and takes a snapshot without starting the game. In `src/main.js`, it reads the same selection, map seed and `draftRules()` that a normal run uses. If the browser refuses clipboard access, the generated link remains visible and selectable.
2. `src/adventure-link.js` holds the data boundary. `makeAdventure()` normalizes workshop input; `adventureHash()` encodes a short, versioned tuple made from the name, seed, mission, clue, terrain, look and rules. The payload lives after `#adventure=`, so the static host receives no adventure data and neither device needs an account. It contains no wallet, owned clothing list, or play progress. Treat the name as public to anyone with the link.
3. On the next device, `readAdventureHash()` checks the size and every field before accepting the snapshot. The landing screen in `main.js` shows the name, terrain, map and goal, and supplies the snapshot directly to the same `begin()` used by the workshop. `makePlan()` rebuilds the deterministic world and `startRun()` resets score, hearts and mission progress. A shared outfit is allowed for that particular game without changing the recipient’s owned wardrobe.
4. Replay passes the active name, plan, rules and origin back into `begin()`, instead of reading whichever settings happen to be in the workshop. **Build your own** clears the fragment and lets the recipient use their own wardrobe and draft. Neither malformed links nor their names should be used as HTML. If future changes alter the layout generated by a seed, preserve the old generator or explicitly version the share format before accepting old links.

To verify the feature: pick a rerolled Beach hunt with 10 silver per swing and no critters. Copy the link, open it in a fresh browser or on a phone, and check its name and layout. Start it and check the zero score, full hearts and active rules. Replay and test **Build your own**. Then repeat with a Lantern adventure and the footprints clue, and try a damaged fragment. The pure round-trip and validation tests live in `tests/adventure-link.test.js`.

### Beanie starter colors

Pine Green and Cranberry are free entries in the `hatColor` catalog with `forHat: "beanie"`.
The picker uses the selected hat to show its compatible colors. Look normalization uses the same
constraint when restoring a saved outfit or reading a shared adventure, so a beanie tint cannot
carry over to a different hat. The preview and game read the same resolved RGB value through
`lookColors`. No purchase or wallet entry is involved, and the share format is unchanged.

## Checkpoint 14: Follow the Runaway Chicks from the Workshop to the coop

1. The Workshop selects `chicks` and a clue style. `adventure-link.js` serializes both
   without changing existing links. This mission uses a fixed Woodland map and three chicks.
2. `chick-rescue.js` chooses clear little hiding places off the trail and a pen at the
   Trailhead. A fresh run starts with three `waiting` chicks. Merely being nearby changes a
   chick to `following`; it never moves before that.
3. Each simulation tick records a short queue of the player's recent positions. A following
   chick targets a point on that trail. Spacing by distance keeps the procession behind the
   player, rather than all three aiming straight at the hero around a bend.
4. Walk into the gold ring by the coop. Followers walk into assigned spaces and only then
   count as `home`. A chick stays there if you go back out. The last return triggers the
   completion panel and sound. Replay recreates the chase-free rescue state.
5. Ordinary wildlife is separate: `animals.js` sets a small deterministic wander target
   around each animal's existing home, with pauses. The same collision and area boundaries
   still apply; in other missions, the chase takes priority. `view.js` uses the resulting
   movement flag to animate idle steps even when an animal isn't chasing.
6. `mission-view.js` draws the chicks, selected clues and coop from that state. The game
   never counts objects by inspecting the scene. Run `npm test` for a full simulated
   walk down the trail and back plus the idle, safety, and share-link checks.

## Checkpoint 15: Terrain and flock size are part of the adventure

- The Workshop now shares one terrain picker over all three missions, with a 1–10 rescue
  setting shown only in The Runaway Chicks. Story maps still use a fixed seed for each
  terrain, so two players get the same trail and clues.
- `chick-rescue.js` keeps the first three locations from Checkpoint 14 and adds seven more.
  Each location chooses a clear approach from that terrain's trail. The coop has two
  short rows of slots so ten chicks fit inside the same marked area.
- `mission.js` rebuilds the lantern clues from the selected terrain's lens and ridge sites,
  and uses the terrain's own district names. The original Woodland layout stays intact.
- `adventure-link.js` continues to write version 1 for rules the previous build understood.
  Version 2 adds a final count and allows story terrain other than Woodland. Version 1
  rescue links still open as Woodland with three chicks. Bad version 2 counts are rejected.
- Tests walk all thirty terrain/count rescue combinations in simulation, then check new
  lantern routes, backward compatibility, and malformed links.

## Checkpoint 16: The Map Thief

1. **Workshop.** `adventureChoice()` recognizes `map-thief`. `main.js` locks this mission to Beach but preserves the draft terrain for other stories. The clue selector reuses the existing serialized `sign` and `tracks` values, relabeled as pictures and riddles only in this mission.
2. **Place the beats.** `mapThiefMission()` in `src/map-thief.js` starts from the same streamed Beach plan as play. It places a shell, a rope, and Clack along that trail, preferring positions with clear approaches. The log and buried chest are near spawn. Props are small and decorative; the existing tree and ore collision model still governs movement.
3. **Move, then interact.** The usual input and fixed-step simulation move the hero. The mission uses peaceful wildlife and skips mining/combat actions. `useMapThief()` checks proximity and advances only the next scrap; the third reveals the X and only then can the player dig at the log. The workshop clues, map UI, and 3D props read the same mission progress instead of keeping separate counters.
4. **Show and reward.** `src/map-thief-view.js` builds the boardwalk, landmarks, sideways footprints, crab, and treasure props and releases their materials/geometries on replay or story changes. The finish screen plays the hat gag (with reduced-motion support). Wardrobe grants the hat as a story reward, outside the paid shop, and saves it locally. Each completed hunt earns three silver once per run; replay starts a clean run.
5. **Test the route.** `tests/map-thief.test.js` walks to every scrap and back to the X using the real simulation, checks premature and duplicate actions, and verifies shared Beach and clue settings plus the local unlock. Version-one and version-two links for the other adventures are still accepted. On mobile, use the same arrows and Pick up/Dig buttons; there's no hidden keyboard-only interaction.

## Checkpoint 17: Adventure Workshop refresh

Open the Workshop from the title screen. The choices now look like little postcards, clothes, and tokens, but gameplay still uses the same values and defaults. No share-link format, save key, wardrobe price, or mission rule changed.

1. **Start in `index.html`.** Each existing form field still has its original ID, name, and option values. The new card layout is scoped to the Workshop in `src/style.css`. The play screen does not use these styles.
2. **Follow one choice through `src/workshop-ui.js`.** The module projects a select into a labeled group of native radio inputs. A card selection writes to the original select and fires its normal change event. Keyboard and screen reader behavior comes from the native radios; don't replace them with click-only elements. To add a mission or terrain illustration, put the SVG art in the scene dictionary, not in the mission rules.
3. **Follow the update back through `src/main.js`.** `paintMap()` still applies mission-specific settings, including Beach for The Map Thief, updated clue labels, and when to show chick or silver settings. It calls `workshop.refresh()` so the cards reflect those changes. `draftRules()` and adventure sharing read the original form values, not the decorative tiles.
4. **Try a hat in `src/wardrobe-ui.js`.** The wardrobe refresh fills its original selects using the existing catalog and passes the current look to the Workshop. The wardrobe shop and tiles share the garment drawing helper. Disabled tiles retain the silver price or story requirement; unlocking still happens in the shop. Critter plus/minus buttons update the same editable number inputs, preserving the 0–10 limits.
5. **Smoke test:** Switch from Snowy Mountain to The Map Thief and back, check that the map returns to Snowy Mountain, then try selecting a mission by keyboard. Equip a Beanie and change its color; make sure locked looks cannot be selected. Set chick count to 10, test critter limits, and open a copied adventure link. Run `npm test` and `npm run build`.

### Critter counter portraits

`src/critter-portraits.js` draws the thumbnails beside the five critter counters and the rescue chick count. The Workshop picks each portrait by the existing rule field name (for example, `chicken`). The portraits are decorative; the text labels still name the number inputs and the plus/minus buttons. Changing the art has no effect on animal behavior or counts.


### Checkpoint 18: The Dark Lighthouse

The Workshop's lighthouse card uses the same mission picker as the existing stories. `isBeachStory` locks both coastal stories to the Beach for new runs and shared links. The lighthouse uses its own mission ID; old share links and the Lost Lantern still open the same adventures.

`lanternMission()` in `src/mission.js` places the washed-up lens and tower. `useStory()` checks that the player is within reach and has the lens plus four mined silver. Mining still uses the selected silver-per-swing rule and banks the silver in the wardrobe. `main.js` disables the toy sword and passes the friendly-wildlife flag only during this mission. On repair, the view animates a short ladder climb, then `mission-view.js` turns on the lamp and moves its beam over the water. Replay resets the lens, repair, and beam.

## Silver Hunt payout and wardrobe synchronization

The classic Silver Hunt stops at the ten-silver goal (the final swing keeps its full yield). In `main.js`, bank the difference from `step()` before showing the finish panel. Its wardrobe button opens the shop directly, including from a shared link. Replays do not repeat the payout for the old run.

`createWardrobeWallet()` reads the latest saved wallet before earning or spending. The shop refreshes on same-site storage events and on focus/return, using the same save key, so a previously open Workshop can see the payout. If storage writes fail the current page keeps its in-memory balance. Different devices, browser profiles and preview/live URLs keep separate wardrobes.
