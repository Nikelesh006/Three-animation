import React, { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Full-Screen Slide-Up Preloader & Page Transition (inspired by Nakula template)
 *
 * Props:
 * - playOnLoad: boolean (default true) — plays initial load reveal
 * - logoSrc: string — optional image URL for the centered logo
 * - logoWidth: number (default 253) — logo width in px
 * - coverDuration: number (default 1.4) — seconds to slide in & cover outgoing view
 * - logoHold: number (default 0.45) — seconds to hold logo before revealing
 * - slideUpDuration: number (default 0.85) — seconds to slide panel up off screen
 * - panelColor: string (default '#ff4d00') — bold accent background color
 * - transitionKey: string | number — change to replay cover → onCovered → hold → reveal
 * - onCovered: () => void — called when panel fully covers screen (swap incoming view here)
 */
export default function PageTransition({
  playOnLoad = true,
  logoSrc = '',
  logoWidth = 253,
  coverDuration = 1.4,
  logoHold = 0.45,
  slideUpDuration = 0.85,
  panelColor = '#f5c518',
  transitionKey,
  onCovered
}) {
  const [phase, setPhase] = useState(() => (playOnLoad ? 'initial-prep' : 'idle'));
  const [logoVisible, setLogoVisible] = useState(false);

  const timersRef = useRef([]);
  const isFirstRenderRef = useRef(true);
  const lastKeyRef = useRef(transitionKey);
  const onCoveredRef = useRef(onCovered);

  useEffect(() => {
    onCoveredRef.current = onCovered;
  }, [onCovered]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  // Initial preloader sequence
  useEffect(() => {
    if (!playOnLoad) return undefined;

    if (prefersReducedMotion) {
      setPhase('idle');
      setLogoVisible(false);
      return undefined;
    }

    // Rise logo into view while panel covers on initial load
    setPhase('holding');
    const raf1 = requestAnimationFrame(() => {
      setLogoVisible(true);
    });

    const holdMs = Math.max(0, logoHold * 1000) + 450; // extra beat for initial logo rise
    const slideMs = Math.max(0, slideUpDuration * 1000);

    schedule(() => {
      setPhase('revealing');
      setLogoVisible(false);
      schedule(() => {
        setPhase('idle');
      }, slideMs);
    }, holdMs);

    return () => {
      cancelAnimationFrame(raf1);
      clearAllTimers();
    };
  }, [playOnLoad, logoHold, slideUpDuration, prefersReducedMotion, schedule, clearAllTimers]);

  // Replay transition whenever transitionKey changes (after mount)
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      lastKeyRef.current = transitionKey;
      return undefined;
    }

    if (transitionKey === lastKeyRef.current) return undefined;
    lastKeyRef.current = transitionKey;

    clearAllTimers();

    if (prefersReducedMotion) {
      onCoveredRef.current?.();
      setPhase('idle');
      setLogoVisible(false);
      return undefined;
    }

    const coverMs = Math.max(0, coverDuration * 1000);
    const holdMs = Math.max(0, logoHold * 1000);
    const slideMs = Math.max(0, slideUpDuration * 1000);

    // 1. Place panel cleanly below viewport (instant)
    setLogoVisible(false);
    setPhase('covering-start');

    let rafA;
    let rafB;
    rafA = requestAnimationFrame(() => {
      rafB = requestAnimationFrame(() => {
        // 2. Slide panel up to cover outgoing view over coverDuration
        setPhase('covering');

        // Start logo rise slightly before cover finishes for organic feel
        schedule(() => {
          setLogoVisible(true);
        }, Math.max(0, coverMs * 0.55));

        // 3. Fully covered: swap incoming view underneath & hold logo
        schedule(() => {
          onCoveredRef.current?.();
          setPhase('holding');

          // 4. Slide entire panel up off screen to reveal incoming view
          schedule(() => {
            setPhase('revealing');
            setLogoVisible(false);

            schedule(() => {
              setPhase('idle');
            }, slideMs);
          }, holdMs);
        }, coverMs);
      });
    });

    return () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      clearAllTimers();
    };
  }, [transitionKey, coverDuration, logoHold, slideUpDuration, prefersReducedMotion, schedule, clearAllTimers]);

  const isActive = phase !== 'idle';

  // Compute transform & transition timing per phase
  let panelTransform = 'translate3d(0, -100%, 0)';
  let panelTransition = 'none';

  if (phase === 'covering-start') {
    panelTransform = 'translate3d(0, 100%, 0)';
    panelTransition = 'none';
  } else if (phase === 'covering') {
    panelTransform = 'translate3d(0, 0%, 0)';
    panelTransition = `transform ${coverDuration}s cubic-bezier(0.76, 0, 0.24, 1)`;
  } else if (phase === 'holding' || phase === 'initial-prep') {
    panelTransform = 'translate3d(0, 0%, 0)';
    panelTransition = 'none';
  } else if (phase === 'revealing') {
    panelTransform = 'translate3d(0, -100%, 0)';
    panelTransition = `transform ${slideUpDuration}s cubic-bezier(0.76, 0, 0.24, 1)`;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden select-none pointer-events-none"
      style={{
        backgroundColor: panelColor,
        transform: panelTransform,
        transition: panelTransition,
        willChange: isActive ? 'transform' : 'auto',
        visibility: isActive ? 'visible' : 'hidden',
        pointerEvents: isActive ? 'auto' : 'none'
      }}
      aria-hidden="true"
      inert={!isActive ? '' : undefined}
    >
      {/* Subtle vertical sheen for depth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.12) 100%)'
        }}
      />

      {/* Clipped mask so the logo rises cleanly into view */}
      <div
        className="relative overflow-hidden flex items-center justify-center px-4 py-2"
        style={{ width: `min(${logoWidth}px, 78vw)` }}
      >
        <div
          className="w-full flex items-center justify-center"
          style={{
            transform: logoVisible ? 'translate3d(0, 0%, 0)' : 'translate3d(0, 110%, 0)',
            opacity: logoVisible ? 1 : 0,
            transition: prefersReducedMotion
              ? 'none'
              : 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease-out'
          }}
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt=""
              style={{ width: `${logoWidth}px`, maxWidth: '100%', height: 'auto' }}
              className="object-contain select-none"
              draggable={false}
            />
          ) : (
            <div className="w-full flex items-center justify-center gap-2.5 text-[#111110]">
              <span
                className="font-black uppercase tracking-[-0.05em] leading-none"
                style={{ fontSize: `clamp(34px, ${Math.round(logoWidth * 0.19)}px, 64px)` }}
              >
                DHONI
              </span>
              <span
                className="font-mono font-bold tracking-tight border-2 border-[#111110] px-1.5 py-0.5 leading-none"
                style={{ fontSize: `clamp(14px, ${Math.round(logoWidth * 0.085)}px, 24px)` }}
              >
                07
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
