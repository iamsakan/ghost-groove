import type { ChallengeOutcome } from '../game/challenge.ts';
import type { Milestone, OrbId } from '../game/progression.ts';
import { en } from './en.ts';
import { sl } from './sl.ts';

/** Every text in the game. Both language files must provide all of them. */
export interface Texts {
  play: string;
  retry: string;
  resume: string;
  pause: string;
  paused: string;
  menu: string;
  settings: string;
  orbs: string;
  close: string;
  share: string;
  copied: string;
  best: string;
  newBest: string;
  newOrb: string;
  sound: string;
  haptics: string;
  reducedMotion: string;
  language: string;
  gamesPlayed: string;
  totalDots: string;
  bestGhosts: string;
  score: string;
  ghostsLabel: string;
  canvasLabel: string;
  rotate: string;
  ghostsSurvived: (count: number) => string;
  shareText: (ghosts: number, score: number) => string;
  orbNames: Record<OrbId, string>;
  milestone: (milestone: Milestone) => string;
  // Challenges
  endChallenge: string;
  playerName: string;
  nameTitle: string;
  nameHint: string;
  /** Shown in the menu when a challenge link was opened. */
  challengeInvite: (name: string, score: number) => string;
  /** The score to beat, during play and on the result. */
  challengeTarget: (name: string, score: number) => string;
  challengeOutcome: Record<ChallengeOutcome, string>;
  // Picture of the record
  sharePicture: string;
  /** The word below the score on the picture: "23 dots". */
  dotsLabel: (count: number) => string;
  // Daily record
  daily: string;
  /** Today's best daily score, in the menu and during a daily run. */
  dailyBest: (best: number) => string;
  /** Below the record after a daily run. */
  dailyResult: (best: number, isBestToday: boolean) => string;
  dailyShareText: (date: string, score: number) => string;
  // Statistics added in version 1.1
  challengesWon: string;
  dailyDays: string;
}

export const LANGUAGES = ['en', 'sl'] as const;
export type Language = (typeof LANGUAGES)[number];

export const TEXTS: Record<Language, Texts> = { en, sl };

/** Picks the first supported language from the browser's list, or English. */
export function detectLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const code = tag.toLowerCase().split('-')[0];
    const match = LANGUAGES.find((language) => language === code);
    if (match) return match;
  }
  return 'en';
}
