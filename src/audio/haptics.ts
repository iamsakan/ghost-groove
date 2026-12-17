/** Vibration patterns in milliseconds: on, off, on, ... */
const PATTERNS = {
  dot: [8],
  loop: [18],
  erase: [12, 30, 12, 30, 24],
  death: [50, 40, 90],
};

/** False on iPhone, where browsers cannot vibrate, and on most computers. */
export const hapticsSupported =
  typeof navigator.vibrate === 'function' && window.matchMedia('(pointer: coarse)').matches;

export class Haptics {
  enabled = true;

  play(name: keyof typeof PATTERNS): void {
    if (this.enabled && hapticsSupported) navigator.vibrate(PATTERNS[name]);
  }
}
