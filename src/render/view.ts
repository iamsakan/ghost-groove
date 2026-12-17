import { ARENA_RADIUS } from '../config.ts';

/** Room around the arena for the waveform on the rim, in world units. */
const RIM_SPACE = 20;
/** Sharper than this is not visible, but costs frame rate. */
const MAX_PIXEL_RATIO = 3;

/**
 * Knows how the arena sits on the screen. World (0, 0) is the centre of the arena.
 * The position is also published as CSS variables, so HTML screens can align with the arena.
 */
export class View {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  pixelRatio = 1;
  /** CSS pixels per world unit. */
  scale = 1;
  centreX = 0;
  centreY = 0;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D is not available');
    this.canvas = canvas;
    this.context = context;
  }

  /** Reads the available space again. `top` and `bottom` are kept free for the interface. */
  resize(top: number, bottom: number): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);

    const free = this.height - top - bottom;
    const diameter = Math.max(120, Math.min(this.width - 4, free));
    this.scale = diameter / (2 * (ARENA_RADIUS + RIM_SPACE));
    this.centreX = this.width / 2;
    this.centreY = top + free / 2;

    const style = document.documentElement.style;
    style.setProperty('--arena-y', `${this.centreY}px`);
    style.setProperty('--arena-unit', `${this.scale}px`);
  }

  /** From here on, drawing uses world units. */
  useWorldUnits(shakeX: number, shakeY: number): void {
    const factor = this.scale * this.pixelRatio;
    this.context.setTransform(
      factor,
      0,
      0,
      factor,
      (this.centreX + shakeX * this.scale) * this.pixelRatio,
      (this.centreY + shakeY * this.scale) * this.pixelRatio,
    );
  }

  /** From here on, drawing uses canvas pixels. */
  usePixels(): void {
    this.context.setTransform(1, 0, 0, 1, 0, 0);
  }
}
