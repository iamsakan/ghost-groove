import { describe, expect, it } from 'vitest';
import { TEXTS } from '../src/i18n/languages.ts';
import { balanceLines, wrapLines } from '../src/render/story.ts';

/** Every character is 10 pixels wide. */
const measure = (text: string) => text.length * 10;

describe('wrapLines', () => {
  it('keeps short text on one line', () => {
    expect(wrapLines('3 ghosts survived', 500, measure)).toEqual(['3 ghosts survived']);
  });

  it('breaks between words', () => {
    expect(wrapLines('Caught by your first ghost', 150, measure)).toEqual(['Caught by your', 'first ghost']);
  });

  it('gives a word that is too long a line of its own instead of cutting it', () => {
    expect(wrapLines('a Maximilian-Peter b', 60, measure)).toEqual(['a', 'Maximilian-Peter', 'b']);
  });

  it('ignores extra spaces', () => {
    expect(wrapLines('  one   two ', 500, measure)).toEqual(['one two']);
  });
});

describe('balanceLines', () => {
  it('makes lines of similar length', () => {
    expect(wrapLines('Caught by your first ghost', 210, measure)).toEqual(['Caught by your first', 'ghost']);
    expect(balanceLines('Caught by your first ghost', 210, measure)).toEqual(['Caught by your', 'first ghost']);
  });

  it('never needs more lines than plain wrapping', () => {
    expect(balanceLines('one two three four five six', 120, measure)).toHaveLength(
      wrapLines('one two three four five six', 120, measure).length,
    );
    expect(balanceLines('short', 500, measure)).toEqual(['short']);
  });
});

describe('picture texts', () => {
  it('name the score in both languages', () => {
    expect(TEXTS.en.dotsLabel(1)).toBe('dot');
    expect(TEXTS.en.dotsLabel(23)).toBe('dots');
    expect([1, 2, 3, 5, 101].map(TEXTS.sl.dotsLabel)).toEqual(['pika', 'piki', 'pike', 'pik', 'pika']);
  });
});
