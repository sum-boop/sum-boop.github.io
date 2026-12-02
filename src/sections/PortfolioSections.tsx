import { Suspense, lazy, memo } from 'react';
import { About } from '@/components/About';
import { Hero } from '@/components/Hero';
import { OrbScene } from '@/components/OrbScene';
import type { ThemeMode } from '@/hooks/useTheme';
import { PageTransition } from '@/motion';
import type { DeploymentBriefing } from '@/types/portfolio';

const WorkstationBand = lazy(() =>
  import('@/components/WorkstationBand').then((m) => ({ default: m.WorkstationBand })),
);
const Skills = lazy(() =>
  import('@/components/Skills').then((m) => ({ default: m.Skills })),
);
const Footprint = lazy(() =>
  import('@/components/Footprint').then((m) => ({ default: m.Footprint })),
);
const Deployments = lazy(() =>
  import('@/components/Deployments').then((m) => ({ default: m.Deployments })),
);
const Experience = lazy(() =>
  import('@/components/Experience').then((m) => ({ default: m.Experience })),
);
const Credentials = lazy(() =>
  import('@/components/Credentials').then((m) => ({ default: m.Credentials })),
);
const Contact = lazy(() =>
  import('@/components/Contact').then((m) => ({ default: m.Contact })),
);

// Each lazy section commits as soon as its own chunk arrives instead of all seven at once, which keeps
// the main thread free while the page loads. The placeholder is short so the page does not jump as they resolve.
function SectionFallback() {
  return <div aria-hidden="true" style={{ minHeight: '20vh' }} />;
}

interface PortfolioSectionsProps {
  theme: ThemeMode;
  onOpenDeployment: (deployment: DeploymentBriefing) => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onOpenPalette: () => void;
}

export const PortfolioSections = memo(function PortfolioSections({
  theme,
  onOpenDeployment,
  onToggleTheme,
  onOpenPalette,
}: PortfolioSectionsProps) {
  return (
    <PageTransition>
      <main id="main-content" tabIndex={-1}>
        <Hero onOpenPalette={onOpenPalette} onToggleTheme={onToggleTheme} theme={theme} />
        <OrbScene />
        <About />
        <Suspense fallback={<SectionFallback />}>
          <WorkstationBand onOpenPalette={onOpenPalette} theme={theme} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Skills />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Footprint theme={theme} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Deployments onOpen={onOpenDeployment} />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Experience />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Credentials />
        </Suspense>
        <Suspense fallback={<SectionFallback />}>
          <Contact />
        </Suspense>
      </main>
    </PageTransition>
  );
}
);
