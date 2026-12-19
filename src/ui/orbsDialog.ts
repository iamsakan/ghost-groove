import { isUnlocked, ORBS, type OrbId, type PlayerStats } from '../game/progression.ts';
import type { Texts } from '../i18n/languages.ts';
import { byId, prepareDialog } from './dom.ts';

/** The collection of orb colours, with the player's statistics below. */
export class OrbsDialog {
  private readonly dialog = byId<HTMLDialogElement>('orbs-dialog');
  private readonly list = byId('orb-list');
  private readonly onChoose: (id: OrbId) => void;

  constructor(onChoose: (id: OrbId) => void) {
    this.onChoose = onChoose;
    prepareDialog(this.dialog);
  }

  open(chosen: OrbId, stats: PlayerStats, texts: Texts): void {
    this.list.replaceChildren(...ORBS.map((orb) => {
      const unlocked = isUnlocked(orb, stats);
      const name = texts.orbNames[orb.id];
      const requirement = texts.milestone(orb.milestone);
      const button = document.createElement('button');
      button.className = 'orb';
      button.dataset.orb = orb.id;
      button.disabled = !unlocked;
      button.style.setProperty('--swatch', orb.colour);
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(orb.id === chosen));
      button.setAttribute('aria-label', unlocked ? name : `${name}: ${requirement}`);
      button.textContent = unlocked ? name : requirement;
      button.addEventListener('click', () => this.choose(orb.id));

      const item = document.createElement('li');
      item.setAttribute('role', 'presentation');
      item.append(button);
      return item;
    }));

    byId('stat-ghosts').textContent = String(stats.bestGhosts);
    byId('stat-dots').textContent = String(stats.totalDots);
    byId('stat-games').textContent = String(stats.gamesPlayed);
    byId('stat-challenges').textContent = String(stats.challengesWon);
    byId('stat-daily-days').textContent = String(stats.dailyDays);
    this.dialog.showModal();
  }

  private choose(id: OrbId): void {
    for (const button of this.list.querySelectorAll<HTMLElement>('.orb')) {
      button.setAttribute('aria-checked', String(button.dataset.orb === id));
    }
    this.onChoose(id);
  }
}
