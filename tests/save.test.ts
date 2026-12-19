import { describe, expect, it } from 'vitest';
import { addChallengeWin, addDailyDay, addRun, isUnlocked, newlyUnlocked, ORBS } from '../src/game/progression.ts';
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

  it('keeps everything from a version 1.0 save', () => {
    const v1 =
      '{"stats":{"bestScore":23,"bestGhosts":4,"gamesPlayed":57,"totalDots":800},' +
      '"settings":{"sound":false,"haptics":true,"reducedMotion":null,"language":"sl"},"orb":"sky"}';
    const save = parseSave(v1);
    expect(save.stats).toEqual({
      bestScore: 23,
      bestGhosts: 4,
      gamesPlayed: 57,
      totalDots: 800,
      challengesWon: 0,
      dailyDays: 0,
    });
    expect(save.settings).toEqual({ sound: false, haptics: true, reducedMotion: null, language: 'sl', playerName: null });
    expect(save.orb).toBe('sky');
    expect(save.daily).toEqual({ date: '', best: 0 });
  });

  it('keeps an empty name, which means the player chose none', () => {
    const save = defaultSave();
    save.settings.playerName = '';
    expect(parseSave(JSON.stringify(save)).settings.playerName).toBe('');
  });

  it('survives missing, broken and manipulated data', () => {
    expect(parseSave(null)).toEqual(defaultSave());
    expect(parseSave('{oops')).toEqual(defaultSave());
    expect(parseSave('{"stats":{"bestScore":"lots"},"orb":"diamond","settings":7}')).toEqual(defaultSave());
  });
});

describe('progression', () => {
  it('keeps the best values and adds up the totals', () => {
    const before = { bestScore: 50, bestGhosts: 2, gamesPlayed: 4, totalDots: 90, challengesWon: 1, dailyDays: 6 };
    const stats = addRun(before, 20, 3);
    expect(stats).toEqual({ bestScore: 50, bestGhosts: 3, gamesPlayed: 5, totalDots: 110, challengesWon: 1, dailyDays: 6 });
  });

  it('unlocks gold with a beaten challenge and violet on the seventh day of daily records', () => {
    const gold = ORBS.find((orb) => orb.id === 'gold')!;
    const violet = ORBS.find((orb) => orb.id === 'violet')!;
    const start = defaultSave().stats;
    expect(isUnlocked(gold, start)).toBe(false);
    expect(newlyUnlocked(start, addChallengeWin(start)).map((orb) => orb.id)).toEqual(['gold']);

    let days = start;
    for (let day = 1; day < 7; day++) days = addDailyDay(days);
    expect(isUnlocked(violet, days)).toBe(false);
    expect(newlyUnlocked(days, addDailyDay(days)).map((orb) => orb.id)).toEqual(['violet']);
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

  it('describe the new milestones in both languages', () => {
    expect(TEXTS.en.milestone({ kind: 'challengesWon', amount: 1 })).toBe("Beat a friend's challenge");
    expect(TEXTS.en.milestone({ kind: 'dailyDays', amount: 7 })).toBe('Daily record on 7 days');
    expect(TEXTS.sl.milestone({ kind: 'challengesWon', amount: 1 })).toBe('1 premagan izziv');
    expect(TEXTS.sl.milestone({ kind: 'dailyDays', amount: 7 })).toBe('7 dni s ploščo dneva');
    expect(TEXTS.sl.milestone({ kind: 'dailyDays', amount: 3 })).toBe('3 dnevi s ploščo dneva');
  });

  it('uses the correct Slovenian plural forms', () => {
    const { ghostsSurvived } = TEXTS.sl;
    expect(ghostsSurvived(1)).toBe('1 duh te ni ujel');
    expect(ghostsSurvived(2)).toBe('2 duhova te nista ujela');
    expect(ghostsSurvived(4)).toBe('4 duhovi te niso ujeli');
    expect(ghostsSurvived(14)).toBe('14 duhov te ni ujelo');
  });
});
