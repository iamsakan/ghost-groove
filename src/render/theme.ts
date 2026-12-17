/** Colours used on the canvas. The same values are declared for the screens in style.css. */
export const COLOURS = {
  background: '#170d1e',
  disc: '#291835',
  discEdge: '#3a2549',
  groove: '#fff1d6',
  dot: '#74f0d8',
  ghost: '#ff6a3d',
  ghostCore: '#2a1220',
  eraser: '#c9a8ff',
} as const;

const PRISM_SECONDS = 6;
/** A limited number of tints, because the glow of every colour is kept in memory. */
const PRISM_TINTS = 24;

/** The prism orb drifts between light blue and pink, and stays away from the colour of ghosts. */
export function prismColour(seconds: number): string {
  const wave = 0.5 + 0.5 * Math.sin((seconds / PRISM_SECONDS) * Math.PI * 2);
  const tint = Math.round(wave * PRISM_TINTS) / PRISM_TINTS;
  return `hsl(${Math.round(190 + 130 * tint)}, 100%, 84%)`;
}
