import { describe, expect, it } from 'vitest';
import { challengeOutcome, challengeUrl, cleanName, parseChallenge } from '../src/game/challenge.ts';
import { Autopilot } from '../src/game/autopilot.ts';
import { createRandom, deriveSeed } from '../src/game/random.ts';
import { World } from '../src/game/world.ts';
import { TEXTS } from '../src/i18n/languages.ts';

const BASE = 'https://ghostgroove.netlify.app/';

describe('challenge links', () => {
  it('carry the seed, the score and the name', () => {
    const url = challengeUrl(BASE, { seed: 123456789, score: 23, name: 'Anel' });
    expect(url).toBe('https://ghostgroove.netlify.app/?c=21i3v9.23&n=Anel');
    expect(parseChallenge(new URL(url).search)).toEqual({ seed: 123456789, score: 23, name: 'Anel' });
  });

  it('leave the name out when there is none', () => {
    const url = challengeUrl(BASE, { seed: 0xffffffff, score: 0, name: '  ' });
    expect(url).not.toContain('n=');
    expect(parseChallenge(new URL(url).search)).toEqual({ seed: 0xffffffff, score: 0, name: '' });
  });

  it('keep names with spaces and other alphabets intact', () => {
    const url = challengeUrl(BASE, { seed: 7, score: 5, name: 'Žan & Ana' });
    expect(parseChallenge(new URL(url).search)?.name).toBe('Žan & Ana');
  });

  it('ignore damaged or manipulated addresses', () => {
    for (const search of ['', '?c=', '?c=abc', '?c=abc.', '?c=.5', '?c=abc.12x', '?c=zzzzzzz.5', '?c=a.123456', '?c=-1.5']) {
      expect(parseChallenge(search), search).toBeNull();
    }
  });

  it('clean the name that comes with the link', () => {
    const long = 'x'.repeat(40);
    expect(parseChallenge(`?c=a.1&n=${long}`)?.name).toHaveLength(16);
    expect(parseChallenge('?c=a.1&n=%E2%80%AEevil%0A')?.name).toBe('evil');
  });
});

describe('cleanName', () => {
  it('removes invisible characters and extra spaces', () => {
    expect(cleanName('  Anel \n  S.  ')).toBe('Anel S.');
    expect(cleanName('a\u0000b\u200bc')).toBe('abc');
  });

  it('counts an emoji as one character', () => {
    expect(Array.from(cleanName('👻'.repeat(20)))).toHaveLength(16);
  });
});

describe('challengeOutcome', () => {
  it('needs more than the target to win', () => {
    expect(challengeOutcome(24, 23)).toBe('won');
    expect(challengeOutcome(23, 23)).toBe('draw');
    expect(challengeOutcome(5, 23)).toBe('lost');
  });
});

describe('challenge texts', () => {
  it('invite with or without a name', () => {
    expect(TEXTS.en.challengeInvite('Anel', 23)).toBe('Anel: 23 dots. Can you beat it?');
    expect(TEXTS.en.challengeInvite('', 1)).toBe('A challenge: 1 dot. Can you beat it?');
    expect(TEXTS.en.challengeTarget('', 23)).toBe('Target: 23');
  });

  it('use the correct Slovenian plural forms', () => {
    expect(TEXTS.sl.challengeInvite('Anel', 1)).toBe('Anel: 1 pika. Ti zmoreš več?');
    expect(TEXTS.sl.challengeInvite('Anel', 2)).toBe('Anel: 2 piki. Ti zmoreš več?');
    expect(TEXTS.sl.challengeInvite('', 3)).toBe('Izziv: 3 pike. Ti zmoreš več?');
    expect(TEXTS.sl.challengeInvite('Anel', 23)).toBe('Anel: 23 pik. Ti zmoreš več?');
  });
});

describe('seeds', () => {
  it('derive different, repeatable streams', () => {
    expect(deriveSeed(1, 2)).toBe(deriveSeed(1, 2));
    const values = new Set([deriveSeed(1, 1), deriveSeed(1, 2), deriveSeed(2, 1), deriveSeed(2, 2)]);
    expect(values.size).toBe(4);
  });

  // Later dots may differ, because some are placed on each player's own ghost paths. A difference
  // must not shift the dots after it, as it did when all dots shared one random stream.
  it('give two different players the same opening, and the same dots again after a difference', () => {
    const dotsSeenBy = (speed: number, pilotSeed: number) => {
      const world = new World(2026);
      const pilot = new Autopilot({ speed, reactionSeconds: 0.2, lookaheadSeconds: 0.6, blindness: 0 }, createRandom(pilotSeed));
      const seen = new Map<number, string>();
      while (seen.size < 20 && world.phase !== 'dead') {
        for (const dot of world.dots) if (!seen.has(dot.id)) seen.set(dot.id, `${dot.x},${dot.y}`);
        pilot.steer(world);
        world.step();
      }
      return [...seen.values()].slice(0, 20);
    };
    const careful = dotsSeenBy(180, 1);
    const fast = dotsSeenBy(250, 2);
    expect(careful).toHaveLength(20);
    expect(fast.slice(0, 10)).toEqual(careful.slice(0, 10));
    const firstDifference = careful.findIndex((dot, index) => dot !== fast[index]);
    const matchesAfterwards = careful.filter((dot, index) => index > firstDifference && dot === fast[index]);
    expect(matchesAfterwards.length).toBeGreaterThan(0);
  });
});
