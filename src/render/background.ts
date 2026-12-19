import { ARENA_RADIUS } from '../config.ts';
import type { Recording } from '../game/recording.ts';
import { drawGrooves } from './record.ts';
import { COLOURS } from './theme.ts';
import type { View } from './view.ts';

const LINE_SPACING = 6;

/**
 * The empty vinyl record with the grooves pressed so far. It changes only once per loop, so it is
 * drawn into its own canvas and copied every frame, which is much cheaper than drawing it again.
 */
export class Background {
  private readonly layer = document.createElement('canvas');
  private needsRender = true;
  private renderedLoops = 0;

  invalidate(): void {
    this.needsRender = true;
  }

  draw(view: View, history: readonly Recording[], shakeX: number, shakeY: number): void {
    if (this.needsRender || this.renderedLoops !== history.length) {
      this.render(view, history);
      this.needsRender = false;
      this.renderedLoops = history.length;
    }
    view.usePixels();
    view.context.fillStyle = COLOURS.background;
    view.context.fillRect(0, 0, view.canvas.width, view.canvas.height);

    const unit = view.scale * view.pixelRatio;
    const left = view.centreX * view.pixelRatio - this.layer.width / 2 + shakeX * unit;
    const top = view.centreY * view.pixelRatio - this.layer.height / 2 + shakeY * unit;
    view.context.drawImage(this.layer, Math.round(left), Math.round(top));
  }

  private render(view: View, history: readonly Recording[]): void {
    const unit = view.scale * view.pixelRatio;
    const size = Math.ceil((ARENA_RADIUS + 2) * 2 * unit);
    this.layer.width = size;
    this.layer.height = size;
    const context = this.layer.getContext('2d')!;
    context.setTransform(unit, 0, 0, unit, size / 2, size / 2);
    drawEmptyRecord(context, history);
  }
}

/**
 * The vinyl disc with faint grooves for the loops so far, centred on (0, 0) in world units.
 * Also used for the picture of a finished run.
 */
export function drawEmptyRecord(context: CanvasRenderingContext2D, history: readonly Recording[]): void {
  context.beginPath();
  context.arc(0, 0, ARENA_RADIUS, 0, Math.PI * 2);
  context.fillStyle = COLOURS.disc;
  context.fill();
  context.fillStyle = createSheen(context);
  context.fill();

  context.strokeStyle = COLOURS.groove;
  context.lineWidth = 0.6;
  context.globalAlpha = 0.05;
  for (let radius = LINE_SPACING; radius < ARENA_RADIUS; radius += LINE_SPACING) {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
  }

  drawGrooves(
    context,
    history.map((recording) => ({ recording, colour: COLOURS.groove, opacity: 0.1, width: 1.1 })),
  );

  context.strokeStyle = COLOURS.discEdge;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, ARENA_RADIUS, 0, Math.PI * 2);
  context.stroke();
}

/** The two soft cones of light that make a dark disc look like vinyl. */
function createSheen(context: CanvasRenderingContext2D): CanvasGradient {
  const sheen = context.createConicGradient(-0.6, 0, 0);
  const dark = 'rgba(255, 214, 190, 0)';
  const light = 'rgba(255, 214, 190, 0.085)';
  for (const start of [0, 0.5]) {
    sheen.addColorStop(start, dark);
    sheen.addColorStop(start + 0.12, light);
    sheen.addColorStop(start + 0.24, dark);
  }
  sheen.addColorStop(1, dark);
  return sheen;
}
