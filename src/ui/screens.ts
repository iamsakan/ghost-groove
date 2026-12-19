import type { Challenge, ChallengeOutcome } from '../game/challenge.ts';
import type { OrbColour } from '../game/progression.ts';
import type { Texts } from '../i18n/languages.ts';
import { byId, replayAnimation } from './dom.ts';

export interface RunResult {
  score: number;
  ghosts: number;
  bestScore: number;
  isNewBest: boolean;
  unlocked: OrbColour | null;
  /** The seed of the run, so it can be shared as a challenge. */
  seed: number;
  /** Set when the run was a challenge from a friend. */
  challenge: { outcome: ChallengeOutcome; name: string; target: number } | null;
  /** Set when the run was the daily record. `date` is YYYY-MM-DD. */
  daily: { date: string; best: number; isBestToday: boolean } | null;
}

type ScreenName = 'menu' | 'pause' | 'result';

/** The HTML screens on top of the canvas, and the score display during play. */
export class Screens {
  private readonly screens: Record<ScreenName, HTMLElement> = {
    menu: byId('menu'),
    pause: byId('pause'),
    result: byId('result'),
  };
  private readonly hud = byId('hud');
  private readonly hudScore = byId('hud-score');
  private readonly hudGhosts = byId('hud-ghosts');
  private readonly hudTarget = byId('hud-target');

  /** Shows one screen, or none during play. */
  show(name: ScreenName | null): void {
    for (const [key, element] of Object.entries(this.screens)) element.hidden = key !== name;
    this.hud.hidden = name !== null;
  }

  setMenuBest(best: number): void {
    byId('menu-best').textContent = String(best);
  }

  /** The invitation in the menu after a challenge link was opened, or nothing. */
  setMenuChallenge(challenge: Challenge | null, texts: Texts): void {
    byId('menu-challenge').hidden = challenge === null;
    if (challenge) byId('menu-challenge-text').textContent = texts.challengeInvite(challenge.name, challenge.score);
  }

  /** The mark on the daily record button: today's best, or nothing if it was not played today. */
  setDailyBest(best: number | null, texts: Texts): void {
    const mark = byId('daily-best');
    mark.hidden = best === null;
    mark.textContent = best === null ? '' : texts.dailyBest(best);
  }

  /** A small line below the score during play, such as the score to beat. Null hides it. */
  setTarget(text: string | null): void {
    this.hudTarget.hidden = text === null;
    this.hudTarget.textContent = text ?? '';
  }

  setScore(score: number): void {
    this.hudScore.textContent = String(score);
    if (score > 0) replayAnimation(this.hudScore, 'bump');
  }

  setGhosts(ghosts: number): void {
    const text = String(ghosts);
    // Nothing to count yet, so new players see one number less.
    byId('hud-ghosts-group').style.visibility = ghosts > 0 ? 'visible' : 'hidden';
    if (this.hudGhosts.textContent === text) return;
    this.hudGhosts.textContent = text;
    if (ghosts > 0) replayAnimation(this.hudGhosts, 'bump');
  }

  showResult(result: RunResult, texts: Texts): void {
    byId('result-ghosts').textContent = texts.ghostsSurvived(result.ghosts);
    byId('result-score').textContent = String(result.score);
    byId('result-best').textContent = result.isNewBest
      ? texts.newBest
      : `${texts.best} ${result.bestScore}`;
    this.screens.result.classList.toggle('new-best', result.isNewBest);

    // A run is a challenge or the daily record, never both, so they share one line.
    const note = byId('result-note');
    note.hidden = result.challenge === null && result.daily === null;
    note.toggleAttribute('data-good', result.challenge?.outcome === 'won' || result.daily?.isBestToday === true);
    if (result.challenge) {
      const { outcome, name, target } = result.challenge;
      note.textContent = `${texts.challengeOutcome[outcome]} ${texts.challengeTarget(name, target)}`;
    } else if (result.daily) {
      note.textContent = texts.dailyResult(result.daily.best, result.daily.isBestToday);
    }

    byId('result-unlock').hidden = result.unlocked === null;
    if (result.unlocked) {
      byId('result-unlock-swatch').style.setProperty('--swatch', result.unlocked.colour);
    }
    this.show('result');
  }
}
