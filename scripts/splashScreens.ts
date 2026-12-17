/**
 * iPhones only show a splash screen if there is an image in exactly the size of their screen.
 * Android creates its own from the manifest. Sizes are in CSS pixels, portrait.
 */
export interface SplashScreen {
  width: number;
  height: number;
  pixelRatio: number;
}

export const SPLASH_SCREENS: readonly SplashScreen[] = [
  { width: 375, height: 667, pixelRatio: 2 }, // SE, 8
  { width: 414, height: 896, pixelRatio: 2 }, // XR, 11
  { width: 375, height: 812, pixelRatio: 3 }, // X, XS, 11 Pro, 12 mini, 13 mini
  { width: 414, height: 896, pixelRatio: 3 }, // XS Max, 11 Pro Max
  { width: 390, height: 844, pixelRatio: 3 }, // 12, 13, 14
  { width: 428, height: 926, pixelRatio: 3 }, // 12 to 13 Pro Max, 14 Plus
  { width: 393, height: 852, pixelRatio: 3 }, // 14 Pro, 15, 16
  { width: 430, height: 932, pixelRatio: 3 }, // 14 Pro Max, 15 Plus, 16 Plus
  { width: 402, height: 874, pixelRatio: 3 }, // 16 Pro, 17
  { width: 420, height: 912, pixelRatio: 3 }, // Air
  { width: 440, height: 956, pixelRatio: 3 }, // 16 Pro Max, 17 Pro Max
];

export function splashFile({ width, height, pixelRatio }: SplashScreen): string {
  return `splash/${width * pixelRatio}x${height * pixelRatio}.png`;
}
