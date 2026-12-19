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

Eight orb colours, unlocked by simple milestones. No streaks, no timers, no currency, no notifications. Six came
with version 1.0; gold and violet were added in 1.1 (see section 10).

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

## 10. Version 1.1: playing with friends

Players asked for nothing to change, so 1.1 only adds. Every value in `src/config.ts` is the same as in 1.0.

**Fair seeds.** A seed used to give the same first dots, but not the same run: each dot took as many random numbers
as it needed to find a free place, so one dot that needed an extra try moved every dot after it. Now every dot
number has its own random stream derived from the seed, and the eraser has another. The rules and odds are the
same, and `npm run balance` gives the same results within noise. In simulated runs, two equally skilled players
see the same first 40 dots in about 98% of cases, and dots 41 to 80 match 83% of the time, compared with 60% before.
Dots still differ where they are placed on a player's own ghost paths. That is fair: the ghosts are the level.

**Challenge link.** The Share button sends a link with the seed and the score. It needs no server and works
offline, because the service worker serves the page for any address. The invitation sits on top of the record
in the menu, where the demo plays, because a small phone has no room above or below the arena. During a
challenge run the score to beat stays below your score, and the result says "You win!", "It's a draw!" or
"Not yet." above "Again". "Again" keeps the same seed, so a challenge can be tried as often as wanted. The score
in a link can be edited by anyone. Among friends that is acceptable, and preventing it would need a server.

**The name** is asked once, the first time a challenge is shared, and is optional. Closing the question without
answering does not share, and it will be asked again next time. It is cleaned the same way when typed and when
read from a link: no invisible characters, at most 16 characters.

**The record as a picture.** Every run presses a different record, so it is the thing worth showing. The picture is
a story (1080×1920) with the logo, the headline of the result, the record with its label, the date and the
address of the game. Everything sits inside the middle area, because story apps cover about 250 pixels at the top
and bottom with their own buttons. It uses the same drawing code as the game: the disc and grooves from
`background.ts` and `record.ts`, and the logo read from the `<path>` data in `index.html`, drawn as three strokes
the way the SVG mask does it. Drawing on a canvas also keeps the security policy as it is, because no `blob:` or
`data:` image is ever shown. The picture is drawn when the result appears, not when the button is pressed: Safari
on iPhone only opens the share sheet if it is asked right after the tap.

**Daily record.** One seed per calendar day, made from the date, so everyone gets the same start without a server.
It has its own best score, which starts again each day, and a quiet mark in the menu once it was played. On
purpose there is no streak and no countdown (see section 8): missing a day costs nothing. The day is the
player's local date, so it changes at their own midnight; friends in one country share it. A daily run is never
also a challenge, so the two share one line below the record on the result screen. The button sits between Play and
the row of icons. To make room on short phones (up to 740 pixels high), the menu closes up a little there; on
taller phones the spacing is unchanged.

**Two new orb colours** point at the new ways to play. *Gold* is for beating a friend's challenge. Each challenge
counts once, so replaying a beaten link earns nothing more. *Violet* is for playing the daily record on 7 days,
which do not need to follow each other, so it is a count and not a streak. The menu of orbs also shows both numbers.
Before choosing, every candidate was measured against the rule in section 6: an orb must differ from ghosts and
dots in brightness, not only in hue. The colours of 1.0 keep a brightness contrast of about 1.3 or more against
both. Gold `#ffad33` has 1.53 against ghosts and 1.35 against dots, and violet `#7f63ff` has 1.44 and 2.96. A third
colour for a long-term number of dots was planned, but every hue that was still free was either as bright as the
ghosts (magenta, pink) or a copy of an existing orb (a stronger sky blue), so it was left out.

