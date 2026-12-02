# Silver Rush
## Checkpoint 05: Critter Mix

A small 3D browser prototype for a family adventure maker. The 56 × 42-unit Woodland builds nearby sections as you walk. Follow the trail through Midwood to Silver Ridge and mine ten silver. It is not the full Silver Hunt or a native desktop installer.

### Play without installing anything

Extract the ZIP and open **Silver-Rush-05-Critter-Mix.html** in your browser. The page includes its own code and assets and makes no network requests. It needs a WebGL 2-capable browser.

- **Walk:** WASD or arrow keys. Touch arrows appear on narrow or touch screens.
- **Inventory:** press 1 for the pickaxe, 2 for the toy sword, or click a hotbar slot.
- **Use the equipped tool:** E, Space, or the on-screen **Mine / Shoo** button. The pickaxe collects silver. The toy sword sends animals running.
- **Critters:** Angry Chicken and Silly Goose take one swing to shoo, Grumpy Pig and Sneaky Raccoon take two, and Hungry Bear takes three. None spawn at the Trailhead. If you lose your last heart, you return to the Trailhead with your silver.
- **Finish:** gather 10 silver from four boulders. A mined boulder stays mined when you leave and return.
- **Customize adventure** lets you preview a hat and outfit and pick one or up to three silver per swing. **Play changes** starts a fresh hunt on the same map.
- **Critters per level:** in the creator, choose 0–3 of each animal. All zeros give you a peaceful hunt on the same map.
- **Replay** keeps the applied rules and layout and restores silver. **Regenerate** picks a new layout with the applied rules.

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
| `npm run build` | Produces the ordinary website in `dist/` and a self-contained `Silver-Rush-05-Critter-Mix.html` in the project root. |
| `npm run preview` | Serves the built `dist/` site locally after a build. |

## Deploy the playtest to Vercel

Import [DevCabin/silver-rush](https://github.com/DevCabin/silver-rush) as a Vercel project. Keep the repository root, Vite preset, and production branch `main`. The checked-in `vercel.json` pins `npm ci`, `npm run build`, and the `dist/` output. No environment variables or backend are needed. Once Git is connected, commits to `main` update the production playtest. Open the deployment and verify **Customize adventure → Play changes**.

Read [DEVELOPERS.md](DEVELOPERS.md) for the walkthrough and [PLAN.md](PLAN.md) for what comes after this checkpoint.
