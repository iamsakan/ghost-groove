import { ARENA_RADIUS } from '../config.ts';
import type { Recording } from '../game/recording.ts';
import { drawEmptyRecord } from './background.ts';
import { drawGrooves } from './record.ts';
import { COLOURS } from './theme.ts';

/** Story format, the size Instagram, WhatsApp and others expect for a full-screen picture. */
export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

/** Apps cover about this much at the top and bottom with their own buttons. */
const SAFE_MARGIN = 250;
const SIDE_MARGIN = 90;
const LOGO_WIDTH = 500;
/** Middle of the headline, between the logo and the record. */
const HEADLINE_Y = 532;
const HEADLINE_LINE_HEIGHT = 68;
const RECORD_CENTRE_Y = 1062;
const RECORD_RADIUS = 410;
/** Same size as the label of the record on the result screen, in world units. */
const LABEL_RADIUS = 62;

const DISPLAY_FONT = 'Unbounded, system-ui, sans-serif';
const TEXT_FONT = '"Instrument Sans", system-ui, sans-serif';

export interface StoryContent {
  /** Every loop that left a ghost, then the loop in which the run ended. */
  history: readonly Recording[];
  recording: Recording;
  /** The recording of the ghost that caught the player. */
  killer: Recording | null;
  score: number;
  orbColour: string;
  headline: string;
  /** Small word below the score, such as "dots". */
  scoreLabel: string;
  /** Line below the record, such as the date. */
  caption: string;
  /** Usually the address of the game. */
  footer: string;
}

/**
 * Splits text into lines that fit `maxWidth`. A single word that is too long gets a line of
 * its own rather than being cut.
 */
export function wrapLines(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && measure(candidate) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Like wrapLines, but with lines of similar length, the way `text-wrap: balance` does it in CSS:
 * the narrowest width that still needs no extra line.
 */
export function balanceLines(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const count = wrapLines(text, maxWidth, measure).length;
  if (count <= 1) return wrapLines(text, maxWidth, measure);
  let narrow = 0;
  let wide = maxWidth;
  while (wide - narrow > 1) {
    const middle = (narrow + wide) / 2;
    if (wrapLines(text, middle, measure).length > count) narrow = middle;
    else wide = middle;
  }
  return wrapLines(text, wide, measure);
}

/** Waits for the game fonts, so the picture never falls back to a system font. */
export async function loadStoryFonts(content: StoryContent): Promise<void> {
  const text = [content.headline, content.scoreLabel, content.caption, content.footer, String(content.score)].join(' ');
  try {
    await Promise.all([
      document.fonts.load(`800 100px ${DISPLAY_FONT}`, text),
      document.fonts.load(`600 100px ${DISPLAY_FONT}`, text),
      document.fonts.load(`600 100px ${TEXT_FONT}`, text),
    ]);
  } catch {
    // A system font is still better than no picture.
  }
}

/** Draws the finished record of a run as a picture to share. */
export function drawStory(context: CanvasRenderingContext2D, content: StoryContent): void {
  context.save();
  context.fillStyle = COLOURS.background;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';

  drawLogo(context, STORY_WIDTH / 2, SAFE_MARGIN, LOGO_WIDTH);

  context.fillStyle = COLOURS.groove;
  context.font = `600 54px ${DISPLAY_FONT}`;
  context.textBaseline = 'middle';
  const lines = balanceLines(content.headline, STORY_WIDTH - 2 * SIDE_MARGIN, (text) => context.measureText(text).width);
  const firstLineY = HEADLINE_Y - ((lines.length - 1) * HEADLINE_LINE_HEIGHT) / 2;
  lines.forEach((line, index) => context.fillText(line, STORY_WIDTH / 2, firstLineY + index * HEADLINE_LINE_HEIGHT));
  context.textBaseline = 'alphabetic';

  drawRecord(context, content);

  context.fillStyle = '#c3b0c4';
  context.font = `600 40px ${TEXT_FONT}`;
  context.fillText(content.caption, STORY_WIDTH / 2, STORY_HEIGHT - SAFE_MARGIN - 70);
  context.fillStyle = COLOURS.dot;
  context.font = `600 44px ${TEXT_FONT}`;
  context.fillText(content.footer, STORY_WIDTH / 2, STORY_HEIGHT - SAFE_MARGIN);
  context.restore();
}

function drawRecord(context: CanvasRenderingContext2D, content: StoryContent): void {
  const unit = RECORD_RADIUS / ARENA_RADIUS;
  context.save();
  context.translate(STORY_WIDTH / 2, RECORD_CENTRE_Y);
  context.scale(unit, unit);

  // The same layers and colours as the result screen.
  drawEmptyRecord(context, content.history);
  drawGrooves(
    context,
    [...content.history, content.recording].map((recording) => {
      const caughtPlayer = recording === content.killer;
      return {
        recording,
        colour: caughtPlayer ? COLOURS.ghost : COLOURS.groove,
        opacity: caughtPlayer ? 1 : 0.62,
        width: caughtPlayer ? 2.6 : 1.4,
      };
    }),
  );

  context.globalAlpha = 1;
  context.fillStyle = content.orbColour;
  context.beginPath();
  context.arc(0, 0, LABEL_RADIUS, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgb(23 13 30 / 0.35)';
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, 0, LABEL_RADIUS - 4.5, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = COLOURS.background;
  context.font = `800 44px ${DISPLAY_FONT}`;
  context.fillText(String(content.score), 0, 10);
  context.font = `600 13px ${TEXT_FONT}`;
  context.fillText(content.scoreLabel, 0, 32);
  context.restore();
}

/**
 * The logo from index.html: every letter is one thick line split into three grooves. On a plain
 * background, three strokes on top of each other give the same picture as the mask in the SVG.
 */
function drawLogo(context: CanvasRenderingContext2D, centreX: number, top: number, width: number): void {
  const paths = document.querySelectorAll<SVGPathElement>('.logo #letters path');
  const scale = width / 612;
  context.save();
  context.translate(centreX - width / 2, top);
  context.scale(scale, scale);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const element of paths) {
    const [x = 0, y = 0] = (/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(element.getAttribute('transform') ?? '') ?? [])
      .slice(1)
      .map(Number);
    const path = new Path2D(element.getAttribute('d') ?? '');
    context.save();
    context.translate(x, y);
    context.beginPath();
    context.rect(0, 0, 612, 100);
    context.clip();
    for (const [colour, lineWidth] of [[COLOURS.groove, 25], [COLOURS.background, 15], [COLOURS.groove, 5]] as const) {
      context.strokeStyle = colour;
      context.lineWidth = lineWidth;
      context.stroke(path);
    }
    context.restore();
  }
  context.fillStyle = COLOURS.dot;
  for (const cx of [247, 355]) {
    context.beginPath();
    context.arc(cx, 166, 11, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** Draws the picture and packs it as a PNG file, ready for the share sheet. */
export async function createStoryFile(content: StoryContent, fileName: string): Promise<File> {
  await loadStoryFonts(content);
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  drawStory(canvas.getContext('2d')!, content);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The picture could not be created');
  return new File([blob], fileName, { type: 'image/png' });
}
