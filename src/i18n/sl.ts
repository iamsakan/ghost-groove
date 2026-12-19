import type { Texts } from './languages.ts';

/**
 * Slovenian has four plural forms: 1 duh, 2 duhova, 3-4 duhovi, 5+ duhov, and then again from 101.
 * The browser knows which number takes which form.
 */
const pluralRules = new Intl.PluralRules('sl');

type Forms = { one: string; two: string; few: string; other: string };

function plural(count: number, forms: Forms): string {
  return forms[pluralRules.select(count) as keyof Forms];
}

const dotsWord = (count: number) => plural(count, { one: 'pika', two: 'piki', few: 'pike', other: 'pik' });

export const sl: Texts = {
  play: 'Igraj',
  retry: 'Še enkrat',
  resume: 'Nadaljuj',
  pause: 'Premor',
  paused: 'Premor',
  menu: 'Meni',
  settings: 'Nastavitve',
  orbs: 'Krogle',
  close: 'Zapri',
  share: 'Deli',
  copied: 'Kopirano',
  best: 'Rekord',
  newBest: 'Nov rekord!',
  newOrb: 'Nova barva krogle',
  sound: 'Zvok',
  haptics: 'Vibriranje',
  reducedMotion: 'Manj gibanja',
  language: 'Jezik',
  gamesPlayed: 'Odigrane igre',
  totalDots: 'Pobrane pike',
  bestGhosts: 'Največ duhov v eni igri',
  score: 'Točke',
  ghostsLabel: 'Duhovi, ki te niso ujeli',
  canvasLabel: 'Igralno polje. Kroglo premikaš z vlečenjem ali s smernimi tipkami.',
  rotate: 'Obrni telefon pokonci',
  ghostsSurvived: (count) => {
    if (count === 0) return 'Ujel te je tvoj prvi duh';
    return plural(count, {
      one: `${count} duh te ni ujel`,
      two: `${count} duhova te nista ujela`,
      few: `${count} duhovi te niso ujeli`,
      other: `${count} duhov te ni ujelo`,
    });
  },
  shareText: (ghosts, score) => {
    if (ghosts === 0) return `V igri GHOST GROOVE me je ujel že moj prvi duh. Točke: ${score}. Ti zmoreš več?`;
    const survived = plural(ghosts, {
      one: `${ghosts} moj duh me ni ujel`,
      two: `${ghosts} moja duhova me nista ujela`,
      few: `${ghosts} moji duhovi me niso ujeli`,
      other: `${ghosts} mojih duhov me ni ujelo`,
    });
    return `GHOST GROOVE: ${survived}. Točke: ${score}. Ti zmoreš več?`;
  },
  orbNames: {
    cream: 'Smetana',
    lemon: 'Limona',
    sky: 'Nebo',
    rose: 'Vrtnica',
    lilac: 'Sivka',
    prism: 'Prizma',
    gold: 'Zlato',
    violet: 'Vijolica',
  },
  milestone: (milestone) => {
    switch (milestone.kind) {
      case 'none':
        return '';
      case 'ghostsInOneRun':
        return `${milestone.amount} ${plural(milestone.amount, {
          one: 'duh',
          two: 'duhova',
          few: 'duhovi',
          other: 'duhov',
        })} v eni igri`;
      case 'dotsInTotal':
        return `${milestone.amount} ${dotsWord(milestone.amount)} skupaj`;
      case 'challengesWon':
        return `${milestone.amount} ${plural(milestone.amount, {
          one: 'premagan izziv',
          two: 'premagana izziva',
          few: 'premagani izzivi',
          other: 'premaganih izzivov',
        })}`;
      case 'dailyDays':
        return `${milestone.amount} ${plural(milestone.amount, {
          one: 'dan',
          two: 'dneva',
          few: 'dnevi',
          other: 'dni',
        })} s ploščo dneva`;
    }
  },
  endChallenge: 'Končaj izziv',
  playerName: 'Ime v izzivih',
  nameTitle: 'Tvoje ime',
  nameHint: 'Ni obvezno. Videli ga bodo prijatelji, ki odprejo tvojo povezavo do izziva.',
  challengeInvite: (name, score) => `${name || 'Izziv'}: ${score} ${dotsWord(score)}. Ti zmoreš več?`,
  challengeTarget: (name, score) => `${name || 'Cilj'}: ${score}`,
  challengeOutcome: { won: 'Zmaga!', draw: 'Izenačeno!', lost: 'Še ne.' },
  sharePicture: 'Deli kot sliko',
  dotsLabel: dotsWord,
  // The same record for everyone, like the song of the day.
  daily: 'Plošča dneva',
  dailyBest: (best) => `Danes ${best}`,
  dailyResult: (best, isBestToday) => `Plošča dneva: ${isBestToday ? 'tvoj današnji rekord!' : `današnji rekord ${best}`}`,
  dailyShareText: (date, score) => `GHOST GROOVE, plošča dneva ${date}: ${score} ${dotsWord(score)}. Ti zmoreš več?`,
  challengesWon: 'Premagani izzivi',
  dailyDays: 'Dnevi s ploščo dneva',
};
