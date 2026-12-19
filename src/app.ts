import { Haptics } from './audio/haptics.ts';
import { Sound } from './audio/sound.ts';
import { STEPS_PER_SECOND, TUNING } from './config.ts';
import { Demo } from './demo.ts';
import { challengeOutcome, challengeUrl, parseChallenge, type Challenge } from './game/challenge.ts';
import { addDailyRun, bestToday, dailySeed, dateKey } from './game/daily.ts';
import { Input } from './game/input.ts';
import { startLoop } from './game/loop.ts';
import { addChallengeWin, addDailyDay, addRun, newlyUnlocked, ORBS } from './game/progression.ts';
import { World, type GameEvent } from './game/world.ts';
import { detectLanguage, TEXTS, type Language, type Texts } from './i18n/languages.ts';
import { Renderer } from './render/renderer.ts';
import { createStoryFile } from './render/story.ts';
import { COLOURS, prismColour } from './render/theme.ts';
import { View } from './render/view.ts';
import { loadSave, storeSave, type Settings } from './storage/save.ts';
import { applyTexts, byId, onTap } from './ui/dom.ts';
import { NameDialog } from './ui/nameDialog.ts';
import { OrbsDialog } from './ui/orbsDialog.ts';
import { Screens, type RunResult } from './ui/screens.ts';
import { SettingsDialog } from './ui/settingsDialog.ts';
import { homeUrl, shareOrCopy, shareOrDownload } from './ui/share.ts';

/** Space kept free for the interface above and below the arena, in CSS pixels. */
const SPACE_TOP = 80;
const SPACE_BOTTOM = 172;

/** Time to see which ghost it was before the result appears. Also stops accidental restarts. */
const RESULT_DELAY_MS = 600;
const COPIED_MESSAGE_MS = 1800;
const PICTURE_FILE_NAME = 'ghost-groove.png';

/**
 * - menu: the demo plays in the background
 * - playing: the player is in control
 * - paused: the world is frozen
 * - ending: the player was hit a moment ago
 * - result: the finished record is shown
 */
type Mode = 'menu' | 'playing' | 'paused' | 'ending' | 'result';

/** "Again" plays the same kind of run as before. */
type RunKind = 'normal' | 'daily';

/** Connects everything: it owns the current mode and passes events to the right modules. */
export class App {
  private readonly save = loadSave();
  private readonly view = new View(byId<HTMLCanvasElement>('game'));
  private readonly renderer = new Renderer(this.view);
  private readonly sound = new Sound();
  private readonly haptics = new Haptics();
  private readonly screens = new Screens();
  private readonly settingsDialog = new SettingsDialog((change) => this.changeSettings(change));
  private readonly orbsDialog = new OrbsDialog((id) => {
    this.save.orb = id;
    storeSave(this.save);
    this.applyOrbColour();
    this.sound.dot(6);
  });
  private readonly nameDialog = new NameDialog();
  private readonly input = new Input(
    this.view.canvas,
    (dx, dy) => this.steer(dx, dy),
    () => this.pressCanvas(),
  );
  private readonly systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private mode: Mode = 'menu';
  private demo = new Demo();
  private world: World = this.demo.world;
  private lastResult: RunResult | null = null;
  private seconds = 0;
  /** From a challenge link. It stays until the player ends it, so "Again" plays the same seed. */
  private challenge: Challenge | null = parseChallenge(window.location.search);
  /** The challenge the current run is playing, if any. */
  private runChallenge: Challenge | null = null;
  /** Beating the same challenge again does not count again. */
  private challengeWon = false;
  private runKind: RunKind = 'normal';
  /** The day of the current daily run as YYYY-MM-DD, or null if it is not the daily record. */
  private runDate: string | null = null;
  /** The picture of the last run. Drawn when the result appears, so sharing can start at once. */
  private picture: Promise<File> | null = null;

  start(): void {
    this.connectButtons();
    this.connectBrowserEvents();
    this.applySettings();
    this.applyOrbColour();
    this.resize();
    this.openMenu();
    startLoop(
      () => this.step(),
      (blend, frameSeconds) => this.draw(blend, frameSeconds),
    );
  }

  // ---------- Modes ----------

  private openMenu(): void {
    this.mode = 'menu';
    this.demo = new Demo();
    this.setWorld(this.demo.world);
    this.screens.setMenuBest(this.save.stats.bestScore);
    this.screens.setMenuChallenge(this.challenge, this.texts);
    this.showDailyBest();
    this.screens.show('menu');
  }

  private startRun(kind = this.runKind): void {
    this.mode = 'playing';
    this.runKind = kind;
    // A day that starts during a session gets its own record from the next run on.
    this.runDate = kind === 'daily' ? dateKey(new Date()) : null;
    this.runChallenge = this.runDate ? null : this.challenge;
    const seed = this.runDate
      ? dailySeed(this.runDate)
      : (this.runChallenge?.seed ?? Math.floor(Math.random() * 2 ** 32));
    this.setWorld(new World(seed));
    this.screens.setTarget(this.runTarget);
    this.screens.setScore(0);
    this.screens.setGhosts(0);
    this.screens.show(null);
  }

  private pause(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.release();
    this.screens.show('pause');
  }

  private resume(): void {
    this.mode = 'playing';
    // The clock only continues with the next movement, so nobody is caught off guard.
    this.world.waitForInput();
    this.screens.show(null);
  }

  private endRun(): void {
    this.mode = 'ending';
    this.lastResult = this.recordRun(this.world.score, this.world.ghostsSurvived);
    window.setTimeout(() => this.showResult(), RESULT_DELAY_MS);
  }

  private recordRun(score: number, ghosts: number): RunResult {
    const before = this.save.stats;
    let after = addRun(before, score, ghosts);
    const outcome = this.runChallenge && challengeOutcome(score, this.runChallenge.score);
    if (outcome === 'won' && !this.challengeWon) {
      this.challengeWon = true;
      after = addChallengeWin(after);
    }
    const daily = this.runDate ? addDailyRun(this.save.daily, this.runDate, score) : null;
    if (daily) this.save.daily = daily.record;
    if (daily?.isFirstToday) after = addDailyDay(after);
    this.save.stats = after;
    storeSave(this.save);
    return {
      score,
      ghosts,
      bestScore: after.bestScore,
      // Beating nothing is not worth a celebration, so the very first run has none.
      isNewBest: before.gamesPlayed > 0 && score > before.bestScore,
      unlocked: newlyUnlocked(before, after).at(-1) ?? null,
      seed: this.world.seed,
      challenge: this.runChallenge && outcome && {
        outcome,
        name: this.runChallenge.name,
        target: this.runChallenge.score,
      },
      daily: daily && { date: daily.record.date, best: daily.record.best, isBestToday: daily.isBestToday },
    };
  }

  private showResult(): void {
    if (!this.lastResult) return;
    this.mode = 'result';
    this.screens.showResult(this.lastResult, this.texts);
    this.preparePicture(this.lastResult);
    if (!this.lastResult.isNewBest) return;
    this.sound.newBest();
    const { effects } = this.renderer;
    const centre = { x: 0, y: 0 };
    effects.burst(centre, COLOURS.dot, 40, 620);
    effects.burst(centre, this.orbColour, 40, 620);
    effects.ripple(centre, COLOURS.dot, 180, 1);
  }

  private setWorld(world: World): void {
    this.world = world;
    this.renderer.startWorld();
  }

  // ---------- Every step and every frame ----------

  private step(): void {
    if (this.mode === 'menu') {
      if (this.reducedMotion) return;
      if (this.demo.step()) this.setWorld(this.demo.world);
      for (const event of this.world.takeEvents()) this.showEvent(event);
    } else if (this.mode === 'playing') {
      const direction = this.input.keyboardDirection;
      const travel = TUNING.input.keyboardSpeed / STEPS_PER_SECOND;
      this.world.steer(direction.x * travel, direction.y * travel);
      this.world.step();
      for (const event of this.world.takeEvents()) {
        this.showEvent(event);
        this.playEvent(event);
      }
    }
  }

  private draw(blend: number, frameSeconds: number): void {
    const isFrozen = this.mode === 'paused' || (this.mode === 'menu' && this.reducedMotion);
    this.seconds += frameSeconds;
    this.renderer.draw({
      world: this.world,
      blend: isFrozen ? 1 : blend,
      orbColour: this.orbColour,
      showGesture: this.mode === 'playing',
      showRecord: this.mode !== 'menu',
      frameSeconds: this.mode === 'paused' ? 0 : frameSeconds,
    });
  }

  /** Visual reaction to an event. Also used for the silent demo. */
  private showEvent(event: GameEvent): void {
    const { effects } = this.renderer;
    switch (event.type) {
      case 'dotCollected':
        effects.burst(event.at, COLOURS.dot, 10, 190);
        effects.ripple(event.at, COLOURS.dot, 70);
        break;
      case 'ghostNote':
        effects.ripple(event.at, COLOURS.ghost, 20, 0.3);
        break;
      case 'loopClosed':
        effects.rimFlash = 1;
        effects.shake(2.5);
        if (event.newGhost) effects.ripple({ x: 0, y: 0 }, COLOURS.groove, 190, 0.8);
        break;
      case 'eraserAppeared':
        if (this.world.eraser) effects.ripple(this.world.eraser, COLOURS.eraser, 60);
        break;
      case 'ghostErased':
        effects.beam(this.world.orb, event.at, COLOURS.eraser);
        effects.burst(event.at, COLOURS.eraser, 26, 260);
        effects.ripple(event.at, COLOURS.eraser, 110, 0.8);
        effects.shake(3);
        break;
      case 'nearMiss':
        effects.burst(event.at, COLOURS.ghost, 5, 130);
        break;
      case 'died':
        effects.burst(event.at, this.orbColour, 34, 420);
        effects.burst(event.at, COLOURS.ghost, 18, 260);
        effects.ripple(event.at, COLOURS.ghost, 200, 0.9);
        effects.shake(11);
        break;
    }
  }

  /** Sound, vibration and score for the player's own run. */
  private playEvent(event: GameEvent): void {
    switch (event.type) {
      case 'dotCollected':
        this.sound.dot(event.note);
        this.haptics.play('dot');
        this.screens.setScore(this.world.score);
        break;
      case 'ghostNote':
        this.sound.ghostNote(event.note, this.world.ghosts.length);
        break;
      case 'loopClosed':
        this.sound.loopClosed();
        this.haptics.play('loop');
        this.screens.setGhosts(this.world.ghostsSurvived);
        break;
      case 'eraserAppeared':
        this.sound.eraserAppeared();
        break;
      case 'ghostErased':
        this.sound.ghostErased();
        this.haptics.play('erase');
        break;
      case 'nearMiss':
        this.sound.nearMiss();
        break;
      case 'died':
        this.sound.died();
        this.haptics.play('death');
        this.endRun();
        break;
    }
  }

  // ---------- Input ----------

  private steer(dx: number, dy: number): void {
    if (this.mode !== 'playing') return;
    const factor = TUNING.input.dragGain / this.view.scale;
    this.world.steer(dx * factor, dy * factor);
  }

  /** Touching anywhere on the result starts the next run, and the same drag already steers it. */
  private pressCanvas(): void {
    if (this.mode === 'result') this.startRun();
  }

  private connectButtons(): void {
    onTap('play-button', () => this.startRun('normal'));
    onTap('daily-button', () => this.startRun('daily'));
    onTap('retry-button', () => this.startRun());
    onTap('pause-button', () => this.pause());
    onTap('resume-button', () => this.resume());
    onTap('pause-menu-button', () => this.openMenu());
    onTap('result-menu-button', () => this.openMenu());
    onTap('menu-settings-button', () => this.openSettings());
    onTap('pause-settings-button', () => this.openSettings());
    onTap('menu-orbs-button', () => this.openOrbs());
    onTap('result-unlock', () => this.openOrbs());
    onTap('share-button', () => this.share());
    onTap('end-challenge-button', () => this.endChallenge());
    onTap('picture-button', () => void this.sharePicture());
    document.addEventListener('click', (event) => {
      this.sound.unlock();
      if (event.target instanceof Element && event.target.closest('button, input')) this.sound.tap();
    });
  }

  private connectBrowserEvents(): void {
    window.addEventListener('resize', () => this.resize());
    // Lifting a finger is the moment when iPhones allow sound to start.
    document.addEventListener('pointerup', () => this.sound.unlock());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
        this.sound.suspend();
      } else {
        this.sound.resume();
      }
    });
    window.addEventListener('keydown', (event) => {
      if (event.code !== 'Escape' && event.code !== 'KeyP') return;
      if (document.querySelector('dialog[open]')) return;
      if (this.mode === 'playing') this.pause();
      else if (this.mode === 'paused') this.resume();
    });
    this.systemMotion.addEventListener('change', () => this.applySettings());
  }

  private resize(): void {
    const safeArea = getComputedStyle(byId('safe-area'));
    this.view.resize(
      SPACE_TOP + parseFloat(safeArea.paddingTop),
      SPACE_BOTTOM + parseFloat(safeArea.paddingBottom),
    );
    this.renderer.resized();
    // The "turn your phone" notice is covering the game.
    if (getComputedStyle(byId('rotate')).display !== 'none') this.pause();
  }

  // ---------- Settings, colours, sharing ----------

  private get language(): Language {
    return this.save.settings.language ?? detectLanguage(navigator.languages);
  }

  private get texts(): Texts {
    return TEXTS[this.language];
  }

  private get reducedMotion(): boolean {
    return this.save.settings.reducedMotion ?? this.systemMotion.matches;
  }

  private get orbColour(): string {
    const orb = ORBS.find(({ id }) => id === this.save.orb)!;
    return orb.id === 'prism' ? prismColour(this.seconds) : orb.colour;
  }

  private changeSettings(change: Partial<Settings>): void {
    Object.assign(this.save.settings, change);
    storeSave(this.save);
    this.applySettings();
  }

  private applySettings(): void {
    const { sound, haptics } = this.save.settings;
    this.sound.setEnabled(sound);
    this.haptics.enabled = haptics;
    this.renderer.effects.reducedMotion = this.reducedMotion;
    document.documentElement.classList.toggle('reduced-motion', this.reducedMotion);
    document.documentElement.lang = this.language;
    applyTexts(this.texts);
    // Texts with numbers in them are not covered by applyTexts.
    this.screens.setMenuChallenge(this.challenge, this.texts);
    this.screens.setTarget(this.runTarget);
    this.showDailyBest();
  }

  /** The line below the score: the score to beat in a challenge, or today's best in a daily run. */
  private get runTarget(): string | null {
    const challenge = this.runChallenge;
    if (challenge) return this.texts.challengeTarget(challenge.name, challenge.score);
    const best = this.runDate ? bestToday(this.save.daily, this.runDate) : null;
    return best === null ? null : this.texts.dailyBest(best);
  }

  private showDailyBest(): void {
    this.screens.setDailyBest(bestToday(this.save.daily, dateKey(new Date())), this.texts);
  }

  /** A day as YYYY-MM-DD, written out: "19 December 2026", or "19. december 2026" in Slovenian. */
  private formatDate(key: string): string {
    const [year, month, day] = key.split('-').map(Number) as [number, number, number];
    // The English texts use British spelling, so the date does too.
    const locale = this.language === 'en' ? 'en-GB' : this.language;
    const format = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });
    return format.format(new Date(year, month - 1, day));
  }

  private applyOrbColour(): void {
    document.documentElement.style.setProperty('--orb', this.orbColour);
  }

  private openSettings(): void {
    const { sound, haptics, playerName } = this.save.settings;
    const { reducedMotion, language } = this;
    this.settingsDialog.open({ sound, haptics, reducedMotion, language, playerName: playerName ?? '' });
  }

  private openOrbs(): void {
    this.orbsDialog.open(this.save.orb, this.save.stats, this.texts);
  }

  private preparePicture(result: RunResult): void {
    const { world, texts } = this;
    const date = this.formatDate(result.daily?.date ?? dateKey(new Date()));
    this.picture = createStoryFile(
      {
        history: world.history,
        recording: world.recording,
        killer: world.killer?.recording ?? null,
        score: result.score,
        orbColour: this.orbColour,
        headline: texts.ghostsSurvived(result.ghosts),
        scoreLabel: texts.dotsLabel(result.score),
        caption: result.daily ? `${texts.daily} · ${date}` : date,
        footer: window.location.host,
      },
      PICTURE_FILE_NAME,
    );
    // A failure is reported when the player asks for the picture, not before.
    this.picture.catch(() => {});
  }

  private async sharePicture(): Promise<void> {
    if (!this.picture) return;
    try {
      await shareOrDownload(await this.picture);
    } catch {
      // Without a picture there is nothing to share. The text and the link still work.
    }
  }

  private endChallenge(): void {
    this.challenge = null;
    window.history.replaceState(null, '', homeUrl());
    this.screens.setMenuChallenge(null, this.texts);
  }

  /** Shares the run as a challenge. The very first time, the player is asked for a name. */
  private share(): void {
    if (!this.lastResult) return;
    if (this.save.settings.playerName !== null) {
      void this.shareChallenge(this.lastResult);
      return;
    }
    const result = this.lastResult;
    this.nameDialog.open((playerName) => {
      this.changeSettings({ playerName });
      void this.shareChallenge(result);
    });
  }

  private async shareChallenge(result: RunResult): Promise<void> {
    const { ghosts, score, seed, daily } = result;
    const url = challengeUrl(homeUrl(), { seed, score, name: this.save.settings.playerName ?? '' });
    const text = daily
      ? this.texts.dailyShareText(this.formatDate(daily.date), score)
      : this.texts.shareText(ghosts, score);
    const copied = await shareOrCopy(text, url);
    if (!copied) return;
    byId('share-text').textContent = this.texts.copied;
    window.setTimeout(() => {
      byId('share-text').textContent = this.texts.share;
    }, COPIED_MESSAGE_MS);
  }
}
