import type { OrbColour } from '../game/progression.ts';
import type { Texts } from '../i18n/languages.ts';
import { byId, replayAnimation } from './dom.ts';

export interface RunResult {
  score: number;
  ghosts: number;
  bestScore: number;
  isNewBest: boolean;
  unlocked: OrbColour | null;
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

  /** Shows one screen, or none during play. */
  show(name: ScreenName | null): void {
    for (const [key, element] of Object.entries(this.screens)) element.hidden = key !== name;
    this.hud.hidden = name !== null;
  }

  setMenuBest(best: number): void {
    byId('menu-best').textContent = String(best);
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

    byId('result-unlock').hidden = result.unlocked === null;
    if (result.unlocked) {
      byId('result-unlock-swatch').style.setProperty('--swatch', result.unlocked.colour);
    }
    this.show('result');
  }
}
