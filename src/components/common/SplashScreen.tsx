import React, { useEffect } from 'react';
import { motion, stagger, useAnimate } from 'motion/react';
import { LACI_BRAND_LOGO } from '../../data/seedData';

export const SplashScreen: React.FC = () => {
  const [staggerScope, animateStagger] = useAnimate();

  useEffect(() => {
    const scope = staggerScope.current;
    if (!scope) return;
    const bars = scope.querySelectorAll('.splash-stagger-item');
    if (!bars.length) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    void animateStagger(
      bars,
      { opacity: [0, 1], y: [18, 0] },
      {
        delay: stagger(0.14, { startDelay: 0.35 }),
        duration: 0.35,
        ease: [0.16, 1, 0.3, 1],
      }
    );
  }, [animateStagger, staggerScope]);

  return (
    <motion.div
      key="view-splash"
      data-testid="app-splash-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-dvh bg-[#0A0A0C] text-[#F5F5F7] flex flex-col items-center justify-center gap-6 p-6 relative overflow-hidden select-none"
    >
      {/* Ambient Radial Glow */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute w-80 h-80 rounded-full bg-[#FF4500]/18 blur-[110px]"
      />

      {/* Logo Draw Stage */}
      <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
        {/* Vector Logo Draw Layer */}
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full relative z-10 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="laci-draw-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FF7847" />
              <stop offset="100%" stopColor="#FF4500" />
            </linearGradient>
          </defs>

          {/* 1. Outer Squircle Border Draw */}
          <motion.rect
            x="6"
            y="6"
            width="108"
            height="108"
            rx="28"
            fill="#141418"
            stroke="url(#laci-draw-grad)"
            strokeWidth="2.6"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 2. Stylized L-Tray Silhouette Draw */}
          <motion.path
            d="M 32 24 L 32 68 Q 32 76 40 76 L 82 76 Q 88 76 88 68 L 88 64 L 46 64 Q 44 64 44 62 L 44 24 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 3. Receipt Curl & Scalloped Edge Draw */}
          <motion.path
            d="M 54 54 Q 58 46 58 32 Q 58 22 68 22 L 86 22 Q 80 28 80 38 Q 80 48 75 54 Q 71 57 67 54 Q 63 57 59 54 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.68, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 4. Three Signature Orange Receipt Lines Draw */}
          <motion.line
            x1="63"
            y1="30"
            x2="75"
            y2="30"
            stroke="#FF5A1F"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.68 }}
          />
          <motion.line
            x1="62"
            y1="37"
            x2="75"
            y2="37"
            stroke="#FF5A1F"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.78 }}
          />
          <motion.line
            x1="61"
            y1="44"
            x2="71"
            y2="44"
            stroke="#FF5A1F"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.88 }}
          />

          {/* 5. Signature Orange Dot */}
          <motion.circle
            cx="84"
            cy="92"
            r="3.2"
            fill="#FF5A1F"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 20, delay: 0.92 }}
          />
        </svg>

        {/* Cross-fade Resolve into Uploaded LACI Brand Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-[5px] z-20 rounded-[1.55rem] overflow-hidden border border-[#FF4500]/50 shadow-[0_18px_48px_-10px_rgba(255,69,0,0.48)] bg-[#141418]"
        >
          <img
            src={LACI_BRAND_LOGO}
            alt="Laci POS Kasir"
            className="w-full h-full object-cover"
          />
        </motion.div>
      </div>

      {/* Brand Wordmark & Staggered Cadence */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative text-center space-y-2.5"
      >
        <h1 className="font-heading text-2xl sm:text-3xl font-black tracking-tight text-[#F5F5F7]">
          Laci <span className="text-[#FF5A1F]">POS</span>
        </h1>
        <div
          ref={staggerScope}
          className="flex items-center justify-center gap-1.5"
          aria-hidden="true"
        >
          <span className="splash-stagger-item w-2 h-2 rounded-sm bg-[#FF4500]" />
          <span className="splash-stagger-item w-2 h-2 rounded-sm bg-[#FF7847]" />
          <span className="splash-stagger-item w-2 h-2 rounded-sm bg-white/80" />
          <span className="splash-stagger-item w-2 h-2 rounded-sm bg-white/40" />
        </div>
      </motion.div>
    </motion.div>
  );
};
