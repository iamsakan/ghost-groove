# GHOST GROOVE

Dodge the ghosts of your own past. A one-thumb game for short breaks, built as a web app that installs on iPhone
and Android and works offline.

Drag anywhere to move the orb and collect dots. Every 8 seconds, your last 8 seconds become a ghost that repeats
them forever. Touch a ghost and the run is over.

The reasoning behind the design is in [GAME_DESIGN.md](GAME_DESIGN.md).

## Run it

You need Node.js 22.18 or newer.

```
npm install
npm run dev
```

Open the "Local" address on this computer, or the "Network" address on a phone in the same Wi-Fi. Installing and
offline mode need HTTPS, so test those on the deployed site.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the game with live reload |
| `npm test` | Runs the unit tests |
| `npm run build` | Checks types and writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm run balance` | Simulates hundreds of runs and prints how hard the game is |
| `npm run icons` | Draws the icons and splash screens again |

## Deploy to Netlify

**With Git:** push the project to GitHub, then choose "Add new site" and "Import an existing project" on Netlify.
The settings are read from `netlify.toml`.

**Without Git:** run `npm run build` and drag the `dist` folder onto <https://app.netlify.com/drop>.

Players get a new version automatically: it downloads in the background and is used the next time they open the
game.

**Check on real phones before you share the link:**

- iPhone (iOS 16.4 or newer): open in Safari, Share, "Add to Home Screen". Start it from the icon, switch on
  airplane mode and start it again. Check the sound, and that it comes back after switching apps.
- Android: open in Chrome, menu, "Install app". Check the same things, and vibration.

## Tune the difficulty

All numbers are in [src/config.ts](src/config.ts). Change one, then run `npm run balance`.

| To make it easier | Change |
| --- | --- |
| Ghosts are easier to avoid | Lower `ghost.startRadius` or `ghost.hitForgiveness` |
| Long runs last longer | Lower `ghost.growthPerLoop`, or raise `eraser.chancePerLoop` |
| Ghosts are slower | Lower `orb.maxSpeed` (this also slows the player) |
| Ghosts arrive less often | Raise `loopSeconds` |
| Fewer risky dots | Lower `dots.contestedChance` |

The simulated players are good for comparing two settings. They cannot tell you whether the game is fun, so let
people play too.

## How the code is organised

| Folder | Content |
| --- | --- |
| `src/config.ts` | All tuning values |
| `src/app.ts` | Connects everything: menu, playing, paused, result |
| `src/game/` | Rules and simulation. Start with `world.ts` |
| `src/render/` | Drawing on the canvas |
| `src/ui/` | HTML screens and dialogs |
| `src/audio/` | Synthesised sound, vibration |
| `src/storage/` | Saving on the device |
| `src/i18n/` | English and Slovenian |
| `scripts/` | Balance simulation, icon generator |
| `tests/` | Unit tests |

Three ideas explain most of it:

1. **Fixed timestep.** The simulation always runs 120 steps per second, whatever the screen does. A recording is
   simply one position per step, and a ghost reads it back.
2. **Events.** `World` knows nothing about drawing or sound. It reports what happened, for example
   `dotCollected`, and `App` passes that on to effects, sound and vibration.
3. **The same simulation everywhere.** The game, the demo in the menu, the tests and the balance script all use
   the same `World`.

To add a language, copy `src/i18n/en.ts`, translate it and register it in `src/i18n/languages.ts`. Then add the
choice to the settings dialog in `index.html`.

## Privacy

No accounts, ads, tracking or cookies. Scores and settings stay in the browser's local storage.

## Ideas for version 1.1

- **Daily record:** the same dots for everyone for one day. The seeded random generator already makes this possible.
- **Share the record as a picture**, since every run draws a different one.
- **Race your best run:** show the recording of your best loop as a harmless outline.
- **Quiet mode:** a slower arena without score, only for making music with your ghosts.
- **More languages**, starting with Croatian and German.
