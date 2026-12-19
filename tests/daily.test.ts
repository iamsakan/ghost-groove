import { describe, expect, it } from 'vitest';
import { addDailyRun, bestToday, dailySeed, dateKey, isDateKey } from '../src/game/daily.ts';
import { World } from '../src/game/world.ts';
import { TEXTS } from '../src/i18n/languages.ts';
import { defaultSave, parseSave } from '../src/storage/save.ts';

const never = { date: '', best: 0 };

describe('dateKey', () => {
  it('uses the local calendar day, with leading zeros', () => {
    expect(dateKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(dateKey(new Date(2026, 11, 19, 23, 59))).toBe('2026-12-19');
  });

  it('is recognised when it comes back from storage', () => {
    expect(isDateKey('2026-12-19')).toBe(true);
    for (const value of ['', '2026-1-5', 'yesterday', 20261219, null]) expect(isDateKey(value)).toBe(false);
  });
});

describe('dailySeed', () => {
  it('is the same all day and different the next day', () => {
    expect(dailySeed('2026-12-19')).toBe(dailySeed('2026-12-19'));
    expect(dailySeed('2026-12-20')).not.toBe(dailySeed('2026-12-19'));
  });

  it('gives everyone the same run start', () => {
    const a = new World(dailySeed('2026-12-19'));
    const b = new World(dailySeed('2026-12-19'));
    expect(b.dots).toEqual(a.dots);
  });
});

describe('addDailyRun', () => {
  it('counts the first run of the day as the best of today', () => {
    const run = addDailyRun(never, '2026-12-19', 0);
    expect(run).toEqual({ record: { date: '2026-12-19', best: 0 }, isBestToday: true, isFirstToday: true });
  });

  it('keeps the best score of the day', () => {
    const first = addDailyRun(never, '2026-12-19', 23).record;
    expect(addDailyRun(first, '2026-12-19', 10)).toEqual({ record: first, isBestToday: false, isFirstToday: false });
    expect(addDailyRun(first, '2026-12-19', 23).isBestToday).toBe(false);
    expect(addDailyRun(first, '2026-12-19', 30).record.best).toBe(30);
  });

  it('starts again on a new day, without any streak', () => {
    const yesterday = { date: '2026-12-18', best: 80 };
    expect(bestToday(yesterday, '2026-12-19')).toBeNull();
    expect(addDailyRun(yesterday, '2026-12-19', 5)).toEqual({
      record: { date: '2026-12-19', best: 5 },
      isBestToday: true,
      isFirstToday: true,
    });
  });
});

describe('saved daily record', () => {
  it('is kept', () => {
    const save = defaultSave();
    save.daily = { date: '2026-12-19', best: 23 };
    expect(parseSave(JSON.stringify(save)).daily).toEqual({ date: '2026-12-19', best: 23 });
  });

  it('falls back to "never played" when damaged', () => {
    expect(parseSave('{"daily":{"date":"soon","best":99}}').daily).toEqual(never);
    expect(parseSave('{"daily":{"date":"2026-12-19","best":-4}}').daily).toEqual({ date: '2026-12-19', best: 0 });
  });
});

describe('daily texts', () => {
  it('exist in both languages', () => {
    expect(TEXTS.en.dailyResult(23, false)).toBe("Daily record: today's best 23");
    expect(TEXTS.en.dailyShareText('19 December 2026', 1)).toBe(
      'GHOST GROOVE daily record, 19 December 2026: 1 dot. Can you beat it?',
    );
    expect(TEXTS.sl.dailyBest(23)).toBe('Danes 23');
    expect(TEXTS.sl.dailyShareText('19. december 2026', 2)).toBe(
      'GHOST GROOVE, plošča dneva 19. december 2026: 2 piki. Ti zmoreš več?',
    );
  });
});
