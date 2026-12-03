# Silver Rush
## Product, game design, and build plan

**Status:** Working plan. The movement prototype, streamed Woodland, pre-play adventure workshop, silver-funded Wardrobe, five configurable Woodland critters, and four Woodland route families with hidden silver are playable.
**Target:** A desktop adventure maker for Windows and macOS.
**First playable milestone:** The Silver Hunt. **Current playtest:** Make a named adventure in the workshop, send the link, and see whether another player can start unaided.

## 1. Product brief

**Promise:** Pick a hero, roll a world, and make a little adventure you can play together in minutes.

Silver Rush is for a parent and child sitting at the same computer, trading ideas and taking turns at the controls. The child can choose how an adventure looks and what it asks of the player. The app does the terrain building and makes sure the rules can work together. Sharing a computer is the initial product assumption, not a commitment to simultaneous co-op.

The test of this idea is whether kids notice they can change how the game works. Changing a hat is fun; changing the amount of silver per swing and seeing the difference on the same map is what makes this a game maker.

## 2. Decisions and recommendations

| Status | Direction |
| --- | --- |
| Agreed | Project name: Silver Rush. Desktop targets: Windows and macOS. Terrain generates automatically and can be rerolled before play. Customization should be approachable rather than exhaustive. |
| Agreed | Bright, playful 16-bit platformer sensibility translated into original 3D art; no pixel textures required. Familiar gathering and tool selection without copying another game's presentation. |
| Product goals | Families choose an objective, available tools and fantasy weapons, enemy types and strength, and resource yield. Additional enemies can unlock as families progress in making games. |
| Recommended for the first slice | One Woodland biome, one pickaxe, one silver objective, slightly overhead third-person camera, one shared screen, and local projects. |
| Open | Camera behavior after hands-on testing; target age band; next biome; detailed enemy unlock rules; whether shareable adventures or two simultaneous players should come first later. |

## 3. The family flow

1. **Start an adventure.** Open a ready-to-play Woodland setup. Play is visible from the start. No signup or tutorial required to try it.
2. **Make it yours.** Change a hat or outfit color while seeing the hero. Preview the generated map and press **Reroll map** if you don't like it. Keep character and objective choices when rerolling. Include **Undo reroll** if it proves useful in testing.
3. **Play.** See the hero from above and behind. Move, approach a silver-bearing boulder, and swing with one clear interaction. Silver pops out; a readable counter moves toward the goal. Offer **Replay** or **Edit adventure**. Editing pauses the run; the family can resume unchanged or start fresh with the draft. A dedicated finish screen is still future work.
4. **Change a rule and try again.** Switch from one to three silver per swing, keep the map, and replay. Replay starts with fresh resources and progress; it does not generate a new map.
5. **Share and replay.** Name the adventure and copy a link containing the hero, map seed, and rules. The recipient starts fresh without setup. A local saved-adventure shelf and saving progress mid-run are separate milestones.

## 4. Creator controls

| Choice | First playable | Later expansion |
| --- | --- | --- |
| Hero | Starter looks and six cosmetic unlocks, with a live preview | Hair, skin tones, accessories, and Surprise Me |
| World | Woodland, Snowy Mountain, and Beach, each with four seeded routes, preview and reroll in The Silver Hunt | Swamp and other biomes with distinct terrain and resource mixes |
| Tools and fantasy weapons | Pickaxe included by default | Choose available equipment from a short list, such as axe and one fantasy weapon; keep tools required for the goal available |
| Enemies | Five cartoon critters with 0–10 of each per level | Add readable strength presets and unlocks |
| Objective | Light the beacon (story), or gather 10 silver (classic) | Choose Gather Resources, Clear the Area, or Endless Survival; show only choices supported by the world and loadout |
| Resources | Silver only; 1, 3, 5, or 10 per swing | Wood and a small ore list; allow objective targets to vary |

Keep the common choices visible. Put tuning controls behind a small **Rules** section. The first slice can expose the silver-yield toggle directly so families can discover the replay experiment. If a required tool or resource would be missing, keep the adventure playable and explain the reason for the default instead of showing a technical error.

## 5. World and play rules

- **Build a bounded map several screens across.** Keep the camera close enough to read the hero and resources, and let the player explore beyond what they can see at the trailhead. A clear path, a safe starting area, and a few landmarks make a better first adventure than an endless world. The 56 × 42-unit Woodland is our current scale. Keep a small plan of connected trail sections and a silver budget separate from terrain, then build nearby sections as the hero approaches. Reconstruct unloaded sections from their seed; keep mined amounts in the run state. Use curved paths, tree clusters, and open pockets rather than scattering props independently. Each mining district reserves one trail-side boulder and one hidden forest stash with a clear approach; no stash marker appears on the map preview.
- **Check before showing a map.** Identify the walkable area reachable from spawn. Place enough mineable silver in it to win even at one silver per swing. Check clearance around spawn and ore, so the camera, actor, and action prompt can work. If a generated layout fails, retry within a fixed limit, then use a known-good layout.
- **Separate the adventure from the run.** Store the chosen layout and its generation version with the adventure. Random generation is repeatable for the same seed and generator version, but the saved layout also protects an existing adventure from shifting when the generator is updated. The run makes its own mutable copy of resource and objective state.
- **Define yield literally.** A valid swing collects up to the selected amount, capped by the node’s remaining silver. No reward outside range or from a depleted node. The goal completes once the total reaches or exceeds 10; it does not require exactly 10.
- **Design for readability first.** Silver-bearing rocks should have a distinct shape or mark as well as a color. The interface gives clear feedback for a blocked action, finished objective, and controls. Use focus indicators and text labels in the editor and avoid requiring sound or color alone.

## 6. Art and feel

Aim for a 3D toy set inspired by the color and timing of 16-bit platformers. Woodland has rounded boulders, scalloped tree silhouettes, broad patches of color, and a trail easy to follow. Silver should sparkle against the stone and pop out with a crisp sound. Keep silhouettes original and use a simple, slightly elevated camera before experimenting with free rotation. Make the hero expressive in motion, even if the first model is assembled from simple shapes.

Use original or appropriately licensed models, textures, sounds, type, and interface art. Keep a source and license list from the first asset. Borrow broad ideas such as bright palettes and quick tool selection, not recognizable characters, graphics, sounds, UI layouts, or brand marks. Silver Rush is the project title; check name availability separately before public release.

## 7. Technical shape

| Part | Responsibility |
| --- | --- |
| Editor | React, TypeScript, and Vite as a working stack. Owns creator forms, previews, and validation messages. |
| Shared game data | Versioned adventure format: appearance selections, world seed, generator version and chosen layout, objective and equipment rules. Validate on load. Keep generation and win rules testable without the renderer. |
| Player and renderer | Read a validated adventure and create a fresh run. Own movement, camera, collision, interaction, feedback, and win state. Choose the 3D renderer after a small test of movement, camera, and asset workflow. |
| Desktop shell | Electron for native file dialogs and controlled project reads/writes. Keep the web UI sandboxed; expose narrow actions for opening and saving rather than general filesystem access. |
| Review and release | Keep browser preview usable during development, with a separate storage adapter if needed. Verify real desktop packages on both platforms. Signing and macOS notarization are release work, not prerequisites for the first browser prototype. |

Start offline, with no accounts, chat, public uploads, or analytics. Use built-in assets for the first slice. Save as a versioned project file; invalid or unsupported files should show a plain-language error and leave the open project intact.

## 8. Milestones and gates

| Milestone | Deliverable | Gate before moving on |
| --- | --- | --- |
| 1. Movement and camera | One hero in a small, hand-set Woodland test map | An unfamiliar player can move, spot silver, and interact without getting lost behind scenery. |
| 1B. Scrolling Woodland | Hand-built trail beyond the starting view | Keep the hero readable while walking through new landmarks to a destination that starts off-screen. |
| 2. Generated Woodland | Seeded, streamed layout and Regenerate; map preview when the editor lands | Repeat generation with the same inputs; run a batch of seed checks for valid spawn and reachable silver. Try representative maps by hand. |
| 3. The Silver Hunt | Hero choices, Play/Edit/Replay, silver goal, and 1/3 yield | A family can complete the goal and replay the same terrain with a different yield. Editor settings survive the trip into and out of play. |
| 4. Desktop alpha | Local save/open and test packages on Windows and macOS | Save and reopen on actual devices, verify offline play, transfer a test project between operating systems, and check invalid-file recovery. |
| 5. Creator expansion | Rocky Hills and/or Clear the Area, tools, enemies | A second objective works with sensible presets. Adding it does not make the first adventure harder to set up. Endless Survival follows once enemy encounters feel good. |

Write a brief developer guide alongside the first checkpoint: how to run it, where the editor ends and game begins, which file owns each rule, and how to reproduce the change. After the plan is agreed, put the next build tasks in a short `TODO.md` or issue list. Keep product decisions here and avoid maintaining a second, competing spec.

## 9. What to test with families

Use a short, uncoached session. Start with defaults and ask the family to “make a little adventure and play it.” Watch whether they discover Play, understand Reroll map, recognize mineable silver, and can return to change a rule without losing work. Ask what they would change next. A useful initial target is that a new family can reach play within two minutes and make one meaningful rules change without help. This is a target to test, not a promise.

Technical checks should also cover the same seed and saved layout, invalid generation fallback, depletion and yield caps, one-time objective completion, replay resets, and exact save/reopen round trips. Do not count desktop delivery as verified until the packages actually launch and save on both platforms.

## 10. What stays out of the first build

Manual terrain painting, crafting trees, multiplayer networking, public sharing, cloud saves, user scripting, marketplaces, monetization, and a large asset catalog. Those can wait until the create → play → change → replay loop works well. Simultaneous local co-op is also deferred unless family testing shows it is essential.

**First build decision:** Start with the small movement-and-camera checkpoint, using The Silver Hunt as the end-to-end target. Keep the camera recommendation provisional until it feels good in motion.

### Checkpoint 14: The Runaway Chicks

Ship the first Woodland rescue with three chicks, signs or footprints, and a marked
Trailhead coop. Keep the chicks stationary before discovery, then have them follow the
player and count as safe only after they reach the pen. Preserve safe, peaceful wildlife
in this mission and add idle wander to the other missions without changing pursuit rules.
Consider a three-or-five choice after a family playtest.

### Checkpoint 15: All terrains for both stories

Enable Woodland, Snowy Mountain and Beach in Lost Lantern and Runaway Chicks.
Expose 1–10 rescue chicks with a three-chick default. Test safe approaches and two-row
coop capacity, and keep lower-version shared adventures playable.
