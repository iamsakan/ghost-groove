import { describe, expect, it } from 'vitest';
import { addRun, newlyUnlocked } from '../src/game/progression.ts';
import { detectLanguage, TEXTS } from '../src/i18n/languages.ts';
import { defaultSave, parseSave } from '../src/storage/save.ts';

describe('parseSave', () => {
  it('returns what was stored', () => {
    const save = defaultSave();
    save.stats.bestScore = 42;
    save.settings.language = 'sl';
    save.settings.sound = false;
    save.orb = 'sky';
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it('survives missing, broken and manipulated data', () => {
    expect(parseSave(null)).toEqual(defaultSave());
    expect(parseSave('{oops')).toEqual(defaultSave());
    expect(parseSave('{"stats":{"bestScore":"lots"},"orb":"gold","settings":7}')).toEqual(defaultSave());
  });
});

describe('progression', () => {
  it('keeps the best values and adds up the totals', () => {
    const stats = addRun({ bestScore: 50, bestGhosts: 2, gamesPlayed: 4, totalDots: 90 }, 20, 3);
    expect(stats).toEqual({ bestScore: 50, bestGhosts: 3, gamesPlayed: 5, totalDots: 110 });
  });

  it('reports an orb colour only in the run that unlocks it', () => {
    const before = defaultSave().stats;
    const after = addRun(before, 30, 3);
    expect(newlyUnlocked(before, after).map((orb) => orb.id)).toEqual(['lemon']);
    expect(newlyUnlocked(after, addRun(after, 5, 3))).toEqual([]);
  });
});

describe('languages', () => {
  it('follows the browser and falls back to English', () => {
    expect(detectLanguage(['sl-SI', 'en'])).toBe('sl');
    expect(detectLanguage(['de-DE', 'fr'])).toBe('en');
  });

  it('uses the correct Slovenian plural forms', () => {
    const { ghostsSurvived } = TEXTS.sl;
    expect(ghostsSurvived(1)).toBe('1 duh te ni ujel');
    expect(ghostsSurvived(2)).toBe('2 duhova te nista ujela');
    expect(ghostsSurvived(4)).toBe('4 duhovi te niso ujeli');
    expect(ghostsSurvived(14)).toBe('14 duhov te ni ujelo');
  });
});
