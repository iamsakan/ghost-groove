# GHOST GROOVE: game design

*Dodge the ghosts of your own past.*

## 1. Is the concept strong enough?

**What is good about it.** The level designer is the player. Every death is your own fault in a way you can
see, which is the best possible reason to press "again". It needs one thumb and no text.

**What was broken in the original pitch**, and how this version fixes it:

| Problem | Fix |
| --- | --- |
| A ghost that loops has to jump from the end of its path back to the start. That can kill you out of nowhere. | All ghosts rewind together on the same beat. For the first moment of every loop they are only outlines and cannot hurt you. |
| Hiding in a corner is a valid way to farm "ghosts survived". | A loop in which you collect nothing leaves no ghost and counts for nothing. |
| A careful player could go on almost forever, so sessions get long and dull. | Ghosts **grow with age**. The arena always fills up in the end. |
| "Erase the oldest ghost" is a weak reward if all ghosts are equal. | The oldest ghost is now the biggest, so erasing it is a real relief. |
| With ten ghosts on screen nobody remembers their old paths, so deaths feel random. | Each ghost shows a thin line of where it is about to go. Danger can be read, not only remembered. |

**Alternatives considered**

- **LOOM.** You drag one endless thread. Closing a shape captures every firefly inside it, but the thread stays
  behind as a wall for ten seconds. Big shapes score more and leave you less room. Tense, but the thumb covers
  exactly the line you need to see, and it is a relative of *Qix* and *Snake*.
- **HUSH.** The arena is black. Tapping sends out a sonar ping that shows everything for a second, and also
  tells the hunters where you are. Very atmospheric, but it depends on headphones and a dark room. It fails
  at a sunny bus stop, which is where this game has to work.

**Choice: GHOST GROOVE.** It has the shortest explanation ("that's you, eight seconds ago"), works without sound and in
daylight, and produces its own difficulty and variety from the way you play.

## 2. Core loop

1. Drag anywhere. The orb moves the way your thumb moves.
2. Collect dots. Each is worth 1 point, and a new one appears somewhere else.
3. Every 8 seconds the loop closes. Your last 8 seconds become a ghost that repeats them forever.
4. Touch a ghost and the run ends. One tap starts the next one.

**Score** is dots collected. **Ghosts survived** is the headline: a ghost counts as survived once it has played
through one full loop without catching you.

**Two twists, no extra rules to read**

- **Ghosts grow with age**, up to a limit.
- **The eraser**, a rare diamond that stays for a few seconds. It removes your oldest, biggest ghost.

## 3. Controls

- Relative drag anywhere on the screen, so the thumb never has to cover the orb. Drag distance is slightly
  amplified so the whole arena is reachable without lifting the thumb.
- The orb has a top speed. Without it, a flick would create a ghost too fast for anyone to dodge.
- Mouse (no button needed) and arrow keys / WASD also work, for desktop and accessibility.
- The clock starts with the first movement, also after a pause. Nobody dies while finding their grip.

## 4. Teaching without text

- Menu: the game plays itself in the background, ghosts included.
- 0 s: a moving fingertip shows the gesture until the first drag. The first dot is right next to the orb.
- 0 to 8 s: only dots. The rim of the arena visibly records your movement.
- 8 s: the recording closes, and the first ghost appears as an outline before it turns solid.
- First death: time stops and the path of the ghost that caught you lights up. "That was me" is the lesson.

## 5. Difficulty curve

| Phase | Loops | What changes |
| --- | --- | --- |
| Learn | 1 to 3 | Few small ghosts, dots in open space |
| Plan | 4 to 8 | Some dots appear on ghost paths, erasers start to show up |
| Survive | 9+ | Old ghosts near full size, most dots are contested |

Target: typical runs of 25 to 70 seconds depending on skill, strong runs of 2 minutes and more. With an instant
restart, a 1 to 3 minute break holds a few runs. All numbers live in `src/config.ts`.

`npm run balance` plays hundreds of runs with simulated players and prints the result. With the first set of
numbers the careless simulated player typically lasted 23 seconds and the expert about a minute. Since then ghosts start smaller, hits
need a deeper overlap, erasers come more often, and the top speed is lower. The simulation compares settings
well, but it is no substitute for watching real people play.

## 6. Art direction: "a record of yourself"

The arena is a **vinyl record**, and you are the needle. This is the one idea behind every visual choice.

- The rim draws a live waveform of your speed, with a notch for every dot collected.
- When a loop closes, the waveform is pressed into the record as a groove.
- The game-over screen shows the finished record: one ring per loop, different for every run.
- The logo and icon are built from the same parallel groove lines.

**Palette** (never told apart by hue alone: brightness and shape differ too)

| Role | Colour | Shape |
| --- | --- | --- |
| Background | Deep plum `#170d1e` | |
| Orb | Cream `#fff1d6` | Solid disc with halo |
| Dots | Mint `#74f0d8` | Small solid disc |
| Ghosts | Vermilion `#ff6a3d` | Hollow ring, thick edge |
| Eraser | Lilac `#c9a8ff` | Diamond |

Vermilion against mint stays distinct for the common types of colour blindness.

**Type:** Unbounded for numbers and titles, Instrument Sans for reading text. Both under the SIL Open Font License.

## 7. Sound direction: a loop station

All sound is synthesised in the browser. Each dot plays a note from a pentatonic scale. **Ghosts play your old
notes again, quietly, at the moment you first collected them**, so a run slowly builds its own music. Erasing a
ghost removes its part. A soft low beat marks the start of every loop.

## 8. Progression

Six orb colours, unlocked by simple milestones. No streaks, no timers, no currency, no notifications.

## 9. Decisions made along the way

- **Session length is made of several runs.** One long run would put too much at stake for a bus stop.
- **The restart button is the whole screen.** On the result screen, pressing anywhere outside the buttons starts
  a new run, and the same drag already steers it.
- **Accidental restarts are blocked** for 0.6 seconds after a hit, while the ghost's path is shown.
- **Oldest supported browsers:** Safari 16.4 and Chrome of the same age (early 2023).

- **The name.** GHOST GROOVE says what the game is: your ghosts, pressed into the grooves of a record. Check
  trademarks before an app store release.
- **Screens are HTML, the game is canvas.** Buttons get focus, screen reader labels and translations for free.
- **The simulation is separate from drawing and sound.** It reports events ("dot collected") and other modules
  react. That is what makes it testable and lets the simulated players run without a browser.
- **The haptics switch is hidden where vibration is not supported.** This includes Safari on iPhone.
