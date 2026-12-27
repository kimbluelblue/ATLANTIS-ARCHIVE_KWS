import React, { useEffect, useState, useCallback, useRef } from 'react';
import { WaveLogo } from './WaveLogo';

interface LoadingScreenProps {
  onLoaded: () => void;
  onTapUnlock?: () => void;
}

interface LoadingBubble {
  x: number;
  y: number;
  size: number;
  speed: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  opacity: number;
  wobbleOffset: number;
}

const LOADING_DURATION_MS = 4650;
const FADE_DURATION_MS = 350;

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onLoaded, onTapUnlock }) => {
  const [progress, setProgress] = useState(0);
  const [dotCount, setDotCount] = useState(1);
  const [wavePhase, setWavePhase] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const finishedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setProgress(100);
    setIsFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      onLoaded();
    }, FADE_DURATION_MS);
  }, [onLoaded]);

  useEffect(() => {
    const startTime = Date.now();

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const nextProgress = Math.min(100, (elapsed / LOADING_DURATION_MS) * 100);
      setProgress(nextProgress);
      setWavePhase((elapsed / 1000) * 3.2);

      if (elapsed >= LOADING_DURATION_MS) {
        window.clearInterval(interval);
        handleFinish();
      }
    }, 33);

    const dotInterval = window.setInterval(() => {
      setDotCount((prev) => (prev >= 3 ? 1 : prev + 1));
    }, 450);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(dotInterval);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [handleFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = Math.max(window.innerWidth || 360, 320));
    let height = (canvas.height = Math.max(window.innerHeight || 640, 480));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = Math.max(window.innerWidth || 360, 320);
      height = canvas.height = Math.max(window.innerHeight || 640, 480);
    };
    window.addEventListener('resize', handleResize);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const bubbleCount = Math.min(Math.floor((width * height) / 14000), 46);
    const bubbles: LoadingBubble[] = [];

    for (let i = 0; i < bubbleCount; i++) {
      bubbles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 3.6 + 1.3,
        speed: Math.random() * 0.75 + 0.3,
        wobbleSpeed: Math.random() * 0.025 + 0.01,
        wobbleAmp: Math.random() * 14 + 5,
        opacity: Math.random() * 0.45 + 0.25,
        wobbleOffset: Math.random() * Math.PI * 2,
      });
    }

    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.025;

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (!prefersReducedMotion) {
          b.y -= b.speed;
          if (b.y < -16) {
            b.y = height + 16;
            b.x = Math.random() * width;
          }
        }

        const currentX =
          b.x + Math.sin(time * b.wobbleSpeed * 60 + b.wobbleOffset) * (b.wobbleAmp * 0.3);

        ctx.save();
        ctx.beginPath();
        ctx.arc(currentX, b.y, b.size, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${b.opacity * 0.9})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = `rgba(224, 247, 255, ${b.opacity * 0.26})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(
          currentX - b.size * 0.34,
          b.y - b.size * 0.34,
          Math.max(0.5, b.size * 0.26),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, b.opacity * 1.35)})`;
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const dotsText = '·'.repeat(dotCount);

  return (
    <div
      onClick={() => {
        onTapUnlock?.();
        handleFinish();
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center cursor-pointer transition-opacity duration-[350ms] select-none px-6 overflow-hidden ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #1b4b8f 0%, #1e6cb5 42%, #31a0de 78%, #5cd0f5 100%)',
      }}
      role="status"
      aria-label="심해에 잠기는 중 (화면을 터치하면 즉시 입장)"
    >
      {/* Top Sculpted Tapered Wave Ribbons (Non-intersecting) */}
      <svg
        viewBox="0 0 1200 190"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 right-0 w-full h-24 sm:h-32 md:h-36 pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="topRibbonDeep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f4187" stopOpacity="0.62" />
            <stop offset="50%" stopColor="#1759ab" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0c3878" stopOpacity="0.68" />
          </linearGradient>
          <linearGradient id="topRibbonMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1d6ec8" stopOpacity="0.48" />
            <stop offset="50%" stopColor="#3595e8" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#1b67be" stopOpacity="0.46" />
          </linearGradient>
          <linearGradient id="topRimGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.35" />
            <stop offset="48%" stopColor="#bae6fd" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Outer deep cobalt tapered wave band */}
        <path
          d="M -20 0 L 1220 0 L 1220 56 C 980 28, 820 112, 560 106 C 310 100, 160 22, -20 48 Z"
          fill="url(#topRibbonDeep)"
        />
        <path
          d="M -20 48 C 160 22, 310 100, 560 106 C 820 112, 980 28, 1220 56"
          fill="none"
          stroke="#1e78d6"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Nested cerulean crescent wave ribbon (thick center, tapered tips, strictly non-crossing) */}
        <path
          d="M 40 0 C 210 10, 345 128, 595 130 C 835 132, 975 44, 1175 44 C 1005 64, 845 148, 595 146 C 335 144, 195 24, 40 0 Z"
          fill="url(#topRibbonMid)"
        />
        <path
          d="M 40 0 C 195 24, 335 144, 595 146 C 845 148, 1005 64, 1175 44"
          fill="none"
          stroke="url(#topRimGlow)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Subtle outer luminous sky-blue trailing line */}
        <path
          d="M 160 44 C 325 146, 465 166, 615 166 C 815 166, 955 96, 1110 74"
          fill="none"
          stroke="rgba(186, 230, 253, 0.42)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom: Soft Layered Ocean Swell with Faded Center Crest (Zero Line Crossings) */}
      <svg
        viewBox="0 0 1200 160"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-20 sm:h-24 md:h-28 pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="botRibbonDeep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f478f" stopOpacity="0.52" />
            <stop offset="50%" stopColor="#1966bd" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#0d4185" stopOpacity="0.54" />
          </linearGradient>
          <linearGradient id="botRibbonMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1f76cc" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1e72c7" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="botRimFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0" />
            <stop offset="22%" stopColor="#bae6fd" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#bae6fd" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft stroke-free cerulean swell tucked gently along the bottom */}
        <path
          d="M -20 112 C 210 72, 395 66, 600 84 C 805 102, 995 72, 1220 108 L 1220 160 L -20 160 Z"
          fill="url(#botRibbonMid)"
        />

        {/* Deep cobalt lower cushion (stroke-free so no horizontal lines collide with corner curls) */}
        <path
          d="M -20 128 C 200 140, 395 96, 600 106 C 805 116, 1005 142, 1220 124 L 1220 160 L -20 160 Z"
          fill="url(#botRibbonDeep)"
        />

        {/* Single delicate center-fading crest highlight that dissolves before touching corner waves */}
        <path
          d="M 180 114 C 330 88, 465 80, 600 90 C 735 100, 875 94, 1020 112"
          fill="none"
          stroke="url(#botRimFade)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {/* Left-Bottom: Single Refined Silky Spiral Wave Curling Inward */}
      <svg
        viewBox="0 0 380 420"
        className="absolute left-0 bottom-0 w-44 sm:w-60 md:w-72 h-auto pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="leftSpiralRibbon" x1="0%" y1="100%" x2="100%" y2="10%">
            <stop offset="0%" stopColor="#0f4c94" stopOpacity="0.68" />
            <stop offset="55%" stopColor="#1e75c9" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#56bef8" stopOpacity="0.42" />
          </linearGradient>
        </defs>

        {/* Cleanly separated outer halo line (never intersects ribbon) */}
        <path
          d="M -10 156 C 102 152, 206 206, 224 294 C 236 350, 198 394, 146 398"
          fill="none"
          stroke="rgba(186, 230, 253, 0.45)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Main silky tapered wave curling gracefully inward into the lower bay */}
        <path
          d="M -10 182 C 92 178, 184 224, 198 296 C 210 356, 162 396, 102 384 C 54 374, 34 328, 58 290 C 78 258, 122 256, 142 284 C 154 302, 144 326, 124 326 C 134 316, 134 300, 124 290 C 110 276, 86 282, 76 302 C 64 328, 86 358, 122 356 C 164 354, 182 312, 168 264 C 148 206, 80 188, -10 218 Z"
          fill="url(#leftSpiralRibbon)"
          stroke="rgba(186, 230, 253, 0.72)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Stroke-free translucent inner depth accent strictly inside the curve */}
        <path
          d="M -10 198 C 72 194, 146 220, 162 272 C 166 288, 162 308, 152 320 C 160 298, 158 272, 144 246 C 120 208, 60 198, -10 210 Z"
          fill="rgba(125, 211, 252, 0.2)"
        />
      </svg>

      {/* Right-Bottom: Single Refined Silky Spiral Wave Curling Inward */}
      <svg
        viewBox="0 0 380 460"
        className="absolute right-0 bottom-0 w-44 sm:w-60 md:w-72 h-auto pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rightSpiralRibbon" x1="100%" y1="100%" x2="0%" y2="10%">
            <stop offset="0%" stopColor="#0f4c94" stopOpacity="0.7" />
            <stop offset="55%" stopColor="#1e75c9" stopOpacity="0.56" />
            <stop offset="100%" stopColor="#56bef8" stopOpacity="0.44" />
          </linearGradient>
        </defs>

        {/* Cleanly separated outer halo line (never intersects ribbon) */}
        <path
          d="M 390 132 C 276 128, 172 184, 154 274 C 142 332, 182 378, 236 382"
          fill="none"
          stroke="rgba(186, 230, 253, 0.45)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Main silky tapered wave curling gracefully inward into the lower bay */}
        <path
          d="M 390 158 C 286 154, 194 202, 180 276 C 168 338, 218 378, 278 366 C 326 356, 346 308, 322 270 C 302 238, 258 236, 238 264 C 226 282, 236 306, 256 306 C 246 296, 246 280, 256 270 C 270 256, 294 262, 304 282 C 316 308, 294 338, 258 336 C 216 334, 198 292, 212 244 C 232 186, 300 166, 390 196 Z"
          fill="url(#rightSpiralRibbon)"
          stroke="rgba(186, 230, 253, 0.72)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Stroke-free translucent inner depth accent strictly inside the curve */}
        <path
          d="M 390 174 C 308 170, 234 196, 218 250 C 214 266, 218 286, 228 298 C 220 276, 222 250, 236 224 C 260 186, 320 174, 390 186 Z"
          fill="rgba(125, 211, 252, 0.22)"
        />
      </svg>

      {/* Rising water bubbles canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Center Radial Ocean Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(186, 230, 253, 0.25) 0%, rgba(125, 211, 252, 0.08) 42%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {/* Center Rounded Spiral Wave Emblem with Rising Water Fill Animation */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center mb-6 drop-shadow-[0_0_26px_rgba(224,247,255,0.5)]">
          <WaveLogo
            className="w-full h-full"
            variant="ocean-light"
            fillProgress={progress}
            wavePhase={wavePhase}
            ariaLabel={`로딩 진행률 ${Math.round(progress)}%`}
          />
        </div>

        {/* Title */}
        <h1 className="text-xl sm:text-2xl font-bold tracking-[0.02em] text-white font-heading text-center drop-shadow-sm">
          ATLANTIES ARCHIVE
        </h1>

        {/* Subtle hairline divider between Cinzel title and luxury Korean status */}
        <div
          className="mt-4 mb-3.5 w-12 h-px bg-gradient-to-r from-transparent via-sky-100/70 to-transparent"
          aria-hidden="true"
        />

        {/* Loading text with classical serif typography & animated repeating dots */}
        <p className="font-luxury-kr text-[15px] sm:text-[17px] font-medium text-sky-50 tracking-[0.22em] text-center drop-shadow-[0_2px_10px_rgba(7,36,78,0.45)] pl-[0.9em]">
          <span>심해에 잠기는 중</span>
          <span className="inline-block w-[1.8em] text-left font-normal tracking-[0.26em] text-sky-100/95 ml-1">
            {dotsText}
          </span>
        </p>

        <span className="mt-8 text-[11px] tracking-wider text-white/75 hover:text-white transition-colors">
          화면을 터치하면 바로 입장합니다
        </span>
      </div>
    </div>
  );
};
