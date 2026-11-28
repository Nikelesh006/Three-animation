import React, { useState, useEffect, useRef, Suspense } from 'react';
import { SKILL_CATEGORIES, HEADLINE as DEFAULT_HEADLINE } from './constants/skillsData';
import { Box, Trophy, ArrowLeft } from 'lucide-react';

// Standalone App Configuration Constants
export const TITLE = 'MS Dhoni, a 3D gallery';
export const HEADLINE = DEFAULT_HEADLINE;
export const PORTFOLIO_URL = ''; // Hidden when empty; fill with portfolio URL when deployed

// Lazy-load the heavy 3D gallery bundle
const SkillsGallery3D = React.lazy(() => import('./components/SkillsGallery3D'));

/**
 * Square Down Arrow Icon for wordmark
 */
function SquareDownArrowIcon({ className = 'w-7 h-7' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" />
      <path d="M12 6.5v11M7.5 13l4.5 4.5 4.5-4.5" />
    </svg>
  );
}

/**
 * Loading skeleton fallback while the 3D canvas bundle downloads
 */
function SkillsLoadingFallback() {
  return (
    <div className="absolute inset-0 w-full h-full bg-[#f5f5f2] flex flex-col items-center justify-center p-6 text-neutral-800 z-10">
      <div className="w-12 h-12 rounded-full border-2 border-neutral-300 border-t-neutral-800 animate-spin mb-4" />
      <span className="font-mono text-sm tracking-wide text-neutral-800 font-semibold">
        Loading 3D Trophy Gallery...
      </span>
      <span className="font-mono text-xs text-neutral-500 mt-1">
        Preparing MS Dhoni architectural showcase & 3D trophies
      </span>
    </div>
  );
}

/**
 * Accessible 2D Card Grid Fallback for Mobile (< 640px), Reduced Motion, or List Mode
 */
function SkillsCardGrid({ categories }) {
  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-6">
      {categories.map((category) => (
        <div
          key={category.id}
          className="group relative flex flex-col justify-between p-5 sm:p-6 rounded-2xl bg-neutral-50 border border-neutral-200/80 hover:border-neutral-400 hover:shadow-md transition-all duration-200"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200/60 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                <span className="font-mono text-xs uppercase tracking-wider text-neutral-500 font-semibold">
                  Trophy Exhibit // {category.id}
                </span>
              </div>
              <span className="text-[11px] font-mono text-amber-700 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-600" />
                <span>ICC Champion</span>
              </span>
            </div>

            <div className="flex gap-4 items-start mt-2">
              {category.image && (
                <img
                  src={category.image}
                  alt={category.title}
                  className="w-20 h-24 object-cover rounded-lg border border-neutral-300 shadow-xs shrink-0"
                  loading="lazy"
                />
              )}
              <div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900">
                  {category.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 mt-1 leading-relaxed">
                  {category.description}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 font-mono">
              {category.highlights?.map((item) => (
                <div key={item.label} className="flex flex-col text-xs bg-white p-2.5 rounded-lg border border-neutral-200/60">
                  <span className="text-neutral-500 text-[10px] uppercase font-bold tracking-wider">{item.label}</span>
                  <span className="text-neutral-900 font-semibold mt-0.5">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-neutral-200/60 flex flex-wrap gap-1.5">
            {category.tags?.map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-neutral-600"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Standalone Dhoni 3D Gallery App
 */
export default function App() {
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'list'
  const [isExpanded, setIsExpanded] = useState(false);

  // Responsive state
  const [windowWidth, setWindowWidth] = useState(() => {
    if (typeof window === 'undefined') return 1200;
    return window.innerWidth;
  });

  const isSmallScreen = windowWidth < 640;
  const isNarrowDesktop = windowWidth < 900;

  const [isReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  });

  const [hasWebGL] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      const canvas = document.createElement('canvas');
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const show3D =
    viewMode === '3d' &&
    !isSmallScreen &&
    !isReducedMotion &&
    hasWebGL;

  return (
    <main className="relative w-full h-[100dvh] min-h-[100dvh] overflow-hidden bg-[#f5f5f3] select-none font-sans">
      {/* Optional Corner Link Back to Portfolio */}
      {PORTFOLIO_URL && (
        <a
          href={PORTFOLIO_URL}
          className="fixed top-4 left-4 z-50 px-3.5 py-1.5 text-xs font-mono bg-white/90 hover:bg-white text-neutral-800 rounded-md border border-neutral-300 backdrop-blur-xs transition-colors inline-flex items-center gap-1.5 shadow-sm"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Back to Portfolio"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to portfolio</span>
        </a>
      )}

      {show3D ? (
        <div className="relative w-full h-full">
          {/* LEFT PANEL: 50% Desktop width / Split intro */}
          <div
            className={`${
              isNarrowDesktop && !isExpanded
                ? 'relative w-full px-[5vw] pt-12 pb-8'
                : 'absolute top-0 left-0 w-full min-[900px]:w-1/2 h-full z-10'
            } bg-[#f5f5f3] flex flex-col justify-between px-[5vw] py-[6vh] transition-all duration-[800ms] ease-[cubic-bezier(0.65,0,0.35,1)]`}
            style={{
              transform: isExpanded ? 'translateX(-40px)' : 'none',
              opacity: isExpanded ? 0 : 1,
              pointerEvents: isExpanded ? 'none' : 'auto'
            }}
          >
            {/* Wordmark & Title */}
            <div className="w-full flex flex-col items-start select-none">
              <div
                className="flex flex-col items-start leading-[0.9] tracking-[-0.04em] font-black uppercase text-black"
                style={{ fontSize: 'clamp(40px, 5vw, 96px)' }}
              >
                <div className="flex items-center">
                  <span>DHONI</span>
                  <SquareDownArrowIcon className="ml-3 sm:ml-4 w-[0.52em] h-[0.52em] text-black shrink-0" />
                </div>
                <span>GALLERY</span>
              </div>
              <p className="font-mono text-xs text-neutral-500 uppercase tracking-widest mt-3 font-semibold">
                {TITLE}
              </p>
            </div>

            {/* Headline */}
            <div className="w-full my-auto py-6 sm:py-8">
              <h1
                className="font-bold text-black tracking-[-0.03em] leading-[1.08] max-w-[90%]"
                style={{
                  fontSize: isNarrowDesktop
                    ? 'clamp(26px, 7vw, 40px)'
                    : 'clamp(32px, 3.9vw, 76px)'
                }}
              >
                {HEADLINE}
              </h1>
            </div>

            {/* Bottom Actions */}
            <div className="w-full flex items-center justify-end gap-3.5 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="py-[14px] px-[18px] bg-white text-black hover:bg-neutral-100 border border-black rounded-none font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
                style={{ fontSize: 'clamp(13px, 1vw, 17px)' }}
                aria-label="Open trophy archive list view"
              >
                Trophy archive
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="py-[14px] px-[18px] bg-black text-white hover:bg-neutral-800 border border-black rounded-none font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer inline-flex items-center justify-center shadow-xs focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
                style={{ fontSize: 'clamp(13px, 1vw, 17px)' }}
                aria-label="Enter interactive 3D gallery"
              >
                Enter 3D Gallery
              </button>
            </div>
          </div>

          {/* RIGHT HALF: 3D GALLERY CANVAS (Expands to 100% on enter) */}
          <div
            className={`${
              isNarrowDesktop && !isExpanded
                ? 'relative w-full h-[60vh] overflow-hidden'
                : 'absolute top-0 bottom-0 overflow-hidden'
            } transition-all duration-[800ms] ease-[cubic-bezier(0.65,0,0.35,1)]`}
            style={
              isNarrowDesktop && !isExpanded
                ? {}
                : {
                    left: isExpanded ? '0%' : '50%',
                    width: isExpanded ? '100%' : '50%',
                    height: '100%',
                    zIndex: isExpanded ? 30 : 0
                  }
            }
          >
            <Suspense fallback={<SkillsLoadingFallback />}>
              <SkillsGallery3D
                isVisible={true}
                isExpanded={isExpanded}
                isTablet={isNarrowDesktop}
                onEnter={() => setIsExpanded(true)}
                onExit={() => setIsExpanded(false)}
              />
            </Suspense>
          </div>
        </div>
      ) : (
        /* 2D Fallback Card Grid */
        <div className="w-full h-full overflow-y-auto px-[5vw] py-12 flex flex-col items-start justify-start">
          <div className="w-full flex flex-col gap-6 mb-8">
            <div className="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div
                className="flex flex-col items-start leading-[0.9] tracking-[-0.04em] font-black uppercase text-black select-none"
                style={{ fontSize: 'clamp(40px, 5vw, 96px)' }}
              >
                <div className="flex items-center">
                  <span>DHONI</span>
                  <SquareDownArrowIcon className="ml-3 sm:ml-4 w-[0.52em] h-[0.52em] text-black shrink-0" />
                </div>
                <span>GALLERY</span>
              </div>

              {!isSmallScreen && !isReducedMotion && hasWebGL && (
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className="py-[12px] px-[16px] bg-black text-white hover:bg-neutral-800 border border-black rounded-none font-mono uppercase tracking-wider text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 shadow-xs"
                  aria-label="Switch back to 3D gallery view"
                >
                  <Box className="w-3.5 h-3.5 text-white" />
                  <span>Back to 3D gallery</span>
                </button>
              )}
            </div>

            <h1
              className="font-bold text-black tracking-[-0.03em] leading-[1.08] max-w-[90%]"
              style={{ fontSize: 'clamp(28px, 4vw, 56px)' }}
            >
              {HEADLINE}
            </h1>
          </div>

          <SkillsCardGrid categories={SKILL_CATEGORIES} />
        </div>
      )}
    </main>
  );
}
