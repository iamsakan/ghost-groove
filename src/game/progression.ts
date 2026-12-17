/** Orb colours and the milestones that unlock them. */

export interface PlayerStats {
  bestScore: number;
  bestGhosts: number;
  gamesPlayed: number;
  totalDots: number;
}

export type Milestone =
  | { kind: 'none' }
  | { kind: 'ghostsInOneRun'; amount: number }
  | { kind: 'dotsInTotal'; amount: number };

export type OrbId = 'cream' | 'lemon' | 'sky' | 'rose' | 'lilac' | 'prism';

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
];

export function isUnlocked(orb: OrbColour, stats: PlayerStats): boolean {
  switch (orb.milestone.kind) {
    case 'none':
      return true;
    case 'ghostsInOneRun':
      return stats.bestGhosts >= orb.milestone.amount;
    case 'dotsInTotal':
      return stats.totalDots >= orb.milestone.amount;
  }
}

/** The player's stats after a finished run. */
export function addRun(stats: PlayerStats, score: number, ghosts: number): PlayerStats {
  return {
    bestScore: Math.max(stats.bestScore, score),
    bestGhosts: Math.max(stats.bestGhosts, ghosts),
    gamesPlayed: stats.gamesPlayed + 1,
    totalDots: stats.totalDots + score,
  };
}

export function newlyUnlocked(before: PlayerStats, after: PlayerStats): OrbColour[] {
  return ORBS.filter((orb) => !isUnlocked(orb, before) && isUnlocked(orb, after));
}
