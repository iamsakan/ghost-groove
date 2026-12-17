import type { Texts } from './languages.ts';

export const en: Texts = {
  play: 'Play',
  retry: 'Again',
  resume: 'Resume',
  pause: 'Pause',
  paused: 'Paused',
  menu: 'Menu',
  settings: 'Settings',
  orbs: 'Orbs',
  close: 'Close',
  share: 'Share',
  copied: 'Copied',
  best: 'Best',
  newBest: 'New best!',
  newOrb: 'New orb colour',
  sound: 'Sound',
  haptics: 'Vibration',
  reducedMotion: 'Reduced motion',
  language: 'Language',
  gamesPlayed: 'Games played',
  totalDots: 'Dots collected',
  bestGhosts: 'Most ghosts survived',
  score: 'Score',
  ghostsLabel: 'Ghosts survived',
  canvasLabel: 'Game area. Drag or use the arrow keys to move the orb.',
  rotate: 'Turn your phone upright',
  ghostsSurvived: (count) => {
    if (count === 0) return 'Caught by your first ghost';
    return count === 1 ? '1 ghost survived' : `${count} ghosts survived`;
  },
  shareText: (ghosts, score) => {
    if (ghosts === 0) return `My very first ghost caught me in GHOST GROOVE. Score: ${score}. Can you do better?`;
    const survived = ghosts === 1 ? '1 of my own ghosts' : `${ghosts} of my own ghosts`;
    return `I survived ${survived} in GHOST GROOVE. Score: ${score}. Can you beat that?`;
  },
  orbNames: { cream: 'Cream', lemon: 'Lemon', sky: 'Sky', rose: 'Rose', lilac: 'Lilac', prism: 'Prism' },
  milestone: (milestone) => {
    switch (milestone.kind) {
      case 'none':
        return '';
      case 'ghostsInOneRun':
        return `${milestone.amount} ghosts in one run`;
      case 'dotsInTotal':
        return `${milestone.amount} dots in total`;
    }
  },
};
