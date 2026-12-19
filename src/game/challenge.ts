/**
 * A challenge is a run that a friend can play again: the same seed, and the score to beat.
 * It lives entirely in the link, so no server is needed. Anyone can edit a link, so the score
 * is a friendly claim, not proof.
 */
export interface Challenge {
  seed: number;
  score: number;
  /** The challenger's name. Empty if they gave none. */
  name: string;
}

export type ChallengeOutcome = 'won' | 'draw' | 'lost';

export const NAME_MAX_LENGTH = 16;
const MAX_SCORE = 99999;

/**
 * Makes typed or received text safe to show as a name: no control characters, single spaces,
 * and at most NAME_MAX_LENGTH characters (an emoji counts as one).
 */
export function cleanName(text: string): string {
  const visible = text.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(visible).slice(0, NAME_MAX_LENGTH).join('').trim();
}

/** The link to send, for example https://ghostgroove.netlify.app/?c=1kz9x2.23&n=Anel */
export function challengeUrl(base: string, challenge: Challenge): string {
  const params = new URLSearchParams({ c: `${(challenge.seed >>> 0).toString(36)}.${challenge.score}` });
  const name = cleanName(challenge.name);
  if (name) params.set('n', name);
  return `${base}?${params}`;
}

/** Reads a challenge from the query part of the address. Anything damaged gives null. */
export function parseChallenge(search: string): Challenge | null {
  const params = new URLSearchParams(search);
  const match = /^([0-9a-z]{1,7})\.(\d{1,5})$/.exec(params.get('c') ?? '');
  if (!match) return null;
  const seed = parseInt(match[1]!, 36);
  const score = Number(match[2]);
  if (seed > 0xffffffff || score > MAX_SCORE) return null;
  return { seed, score, name: cleanName(params.get('n') ?? '') };
}

export function challengeOutcome(score: number, target: number): ChallengeOutcome {
  if (score > target) return 'won';
  return score === target ? 'draw' : 'lost';
}
