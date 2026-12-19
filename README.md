# GHOST GROOVE

Dodge the ghosts of your own past. A one-thumb game for short breaks, built as a web app that installs on iPhone
and Android and works offline.

Drag anywhere to move the orb and collect dots. Every 8 seconds, your last 8 seconds become a ghost that repeats
them forever. Touch a ghost and the run is over.

The reasoning behind the design is in [GAME_DESIGN.md](GAME_DESIGN.md).

## Playing with friends

**Challenge link.** After a run, Share sends a link with the seed of that run and the score. A friend who opens it
sees "Anel: 23 dots. Can you beat it?" and plays the same run start, as often as they like, until they end the
challenge with the × on the invitation. The first time someone shares, the game asks for a name. It is optional and
can be changed in the settings. Example: `/?c=21i3v9.23&n=Anel` (seed in base 36, then the score).

**Record as a picture.** The button next to Share sends the finished record as a 1080×1920 picture, the size of an
Instagram or WhatsApp story. Where a browser cannot share files, as on most computers, the picture is downloaded.

**Daily record.** The button below Play starts the run of the day: the same seed for everyone on the same calendar
day, with a best score of its own that starts again at midnight. Once played, the button shows today's best.
There is no streak. Sharing a daily run sends a challenge with the seed of that day.

**Two new orb colours:** gold for beating a friend's challenge, violet for the daily record on 7 days (any 7, not in
a row). The orbs menu shows both numbers below the others.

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
| `src/game/` | Rules and simulation. Start with `world.ts`. Challenge links are in `challenge.ts`, the daily record in `daily.ts` |
| `src/render/` | Drawing on the canvas. The shared picture is drawn in `story.ts` |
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

No accounts, ads, tracking or cookies. Scores and settings stay in the browser's local storage. The name for
challenges also stays on the device. It only leaves inside a link that the player shares themselves.

Saved data uses the key `ghost-groove.save.v1`. New versions only add fields, each with a default, so older saves
load unchanged. `tests/save.test.ts` keeps a real version 1.0 save to prove it.

## Ideas for version 1.2

- **Pass the phone** (top candidate): 2 to 4 names, everyone plays the same seed in turn on one phone, then a
  simple scoreboard. Made for a lecture or a lunch table, and it works offline.
- **Record shelf:** keep the records of the best and the latest runs in a gallery, and share any of them as a
  picture. Store only the waveform and the dot marks (about 150 bytes per loop), under a key of its own.
- **Pace marker:** a tick on the rim or a change of the score colour shows whether you are ahead of your best run.
  This replaces "race your best as an outline": in the arena, an outline already means "a ghost in its harmless
  first second", and a second kind of harmless outline would make deaths harder to read.
- **Quiet mode:** slower, no score and no death, at most about 8 ghosts with the oldest fading out. Its own speed
  values only, so normal play stays exactly as it is.
- **More languages**, starting with Croatian and German. Ask a native speaker to check them.
