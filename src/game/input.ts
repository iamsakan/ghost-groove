import type { Point } from './math.ts';

const KEY_DIRECTIONS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

/**
 * Turns touch, mouse and keyboard into relative movement.
 *
 * Only one finger steers at a time. A second finger is ignored until the first one lifts, so an
 * accidental touch cannot make the orb jump. A mouse steers without a pressed button.
 */
export class Input {
  private readonly onMove: (dx: number, dy: number) => void;
  private readonly onPress: () => void;
  private activePointer: number | null = null;
  private last: Point | null = null;
  private heldKeys = new Set<string>();

  /** `onMove` receives CSS pixels. `onPress` is called when the canvas is touched or clicked. */
  constructor(canvas: HTMLCanvasElement, onMove: (dx: number, dy: number) => void, onPress: () => void) {
    this.onMove = onMove;
    this.onPress = onPress;

    canvas.addEventListener('pointerdown', (event) => this.pointerDown(canvas, event));
    canvas.addEventListener('pointermove', (event) => this.pointerMove(event));
    canvas.addEventListener('pointerup', (event) => this.pointerEnd(event));
    canvas.addEventListener('pointercancel', (event) => this.pointerEnd(event));
    canvas.addEventListener('pointerleave', (event) => this.pointerEnd(event));

    // Safari on iPhone still scrolls, zooms and shows the text magnifier without this.
    canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
    canvas.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    document.addEventListener('gesturestart', (event) => event.preventDefault());

    window.addEventListener('keydown', (event) => {
      if (!(event.code in KEY_DIRECTIONS) || event.ctrlKey || event.metaKey || event.altKey) return;
      this.heldKeys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.heldKeys.delete(event.code));
    window.addEventListener('blur', () => this.release());
  }

  /** Forgets everything that is held down. Call when the game loses control, such as on pause. */
  release(): void {
    this.heldKeys.clear();
    this.activePointer = null;
    this.last = null;
  }

  /** Direction of the held arrow keys with length 1, or (0, 0). */
  get keyboardDirection(): Point {
    let x = 0;
    let y = 0;
    for (const key of this.heldKeys) {
      x += KEY_DIRECTIONS[key]!.x;
      y += KEY_DIRECTIONS[key]!.y;
    }
    const length = Math.hypot(x, y);
    return length === 0 ? { x: 0, y: 0 } : { x: x / length, y: y / length };
  }

  private pointerDown(canvas: HTMLCanvasElement, event: PointerEvent): void {
    if (this.activePointer !== null && event.pointerType !== 'mouse') return;
    this.activePointer = event.pointerId;
    this.last = { x: event.clientX, y: event.clientY };
    // Keeps the drag alive when the finger slides over a button.
    canvas.setPointerCapture(event.pointerId);
    this.onPress();
  }

  private pointerMove(event: PointerEvent): void {
    const isMouse = event.pointerType === 'mouse';
    if (!isMouse && event.pointerId !== this.activePointer) return;
    if (this.last) this.onMove(event.clientX - this.last.x, event.clientY - this.last.y);
    this.last = { x: event.clientX, y: event.clientY };
  }

  private pointerEnd(event: PointerEvent): void {
    if (event.pointerType === 'mouse') {
      // A released button must not stop the mouse from steering, but leaving the window does.
      if (event.type === 'pointerleave') this.last = null;
      this.activePointer = null;
      return;
    }
    if (event.pointerId !== this.activePointer) return;
    this.activePointer = null;
    this.last = null;
  }
}
