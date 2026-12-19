import { cleanName } from '../game/challenge.ts';
import { isDateKey, type DailyRecord } from '../game/daily.ts';
import { ORBS, type OrbId, type PlayerStats } from '../game/progression.ts';
import { LANGUAGES, type Language } from '../i18n/languages.ts';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  /** null means "do what the device says" until the player decides. */
  reducedMotion: boolean | null;
  language: Language | null;
  /** Shown to friends who open a challenge link. null means "not asked yet", "" means "no name". */
  playerName: string | null;
}

export interface SaveData {
  stats: PlayerStats;
  settings: Settings;
  orb: OrbId;
  daily: DailyRecord;
}

const STORAGE_KEY = 'ghost-groove.save.v1';

export function defaultSave(): SaveData {
  return {
    stats: { bestScore: 0, bestGhosts: 0, gamesPlayed: 0, totalDots: 0, challengesWon: 0, dailyDays: 0 },
    settings: { sound: true, haptics: true, reducedMotion: null, language: null, playerName: null },
    orb: 'cream',
    daily: { date: '', best: 0 },
  };
}

type Loose = Record<string, unknown>;

function asObject(value: unknown): Loose {
  return typeof value === 'object' && value !== null ? (value as Loose) : {};
}

function asCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Reads saved text field by field. Anything missing or damaged falls back to its default. */
export function parseSave(text: string | null): SaveData {
  const defaults = defaultSave();
  if (!text) return defaults;

  let raw: Loose;
  try {
    raw = asObject(JSON.parse(text));
  } catch {
    return defaults;
  }
  const stats = asObject(raw.stats);
  const settings = asObject(raw.settings);
  const daily = asObject(raw.daily);
  return {
    stats: {
      bestScore: asCount(stats.bestScore),
      bestGhosts: asCount(stats.bestGhosts),
      gamesPlayed: asCount(stats.gamesPlayed),
      totalDots: asCount(stats.totalDots),
      challengesWon: asCount(stats.challengesWon),
      dailyDays: asCount(stats.dailyDays),
    },
    settings: {
      sound: settings.sound !== false,
      haptics: settings.haptics !== false,
      reducedMotion: typeof settings.reducedMotion === 'boolean' ? settings.reducedMotion : null,
      language: LANGUAGES.find((language) => language === settings.language) ?? null,
      playerName: typeof settings.playerName === 'string' ? cleanName(settings.playerName) : null,
    },
    orb: ORBS.find((orb) => orb.id === raw.orb)?.id ?? defaults.orb,
    daily: isDateKey(daily.date) ? { date: daily.date, best: asCount(daily.best) } : defaults.daily,
  };
}

/** Storage can be blocked (private mode, full disk). The game must still run, just without memory. */
export function loadSave(): SaveData {
  try {
    return parseSave(localStorage.getItem(STORAGE_KEY));
  } catch {
    return defaultSave();
  }
}

export function storeSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Nothing useful can be done, and the run itself is not affected.
  }
}
