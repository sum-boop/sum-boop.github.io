/*
 * Smoothness helpers that run once, before React renders.
 *
 * - applyPerfTier(): flags phones, tablets and weaker machines with `html.perf-lite`. pageFixes.css uses it to
 *   switch off the costliest decorative effects (full-page blend badge, grain overlays, backdrop blur on cards,
 *   spinning blended streaks) so scrolling stays at the display's refresh rate.
 * - loadDisplayFontWeights(): the bold serif-italic accent weights are fetched without blocking first paint.
 */

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

const DISPLAY_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@1,6..72,600;1,6..72,700&display=swap';

export function detectLowPower(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithHints;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const fewCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const saveData = nav.connection?.saveData === true;
  return coarsePointer || fewCores || lowMemory || saveData;
}

export function applyPerfTier(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('perf-lite', detectLowPower());
}

export function loadDisplayFontWeights(): void {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[data-display-fonts]')) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = DISPLAY_FONT_HREF;
  // media="print" keeps the request off the render-blocking path; it is switched to "all" once loaded.
  link.media = 'print';
  link.dataset.displayFonts = 'true';
  link.addEventListener(
    'load',
    () => {
      link.media = 'all';
    },
    { once: true },
  );
  document.head.appendChild(link);
}
