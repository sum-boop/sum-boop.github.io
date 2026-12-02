import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '@/styles/servicesDark.css';
import '@/styles/pageFixes.css';

gsap.registerPlugin(ScrollTrigger);

type NavTone = 'hero' | 'light' | 'dark';

const SECTION_TONES: readonly {
  id: string;
  tone: NavTone;
  paletteTone: 'light' | 'dark';
}[] = [
  { id: 'hero', tone: 'hero', paletteTone: 'dark' },
  { id: 'scene', tone: 'light', paletteTone: 'light' },
  { id: 'about', tone: 'light', paletteTone: 'light' },
  { id: 'hero-workstation', tone: 'dark', paletteTone: 'dark' },
  { id: 'skills', tone: 'dark', paletteTone: 'dark' },
  { id: 'footprint', tone: 'light', paletteTone: 'light' },
  { id: 'operations', tone: 'light', paletteTone: 'light' },
  { id: 'experience', tone: 'light', paletteTone: 'light' },
  { id: 'certifications', tone: 'light', paletteTone: 'light' },
  { id: 'contact', tone: 'dark', paletteTone: 'dark' },
];

interface PalettePair {
  top: string;
  bottom: string;
}

const SECTION_FINAL_PALETTES: readonly { id: string; palette: PalettePair }[] = [
  { id: 'hero', palette: { top: '#711127', bottom: '#170308' } },
  { id: 'scene', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'about', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'hero-workstation', palette: { top: '#000000', bottom: '#000000' } },
  { id: 'skills', palette: { top: '#000000', bottom: '#000000' } },
  { id: 'footprint', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'operations', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'experience', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'certifications', palette: { top: '#FAFAF7', bottom: '#FAFAF7' } },
  { id: 'contact', palette: { top: '#000000', bottom: '#000000' } },
];

interface TrackedSection {
  el: HTMLElement;
  tone: NavTone;
}

function initNavbarTone(tracked: readonly TrackedSection[]): {
  cleanup: () => void;
  sync: () => void;
} {
  const header = document.getElementById('site-navigation');
  if (!header) {
    return { cleanup: () => {}, sync: () => {} };
  }

  let currentTone: string | null = null;
  let rafId = 0;

  const syncTone = () => {
    rafId = 0;
    if (tracked.length === 0) return;
    const probeY = 36;
    let nextTone: NavTone = tracked[0]?.tone ?? 'hero';

    for (const item of tracked) {
      const rect = item.el.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        nextTone = item.tone;
        break;
      }
      if (rect.top <= probeY) {
        nextTone = item.tone;
      }
    }

    if (currentTone !== nextTone) {
      currentTone = nextTone;
      header.setAttribute('data-nav-tone', nextTone);
    }
  };

  const scheduleSync = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(syncTone);
    }
  };

  syncTone();
  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', scheduleSync, { passive: true });
  ScrollTrigger.addEventListener('refresh', syncTone);

  return {
    sync: syncTone,
    cleanup: () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      ScrollTrigger.removeEventListener('refresh', syncTone);
      header.removeAttribute('data-nav-tone');
    },
  };
}

/*
 * Everything after the About section is code-split (React.lazy), so those <section>s are NOT in the
 * DOM yet when initPagePalette() first runs. Without data-tone they fall back to the root (dark-theme)
 * tokens: white headings on the cream page, white-on-white active tabs, invisible muted dots.
 * This tracker tags every section as soon as it mounts and keeps the nav-tone list in document order.
 */
function createSectionToneTracker(
  onSectionFound: (id: string, el: HTMLElement) => void,
  onAssigned: () => void,
): {
  tracked: TrackedSection[];
  stop: () => void;
} {
  const tracked: TrackedSection[] = [];
  const tagged = new Set<HTMLElement>();
  const announced = new Set<string>();
  let observer: MutationObserver | null = null;
  let rafId = 0;

  const assign = () => {
    rafId = 0;
    let found = 0;
    tracked.length = 0;

    for (const entry of SECTION_TONES) {
      const el = document.getElementById(entry.id);
      if (!el) continue;
      found += 1;
      if (el.getAttribute('data-tone') !== entry.paletteTone) {
        el.setAttribute('data-tone', entry.paletteTone);
      }
      tagged.add(el);
      tracked.push({ el, tone: entry.tone });
      if (!announced.has(entry.id)) {
        announced.add(entry.id);
        onSectionFound(entry.id, el);
      }
    }

    onAssigned();

    if (found === SECTION_TONES.length) {
      observer?.disconnect();
      observer = null;
    }
  };

  const schedule = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(assign);
    }
  };

  assign();

  if (announced.size < SECTION_TONES.length && typeof MutationObserver !== 'undefined') {
    const root = document.getElementById('main-content') ?? document.body;
    observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });
  }

  return {
    tracked,
    stop: () => {
      observer?.disconnect();
      observer = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      for (const el of tagged) {
        el.removeAttribute('data-tone');
      }
      tagged.clear();
    },
  };
}

export function initPagePalette(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedTriggers: ScrollTrigger[] = [];

  const pageBg = document.getElementById('page-bg');

  const applyPalette = (top: string, bottom: string) => {
    pageBg?.style.setProperty('--bg-top', top);
    pageBg?.style.setProperty('--bg-bottom', bottom);
  };

  // Reduced motion: no scrubbed colour animation, just switch the page colour when a section is reached.
  const registerReducedTrigger = (id: string, sectionEl: HTMLElement) => {
    if (!prefersReduced || !pageBg) return;
    const entry = SECTION_FINAL_PALETTES.find((item) => item.id === id);
    if (!entry) return;

    reducedTriggers.push(
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top 60%',
        end: 'bottom 40%',
        onEnter: () => applyPalette(entry.palette.top, entry.palette.bottom),
        onEnterBack: () => applyPalette(entry.palette.top, entry.palette.bottom),
      }),
    );

    const viewportFocusY = window.innerHeight * 0.45;
    const rect = sectionEl.getBoundingClientRect();
    if (rect.top <= viewportFocusY && rect.bottom >= viewportFocusY) {
      applyPalette(entry.palette.top, entry.palette.bottom);
    }
  };

  let syncNav: () => void = () => {};
  const toneTracker = createSectionToneTracker(registerReducedTrigger, () => syncNav());
  const navTone = initNavbarTone(toneTracker.tracked);
  syncNav = navTone.sync;

  const cleanupAll = (revert?: () => void) => () => {
    toneTracker.stop();
    navTone.cleanup();
    for (const st of reducedTriggers) {
      st.kill();
    }
    revert?.();
  };

  if (!pageBg) {
    return cleanupAll();
  }

  applyPalette('#711127', '#170308');

  if (prefersReduced) {
    return cleanupAll();
  }

  const ctx = gsap.context(() => {
    const heroEl = document.getElementById('hero');
    const sceneEl = document.getElementById('scene');

    if (heroEl) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      heroTl
        .fromTo(
          pageBg,
          { '--bg-top': '#711127', '--bg-bottom': '#170308' },
          { '--bg-top': '#B0193C', '--bg-bottom': '#5A0C1E', duration: 0.42, ease: 'none' },
        )
        .to(pageBg, {
          '--bg-top': '#E47F97',
          '--bg-bottom': '#E47F97',
          duration: 0.58,
          ease: 'none',
        });
    }

    if (sceneEl) {
      gsap.fromTo(
        pageBg,
        { '--bg-top': '#E47F97', '--bg-bottom': '#E47F97' },
        {
          '--bg-top': '#FAFAF7',
          '--bg-bottom': '#FAFAF7',
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: sceneEl,
            start: 'top top',
            end: 'top+=10% top',
            scrub: true,
          },
        },
      );
    }
  });

  return cleanupAll(() => ctx.revert());
}
