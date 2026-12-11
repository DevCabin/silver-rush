# Silver Rush
## Checkpoint 13: Made for you

A small 3D browser prototype for a family adventure maker. The world builds nearby sections as you walk. The Silver Hunt can take place in Woodland, Snowy Mountain, or Beach. Play a short story mission or the original ten-silver hunt. This is a browser prototype, not a native desktop installer.

### Play without installing anything

Open the [live Silver Rush playtest](https://silver-rush.vercel.app/) in a WebGL 2-capable browser.

1. In **Build your adventure**, choose **Light the Lost Lantern** with a signpost or tracks, or choose **The Silver Hunt** for the rerollable original. Pick a hero, 1, 3, 5, or 10 silver per swing, and 0–10 of each critter. All zeros make a peaceful hunt. At 5 or 10, the trail-side boulder in the final district holds a full swing; smaller boulders still pay only what they contain.
2. In **The Silver Hunt**, choose a **Terrain** under **Your world**. Reroll changes the route within that terrain. The lantern story also supports all three terrains. Choose **Play adventure** to begin.
3. **Edit adventure** pauses the hunt and brings back the workshop. **Resume current run** continues unchanged; **Start new run** applies the workshop choices and resets progress. **Replay** restarts the currently played adventure with the same map and rules.

4. Locked looks appear in their dropdowns with their prices. Open **Wardrobe upgrades** under **Your hero** to spend mined silver on hat colors, clothing colors, a Bucket Hat, or a Trail Vest. The shop shows the actual hat or garment shape in each upgrade color. The Wardrobe balance and unlocks carry across hunts and reloads in this browser. Spending never reduces the silver counted toward the current hunt goal. Finish The Silver Hunt to see what you earned and jump straight into the wardrobe. Tabs on the same site and browser share the wallet; a play link does not transfer silver between devices or browser profiles.

### The Dark Lighthouse

In the Adventure Workshop, pick **The Dark Lighthouse**. Follow the signpost or tracks to a washed-up lens in Palm Cove. Mine four silver, then walk to the red-and-white tower at Silver Point and choose **Climb & light**. The restored beam sweeps out over the water. This mission is Beach-only, with friendly animals, no fights, and no timer.

### Share a game you made

On the hosted site, configure an adventure and scroll to **Share your adventure**. Name it and click **Copy play link**. The next player opens the link and clicks **Play this adventure** without touching the workshop. The map, hero, clue, critters and mining rules travel with the link, but the score and progress start fresh. An outfit included in a shared game does not unlock its pieces in the recipient’s personal wardrobe. **Build your own** opens their own workshop.

### In the hunt

- **Walk:** WASD or arrow keys. Touch arrows appear on narrow or touch screens.
- **Inventory:** press 1 for the pickaxe, 2 for the toy sword, or click a hotbar slot.
- **Use the equipped tool:** E, Space, or the on-screen **Mine / Shoo** button. The pickaxe collects silver. The toy sword sends animals running.
- **Critters:** Angry Chicken and Silly Goose take one swing to shoo, Grumpy Pig and Sneaky Raccoon take two, and Hungry Bear takes three. None spawn at the Trailhead. If you lose your last heart, you return to the Trailhead with your silver.
- **Heal:** Shooed chickens and geese leave a floating half heart. Pigs, bears, and raccoons leave a full heart. Walk over the pickup to heal. At full health, hearts stay put for later.
- **Finish the lantern mission:** find the lens in Midwood, gather 4 silver, and use the beacon at the end of Silver Ridge. **Remix adventure** brings you back to the workshop.
- **Finish the classic hunt:** gather 10 silver. Each mining district has one boulder near the trail and another hidden off the trail. A mined boulder stays mined when you leave and return.
- **Sound effects:** steps, mining, and shooing make short sounds. Use the Sound button in the play header to mute them. There’s no music.

### Open the project as a developer

Start in the folder containing `package.json`. Use Node 24; this checkpoint was built with Node 24.22.3.

```text
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script shim. Open the localhost URL Vite prints. You don't need the terminal to play the prebuilt HTML.

| Command | What to expect |
| --- | --- |
| `npm test` | The rules tests run without WebGL or a browser. |
| `npm run build` | Produces the ordinary website in `dist/` and a self-contained `Silver-Rush-09-Lost-Lantern.html` in the project root. |
| `npm run preview` | Serves the built `dist/` site locally after a build. |

## Deploy the playtest to Vercel

Import [DevCabin/silver-rush](https://github.com/DevCabin/silver-rush) as a Vercel project. Keep the repository root, Vite preset, and production branch `main`. The checked-in `vercel.json` pins `npm ci`, `npm run build`, and the `dist/` output. No environment variables or backend are needed. Once Git is connected, commits to `main` update the production playtest. Open the deployment and verify **Build your adventure → Play adventure → Edit adventure**.

Read [DEVELOPERS.md](DEVELOPERS.md) for the walkthrough and [PLAN.md](PLAN.md) for what comes after this checkpoint.

### The Runaway Chicks

Choose this mission in the Workshop for a peaceful adventure in Woodland, Snowy Mountain,
or Beach. Set how many chicks to rescue (1–10, default 3). Pick signs or footprints, walk close to each chick,
and lead them into the marked coop at the first district. The nearby wildlife will mill
about, but won't chase you in this mission. Other adventures keep their existing chase behavior.
Share and Replay both start a fresh rescue. Lost Lantern also supports all three terrains.

### The Map Thief

Captain Clack has torn the treasure map into three pieces. Pick **The Map Thief** in the Adventure Workshop, then choose **Picture clues** or **Riddles**. This mission uses a fixed Beach trail, with friendly wildlife and no timer or combat. Find the shell and rope landmarks, then follow the sideways tracks. Press **E**, **Space**, or **Pick up** close to a scrap; after the map reassembles, follow the red X and **Dig**. The reward is three wardrobe silver and Captain Clack's crab hat. The hat stays unlocked in that browser and can be worn in any adventure. A shared mission starts fresh with the sender's clue style; it doesn't carry anyone's rewards.

### Adventure Workshop controls
Pick a story or terrain from illustrated cards, preview hats and outfits before playing, and use the plus/minus buttons or type a number beside each critter portrait. Locked wardrobe looks show their silver price or the adventure that unlocks them. Card choices also work with Tab and the arrow keys.
