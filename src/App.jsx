import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { SKILL_CATEGORIES, HEADLINE as DEFAULT_HEADLINE } from './constants/skillsData';
import { Box, Trophy, ArrowLeft, ArrowRight } from 'lucide-react';
import PageTransition from './components/PageTransition';
import dhoniPortraitUrl from './assets/dhoni-cutout.png';
import dhoniIndiaPortraitUrl from './assets/dhoni-india-cutout.png';
import dhoni2019PortraitUrl from './assets/dhoni-2019-cutout.png';
import p01 from './assets/gallery/web/photo-01.webp';
import p02 from './assets/gallery/web/photo-02.webp';
import p03 from './assets/gallery/web/photo-03.webp';
import p04 from './assets/gallery/web/photo-04.webp';
import p05 from './assets/gallery/web/photo-05.webp';
import p06 from './assets/gallery/web/photo-06.webp';
import p07 from './assets/gallery/web/photo-07.webp';
import p08 from './assets/gallery/web/photo-08.webp';
import p09 from './assets/gallery/web/photo-09.webp';

// Standalone App Configuration Constants
export const TITLE = 'MS Dhoni, a 3D gallery';
export const HEADLINE = DEFAULT_HEADLINE;
export const PORTFOLIO_URL = ''; // Hidden when empty; fill with portfolio URL when deployed

// Nakula-inspired Preloader & Slide-Up Transition Config
export const TRANSITION_CONFIG = {
  playOnLoad: true,
  logoSrc: '',            // Provide an image URL to replace the default DHONI 07 mark
  logoWidth: 253,         // px
  coverDuration: 1.4,     // seconds
  logoHold: 0.45,         // seconds
  slideUpDuration: 0.85,  // seconds
  panelColor: '#f5c518'   // bold yellow accent color
};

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
 * Full-screen Yellow Home Page shown before the split-screen 3D gallery
 */
/**
 * Smooth 3D Concave (Rotunda) Carousel that drifts right-to-left and pauses on hover
 */
function ConcaveCarousel({ cards }) {
  const containerRef = useRef(null);
  const cardRefs = useRef([]);
  const isPausedRef = useRef(false);
  const offsetRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const total = cards.length;
    const stepDeg = 24; // balanced angular spacing between cards
    const speedCardsPerSec = 0.2; // smooth right-to-left drift
    let lastTime = performance.now();
    let rafId;

    const updateCards = (offset) => {
      const containerW = containerRef.current?.clientWidth || 1280;
      const cardW = Math.max(180, Math.min(310, containerW * 0.22));
      const radius = Math.max(cardW * 2.9, Math.min(1080, containerW * 0.84));

      for (let i = 0; i < total; i++) {
        // Signed wrapped slot relative to center (0 = center, >0 = right, <0 = left)
        let diff = (i - offset) % total;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        const deg = diff * stepDeg;
        const rad = (deg * Math.PI) / 180;
        const absDeg = Math.abs(deg);

        // Inside-the-cylinder concave coordinates
        const x = Math.sin(rad) * radius;
        const z = (1 - Math.cos(rad)) * radius;
        const rotateY = -deg;

        // Smooth fade out toward the far left/right edges
        const visible = absDeg < 76;
        const opacity = visible
          ? Math.max(0, Math.min(1, 1 - Math.max(0, (absDeg - 48) / 26)))
          : 0;

        const transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg)`;

        const el = cardRefs.current[i];
        if (el) {
          el.style.width = `${cardW.toFixed(0)}px`;
          el.style.transform = transform;
          el.style.opacity = opacity.toFixed(3);
          el.style.visibility = visible ? 'visible' : 'hidden';
          el.style.zIndex = String(Math.round(100 + absDeg));
        }
      }
    };

    // Initial layout
    updateCards(offsetRef.current);

    if (prefersReduced) return undefined;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPausedRef.current) {
        offsetRef.current = (offsetRef.current + speedCardsPerSec * dt) % total;
      }

      updateCards(offsetRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cards.length]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        isPausedRef.current = true;
      }}
      onMouseLeave={() => {
        isPausedRef.current = false;
      }}
      className="relative w-full h-[240px] sm:h-[300px] lg:h-[340px] overflow-hidden cursor-grab"
      style={{
        perspective: '1100px',
        perspectiveOrigin: '50% 50%'
      }}
      aria-label="MS Dhoni concave photo gallery carousel"
    >
      <div
        className="absolute inset-0"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {cards.map((card, idx) => (
          <div
            key={idx}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="group absolute left-1/2 top-1/2 aspect-[16/10] rounded-xl sm:rounded-2xl overflow-hidden bg-neutral-900 border border-white/15 will-change-transform"
            style={{
              width: 'clamp(180px, 22vw, 310px)',
              transformOrigin: '50% 50%',
              backfaceVisibility: 'hidden'
            }}
          >
            <img
              src={card.src}
              alt={card.alt}
              className="w-full h-full object-cover object-[50%_20%] brightness-[0.9] contrast-[1.05] transition-all duration-300 group-hover:brightness-105"
              loading="eager"
              draggable={false}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Cinematic Dark Hero Home Page with 3D concave photo carousel behind centered Dhoni cutout
 */
function HomePage({ onEnter }) {
  const [heroIndex, setHeroIndex] = useState(0); // 0: CSK yellow, 1: long-hair India, 2: 2019 WC India
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef(null);

  const heroImages = [
    { src: dhoniPortraitUrl, alt: 'MS Dhoni in CSK jersey' },
    { src: dhoniIndiaPortraitUrl, alt: 'MS Dhoni in Team India jersey' },
    { src: dhoni2019PortraitUrl, alt: 'MS Dhoni in 2019 World Cup jersey' }
  ];

  const handleWheel = useCallback((e) => {
    const now = performance.now();
    if (now - wheelLockRef.current < 450) return;
    if (Math.abs(e.deltaY) < 18) return;

    if (e.deltaY > 0) {
      setHeroIndex((prev) => Math.min(2, prev + 1));
      wheelLockRef.current = now;
    } else if (e.deltaY < 0) {
      setHeroIndex((prev) => Math.max(0, prev - 1));
      wheelLockRef.current = now;
    }
  }, []);

  const handleTouchStart = useCallback((e) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  }, []);

  const handleTouchEnd = useCallback((e) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const delta = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(delta) < 35) return;
    setHeroIndex((prev) => (delta > 0 ? Math.min(2, prev + 1) : Math.max(0, prev - 1)));
  }, []);

  const stripCards = [
    { src: p01, alt: 'World Cup Glory' },
    { src: p02, alt: 'T20 Triumph' },
    { src: p03, alt: 'Yellow Pride' },
    { src: p04, alt: 'Lightning Reflexes' },
    { src: p05, alt: 'Captain Cool' },
    { src: p06, alt: 'Brothers in Arms' },
    { src: p07, alt: 'Immortal Six' },
    { src: p08, alt: 'CSK Champions' },
    { src: p09, alt: 'Team India Euphoria' }
  ];

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-full bg-[#121110] text-white overflow-hidden select-none flex flex-col justify-end"
    >
      {/* Subtle ambient grey backdrop glow */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 52% at 50% 38%, rgba(160, 160, 160, 0.12), rgba(18, 17, 16, 0) 70%)'
        }}
      />

      {/* 1. Concave 3D Rotunda Photo Carousel (drifts right-to-left, pauses on hover) */}
      <div className="absolute inset-x-0 top-[9%] sm:top-[8%] z-[2]">
        <ConcaveCarousel cards={stripCards} />
      </div>

      {/* Horizontal side vignette fading outer edges into #121110 */}
      <div
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'linear-gradient(90deg, #121110 0%, rgba(18,17,16,0.5) 6%, rgba(18,17,16,0) 18%, rgba(18,17,16,0) 82%, rgba(18,17,16,0.5) 94%, #121110 100%)'
        }}
      />

      {/* Soft grey studio backlight halo strictly behind the portrait & photo strip */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 30% 42% at 50% 42%, rgba(185, 185, 185, 0.28) 0%, rgba(120, 120, 120, 0.15) 36%, rgba(18, 17, 16, 0) 72%)'
        }}
        aria-hidden="true"
      />

      {/* 2. Central MS Dhoni Cutout Portraits (smooth crossfade on scroll) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[6%] sm:top-[5%] flex items-end justify-center z-10"
        aria-hidden="true"
      >
        <div className="relative h-full w-full flex items-end justify-center">
          {heroImages.map((hero, idx) => {
            const isActive = heroIndex === idx;
            return (
              <img
                key={idx}
                src={hero.src}
                alt={hero.alt}
                className="absolute bottom-0 h-[92%] sm:h-[96%] w-auto max-w-none object-contain object-bottom transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  opacity: isActive ? 1 : 0,
                  transform: isActive
                    ? 'translate3d(0, 0px, 0) scale(1)'
                    : `translate3d(0, ${idx > heroIndex ? 28 : -28}px, 0) scale(0.97)`,
                  filter:
                    'brightness(0.95) contrast(1.08) saturate(0.96) drop-shadow(0 0 38px rgba(175, 175, 175, 0.26)) drop-shadow(0 24px 60px rgba(0, 0, 0, 0.85))'
                }}
                draggable={false}
              />
            );
          })}
          {/* Soft dark fade melting lower torso seamlessly into hero backdrop */}
          <div
            className="absolute inset-x-0 bottom-0 h-[44%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,17,16,0) 0%, rgba(18,17,16,0.68) 46%, rgba(18,17,16,0.96) 80%, #121110 100%)'
            }}
          />
        </div>
      </div>

      {/* Subtle Scroll / Portrait Switch Indicator on Right Edge */}
      <div className="absolute right-5 sm:right-7 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2.5">
        {heroImages.map((hero, idx) => {
          const isActive = heroIndex === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setHeroIndex(idx)}
              aria-label={`Show ${hero.alt}`}
              aria-pressed={isActive}
              className={`w-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                isActive ? 'h-6 bg-white' : 'h-1.5 bg-white/35 hover:bg-white/65'
              }`}
            />
          );
        })}
      </div>

      {/* 3. Foreground Lower Editorial Typography & CTA */}
      <div className="relative z-20 w-full max-w-[1120px] mx-auto px-6 sm:px-10 pb-8 sm:pb-12 pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
        {/* Left: Eyebrow + Serif Title + Pill CTA */}
        <div className="flex flex-col items-start">
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-white/55 font-medium mb-3">
            No. 07 · Captain Cool
          </span>

          <h1
            className="font-normal text-white tracking-[-0.025em] leading-[1.02]"
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 'clamp(42px, 5.4vw, 76px)'
            }}
          >
            <span className="block">MS Dhoni</span>
            <span className="block">Legacy Gallery</span>
          </h1>

          <button
            type="button"
            onClick={onEnter}
            className="mt-6 group inline-flex items-center gap-3 pl-2 pr-5 py-2 rounded-full bg-white text-[#121110] hover:bg-neutral-200 font-medium text-xs sm:text-sm tracking-[-0.01em] transition-all duration-200 shadow-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-3"
            aria-label="Enter 3D Trophy Gallery"
          >
            <span className="w-7 h-7 rounded-full bg-[#121110] text-white flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <span>Enter gallery</span>
          </button>
        </div>

        {/* Right: Italic Serif Quote + Minimal SVG Signature */}
        <div className="flex flex-col items-start sm:items-start max-w-[340px] sm:pb-1">
          <p
            className="text-sm sm:text-[15px] leading-[1.45] text-white/55 italic"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            &ldquo;Process matters more than results —{' '}
            <span className="text-white/90 not-italic font-medium">
              calm under pressure, built for glory,
            </span>{' '}
            a legacy etched in gold.&rdquo;
          </p>

          {/* Minimal handwritten-style SVG signature */}
          <svg
            className="mt-4 w-28 sm:w-32 h-auto text-white/85"
            viewBox="0 0 180 44"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 34 C14 14, 24 6, 26 24 C28 12, 38 6, 40 28 C42 20, 50 18, 52 24 C56 26, 62 10, 66 28 C70 22, 78 20, 82 26 C92 22, 118 20, 166 22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18 39 C58 34, 110 30, 152 30"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

/**
 * Standalone Dhoni 3D Gallery App
 */
export default function App() {
  const [showHome, setShowHome] = useState(true);
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'list'
  const [isExpanded, setIsExpanded] = useState(false);

  // PageTransition state (replays slide-up cover -> swap -> reveal on every view change)
  const [transitionKey, setTransitionKey] = useState(0);
  const pendingViewRef = useRef(null);

  const activePage = showHome ? 'home' : viewMode === 'list' ? 'about' : 'works';

  const navigateTo = useCallback(
    (target) => {
      if (target === activePage) return;
      pendingViewRef.current = target;
      setTransitionKey((k) => k + 1);
    },
    [activePage]
  );

  const handleTransitionCovered = useCallback(() => {
    const target = pendingViewRef.current;
    pendingViewRef.current = null;
    if (!target) return;

    if (target === 'home') {
      setShowHome(true);
      setIsExpanded(false);
    } else if (target === 'works') {
      setShowHome(false);
      setViewMode('3d');
      setIsExpanded(false);
    } else if (target === 'about') {
      setShowHome(false);
      setViewMode('list');
      setIsExpanded(false);
    }
  }, []);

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
      {/* Full-Screen Slide-Up Preloader & Page Transition */}
      <PageTransition
        playOnLoad={TRANSITION_CONFIG.playOnLoad}
        logoSrc={TRANSITION_CONFIG.logoSrc}
        logoWidth={TRANSITION_CONFIG.logoWidth}
        coverDuration={TRANSITION_CONFIG.coverDuration}
        logoHold={TRANSITION_CONFIG.logoHold}
        slideUpDuration={TRANSITION_CONFIG.slideUpDuration}
        panelColor={TRANSITION_CONFIG.panelColor}
        transitionKey={transitionKey}
        onCovered={handleTransitionCovered}
      />

      {/* Home Page Overlay (shown before the split-screen gallery) */}
      <div
        className={`fixed inset-0 z-40 ${showHome ? 'block' : 'hidden'}`}
        aria-hidden={!showHome}
      >
        <HomePage onEnter={() => navigateTo('works')} />
      </div>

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
            <div className="w-full flex items-center justify-between gap-3.5 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="py-[14px] px-[16px] bg-transparent text-black hover:bg-[#f5c518] border border-black rounded-none font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
                style={{ fontSize: 'clamp(12px, 0.9vw, 15px)' }}
                aria-label="Back to home page"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>

              <div className="flex items-center gap-3.5 flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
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
                isVisible={!showHome}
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
                  onClick={() => navigateTo('works')}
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

      {/* Accessible Bottom View Switcher (Works / About — hidden on Home page and full-screen 3D walk) */}
      {!showHome && !(isExpanded && viewMode === '3d') && (
        <nav
          aria-label="Page navigation"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 shadow-2xl"
        >
          {[
            { id: 'home', label: 'Home' },
            { id: 'works', label: 'Works' },
            { id: 'about', label: 'About' }
          ].map((item) => {
            const isCurrent = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`px-4 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  isCurrent
                    ? 'bg-[#f5c518] text-black'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </main>
  );
}
