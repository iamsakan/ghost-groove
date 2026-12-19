/** Orb colours and the milestones that unlock them. */

export interface PlayerStats {
  bestScore: number;
  bestGhosts: number;
  gamesPlayed: number;
  totalDots: number;
  /** Challenges from friends that were beaten, each one counted once. */
  challengesWon: number;
  /** Days on which the daily record was played. Not a streak: the days need not follow each other. */
  dailyDays: number;
}

export type Milestone =
  | { kind: 'none' }
  | { kind: 'ghostsInOneRun'; amount: number }
  | { kind: 'dotsInTotal'; amount: number }
  | { kind: 'challengesWon'; amount: number }
  | { kind: 'dailyDays'; amount: number };

export type OrbId = 'cream' | 'lemon' | 'sky' | 'rose' | 'lilac' | 'prism' | 'gold' | 'violet';

export interface OrbColour {
  id: OrbId;
  colour: string;
  milestone: Milestone;
}

export const ORBS: readonly OrbColour[] = [
  { id: 'cream', colour: '#fff1d6', milestone: { kind: 'none' } },
  { id: 'lemon', colour: '#ffe45c', milestone: { kind: 'ghostsInOneRun', amount: 3 } },
  { id: 'sky', colour: '#9cc4ff', milestone: { kind: 'dotsInTotal', amount: 250 } },
  { id: 'rose', colour: '#ffb3d1', milestone: { kind: 'ghostsInOneRun', amount: 6 } },
  { id: 'lilac', colour: '#c9a8ff', milestone: { kind: 'dotsInTotal', amount: 1000 } },
  { id: 'prism', colour: '#ffffff', milestone: { kind: 'ghostsInOneRun', amount: 10 } },
  // Version 1.1. Both differ from ghosts and dots in brightness too, not only in hue.
  { id: 'gold', colour: '#ffad33', milestone: { kind: 'challengesWon', amount: 1 } },
  { id: 'violet', colour: '#7f63ff', milestone: { kind: 'dailyDays', amount: 7 } },
];

export function isUnlocked(orb: OrbColour, stats: PlayerStats): boolean {
  switch (orb.milestone.kind) {
    case 'none':
      return true;
    case 'ghostsInOneRun':
      return stats.bestGhosts >= orb.milestone.amount;
    case 'dotsInTotal':
      return stats.totalDots >= orb.milestone.amount;
    case 'challengesWon':
      return stats.challengesWon >= orb.milestone.amount;
    case 'dailyDays':
      return stats.dailyDays >= orb.milestone.amount;
  }
}

/** The player's stats after a finished run. */
export function addRun(stats: PlayerStats, score: number, ghosts: number): PlayerStats {
  return {
    ...stats,
    bestScore: Math.max(stats.bestScore, score),
    bestGhosts: Math.max(stats.bestGhosts, ghosts),
    gamesPlayed: stats.gamesPlayed + 1,
    totalDots: stats.totalDots + score,
  };
}

export function addChallengeWin(stats: PlayerStats): PlayerStats {
  return { ...stats, challengesWon: stats.challengesWon + 1 };
}

export function addDailyDay(stats: PlayerStats): PlayerStats {
  return { ...stats, dailyDays: stats.dailyDays + 1 };
}

export function newlyUnlocked(before: PlayerStats, after: PlayerStats): OrbColour[] {
  return ORBS.filter((orb) => !isUnlocked(orb, before) && isUnlocked(orb, after));
}
