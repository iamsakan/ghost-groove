/**
 * Draws the app icons and iPhone splash screens and writes them to public/.
 * Only needed again after changing the design: npm run icons
 */
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { SPLASH_SCREENS, splashFile } from './splashScreens.ts';

const PLUM = '#170d1e';
const CREAM = '#fff1d6';
const MINT = '#74f0d8';
const VERMILION = '#ff6a3d';

/** The symbol: a record with three grooves, and a ghost running along the outer one. */
const SYMBOL = `
  <g fill="none" stroke="${CREAM}" stroke-width="11">
    <circle r="58" /><circle r="82" />
    <path d="M0 -106 A106 106 0 1 0 106 0" />
  </g>
  <path d="M0 -106 A106 106 0 0 1 106 0" fill="none" stroke="${VERMILION}" stroke-width="11" />
  <circle cx="75" cy="-75" r="24" fill="${PLUM}" stroke="${VERMILION}" stroke-width="13" />
  <circle r="25" fill="${MINT}" />`;

/** `size` is the share of the shorter side that the symbol fills. */
function createSvg(width: number, height: number, size: number, cornerRadius = 0): string {
  const scale = (Math.min(width, height) * size) / 224;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" rx="${cornerRadius}" fill="${PLUM}" />
  <g transform="translate(${width / 2} ${height / 2}) scale(${scale})">${SYMBOL}
  </g>
</svg>
`;
}

async function writePng(path: string, svg: string): Promise<void> {
  await sharp(Buffer.from(svg)).flatten({ background: PLUM }).png({ palette: true }).toFile(path);
}

await mkdir('public/icons', { recursive: true });
await mkdir('public/splash', { recursive: true });

await writeFile('public/favicon.svg', createSvg(64, 64, 0.84, 14));
await writePng('public/icons/icon-192.png', createSvg(192, 192, 0.74));
await writePng('public/icons/icon-512.png', createSvg(512, 512, 0.74));
// Android may cut this one into any shape, so the symbol keeps a wider margin.
await writePng('public/icons/icon-maskable-512.png', createSvg(512, 512, 0.6));
await writePng('public/icons/apple-touch-icon.png', createSvg(180, 180, 0.74));

for (const screen of SPLASH_SCREENS) {
  const { width, height, pixelRatio } = screen;
  await writePng(
    `public/${splashFile(screen)}`,
    createSvg(width * pixelRatio, height * pixelRatio, 0.38),
  );
}
console.log(`Wrote 5 icons and ${SPLASH_SCREENS.length} splash screens.`);
