/**
 * Two octaves of a major pentatonic scale, as semitones above the lowest note. Any two notes of
 * this scale sound good together, so even many ghosts at once never sound wrong.
 */
const SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

/** E4. Lower notes are barely audible on phone speakers. */
const LOWEST_FREQUENCY = 329.63;

export function noteFrequency(note: number): number {
  const semitones = SEMITONES[note] ?? 0;
  return LOWEST_FREQUENCY * 2 ** (semitones / 12);
}
