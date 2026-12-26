import React, { useEffect, useRef } from 'react';

interface WaterBackgroundProps {
  depthRatio?: number; // 0 (bright sunlit ocean surface) to 1 (pitch-black abyss)
  crimsonRatio?: number; // 0 to 1 (blood-crimson abyss gradient for 3319~3321 era)
  isShadowAbyss?: boolean;
  isDeepBlue?: boolean;
  isNightSky?: boolean;
}

interface Bubble {
  x: number;
  y: number;
  size: number;
  speed: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  opacity: number;
  wobbleOffset: number;
}

interface NightStar {
  x: number;
  y: number;
  radius: number;
  baseOpacity: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  tint: string;
  hasCross: boolean;
}

export const WaterBackground: React.FC<WaterBackgroundProps> = ({
  depthRatio = 0,
  crimsonRatio = 0,
  isShadowAbyss = false,
  isDeepBlue = false,
  isNightSky = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isNightSkyRef = useRef(isNightSky);
  isNightSkyRef.current = isNightSky;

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

    const bubbleCount = Math.min(Math.floor((width * height) / 16000), 48);
    const bubbles: Bubble[] = [];

    for (let i = 0; i < bubbleCount; i++) {
      bubbles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2.8 + 1.0,
        speed: Math.random() * 0.45 + 0.22,
        wobbleSpeed: Math.random() * 0.02 + 0.01,
        wobbleAmp: Math.random() * 10 + 4,
        opacity: Math.random() * 0.42 + 0.22,
        wobbleOffset: Math.random() * Math.PI * 2,
      });
    }

    const starTints = ['#ffffff', '#dbeafe', '#bae6fd', '#fef3c7', '#e0f2fe'];
    const starCount = Math.min(Math.max(Math.floor((width * height) / 7200), 75), 165);
    const stars: NightStar[] = [];

    for (let i = 0; i < starCount; i++) {
      const r = Math.random();
      stars.push({
        x: Math.random(),
        y: Math.random(),
        radius: r > 0.92 ? Math.random() * 1.1 + 1.25 : Math.random() * 1.05 + 0.45,
        baseOpacity: Math.random() * 0.55 + 0.28,
        twinkleSpeed: Math.random() * 1.4 + 0.45,
        twinkleOffset: Math.random() * Math.PI * 2,
        tint: starTints[Math.floor(Math.random() * starTints.length)],
        hasCross: r > 0.94,
      });
    }

    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.02;

      if (isNightSkyRef.current) {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const sx = s.x * width;
          const sy = s.y * height;
          const twinkle = prefersReducedMotion
            ? 1
            : 0.58 + 0.42 * Math.sin(time * s.twinkleSpeed + s.twinkleOffset);
          const alpha = Math.max(0.12, Math.min(1, s.baseOpacity * twinkle));

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
          ctx.fill();

          if (s.hasCross) {
            const arm = s.radius * 3.8;
            ctx.strokeStyle = s.tint;
            ctx.lineWidth = 0.7;
            ctx.globalAlpha = alpha * 0.55;
            ctx.beginPath();
            ctx.moveTo(sx - arm, sy);
            ctx.lineTo(sx + arm, sy);
            ctx.moveTo(sx, sy - arm);
            ctx.lineTo(sx, sy + arm);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else {
        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          if (!prefersReducedMotion) {
            b.y -= b.speed;
            if (b.y < -10) {
              b.y = height + 10;
              b.x = Math.random() * width;
            }
          }

          const currentX =
            b.x + Math.sin(time * b.wobbleSpeed * 60 + b.wobbleOffset) * (b.wobbleAmp * 0.25);

          ctx.save();
          ctx.beginPath();
          ctx.arc(currentX, b.y, Math.max(0.6, b.size), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${b.opacity * 0.85})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();

          ctx.fillStyle = `rgba(224, 247, 255, ${b.opacity * 0.28})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(
            currentX - b.size * 0.32,
            b.y - b.size * 0.32,
            Math.max(0.4, b.size * 0.26),
            0,
            Math.PI * 2
          );
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, b.opacity * 1.3)})`;
          ctx.fill();
          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const clampedDepth = Math.max(0, Math.min(1, depthRatio));
  const clampedCrimson = Math.max(0, Math.min(1, crimsonRatio));

  // Interpolate from rich sunlit azure ocean (depth 0) to pitch-black abyssal darkness (depth 1)
  const topR = Math.round(30 * (1 - clampedDepth) + 1 * clampedDepth);
  const topG = Math.round(132 * (1 - clampedDepth) + 5 * clampedDepth);
  const topB = Math.round(212 * (1 - clampedDepth) + 12 * clampedDepth);

  const midR = Math.round(24 * (1 - clampedDepth) + 0 * clampedDepth);
  const midG = Math.round(126 * (1 - clampedDepth) + 2 * clampedDepth);
  const midB = Math.round(198 * (1 - clampedDepth) + 7 * clampedDepth);

  const botR = Math.round(52 * (1 - clampedDepth) + 0 * clampedDepth);
  const botG = Math.round(174 * (1 - clampedDepth) + 1 * clampedDepth);
  const botB = Math.round(230 * (1 - clampedDepth) + 4 * clampedDepth);

  const ribbonFade = Math.max(0.08, (1 - clampedDepth * 0.88) * (1 - clampedCrimson * 0.55));

  const bgStyle = {
    background: `linear-gradient(180deg, 
      rgb(${topR}, ${topG}, ${topB}) 0%, 
      rgb(${midR}, ${midG}, ${midB}) 48%, 
      rgb(${botR}, ${botG}, ${botB}) 100%)`,
  };

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 transition-colors duration-700 ease-out overflow-hidden bg-[#187ec6]"
      style={bgStyle}
      aria-hidden="true"
    >
      {/* 3319~3321년 균열과 상실 구간: 어둡고 깊은 붉은 심해 그라데이션 Overlay */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 ease-out"
        style={{
          opacity: isShadowAbyss ? 0 : clampedCrimson * 0.85,
          background:
            'radial-gradient(circle at 50% 42%, rgba(92, 11, 20, 0.42) 0%, rgba(50, 6, 13, 0.74) 44%, rgba(20, 2, 7, 0.90) 80%, rgba(4, 1, 3, 0.97) 100%)',
        }}
      />

      {/* 살짝 어두운 진파랑 Overlay (Smooth 700ms fade when 창연 is revealed) */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out pointer-events-none ${
          isDeepBlue && !isShadowAbyss ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(180deg, rgba(11, 52, 114, 0.56) 0%, rgba(8, 40, 94, 0.68) 48%, rgba(6, 30, 74, 0.78) 100%)',
        }}
      />

      {/* 검푸른 심해 Overlay (Smooth 700ms fade-in when entering shadow mode) */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out pointer-events-none ${
          isShadowAbyss ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(16, 46, 86, 0.55) 0%, rgba(5, 19, 41, 0.92) 52%, rgba(2, 8, 20, 0.98) 100%)',
        }}
      />

      {/* 검푸른 밤하늘 Overlay (Constellation Relation Page) */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out pointer-events-none ${
          isNightSky ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 85% 60% at 72% 18%, rgba(28, 63, 122, 0.42) 0%, transparent 62%), radial-gradient(ellipse 75% 55% at 22% 78%, rgba(16, 48, 96, 0.38) 0%, transparent 65%), linear-gradient(180deg, #020612 0%, #051126 44%, #081b38 78%, #0b2447 100%)',
        }}
      />

      {/* Top Sculpted Tapered Wave Ribbons (Non-intersecting) */}
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 right-0 w-full h-20 sm:h-28 pointer-events-none transition-opacity duration-700"
        style={{ opacity: isNightSky ? 0 : isShadowAbyss ? 0.25 : 0.6 * ribbonFade }}
      >
        <defs>
          <linearGradient id="bgTopRibbonDeep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0e3c7d" stopOpacity="0.52" />
            <stop offset="50%" stopColor="#1657a8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#0c3673" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="bgTopRibbonMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1d6ec8" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#3595e8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#1b67be" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        <path
          d="M -20 0 L 1220 0 L 1220 52 C 980 26, 820 106, 560 100 C 310 94, 160 20, -20 44 Z"
          fill="url(#bgTopRibbonDeep)"
        />
        <path
          d="M -20 44 C 160 20, 310 94, 560 100 C 820 106, 980 26, 1220 52"
          fill="none"
          stroke="rgba(56, 189, 248, 0.55)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 40 0 C 210 10, 345 122, 595 124 C 835 126, 975 42, 1175 42 C 1005 60, 845 140, 595 138 C 335 136, 195 22, 40 0 Z"
          fill="url(#bgTopRibbonMid)"
        />
        <path
          d="M 40 0 C 195 22, 335 136, 595 138 C 845 140, 1005 60, 1175 42"
          fill="none"
          stroke="rgba(186, 230, 253, 0.62)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom Silky Tapered Wave Ribbons (Matching Top Wave Mood, Non-intersecting) */}
      <svg
        viewBox="0 0 1200 170"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-16 sm:h-24 pointer-events-none transition-opacity duration-700"
        style={{ opacity: isNightSky ? 0 : isShadowAbyss ? 0.25 : 0.55 * ribbonFade }}
      >
        <defs>
          <linearGradient id="bgBotRibbonDeep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f478f" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#1966bd" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#0d4185" stopOpacity="0.48" />
          </linearGradient>
          <linearGradient id="bgBotRibbonMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1f76cc" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#3aa6ed" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#1e72c7" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        <path
          d="M 25 142 C 210 126, 365 82, 605 84 C 845 86, 995 130, 1175 144 C 1005 148, 840 102, 605 100 C 370 98, 200 144, 25 142 Z"
          fill="url(#bgBotRibbonMid)"
        />
        <path
          d="M 25 142 C 200 144, 370 98, 605 100 C 840 102, 1005 148, 1175 144"
          fill="none"
          stroke="rgba(186, 230, 253, 0.56)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M -20 126 C 180 148, 340 114, 600 116 C 855 118, 1020 150, 1220 122 L 1220 170 L -20 170 Z"
          fill="url(#bgBotRibbonDeep)"
        />
        <path
          d="M -20 126 C 180 148, 340 114, 600 116 C 855 118, 1020 150, 1220 122"
          fill="none"
          stroke="rgba(56, 189, 248, 0.5)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Left Edge: Silky Translucent Spiral Wave Ribbon */}
      <svg
        viewBox="0 0 360 440"
        className="absolute left-0 bottom-0 w-36 sm:w-56 md:w-68 h-auto pointer-events-none transition-opacity duration-700"
        style={{ opacity: isNightSky ? 0 : isShadowAbyss ? 0.2 : 0.45 * ribbonFade }}
      >
        <path
          d="M -10 96 C 118 102, 224 186, 226 304 C 228 368, 186 414, 132 426"
          fill="none"
          stroke="rgba(186, 230, 253, 0.45)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M -10 122 C 112 128, 202 204, 200 296 C 198 362, 146 402, 88 386 C 46 374, 30 326, 56 290 C 76 262, 114 268, 124 296 C 128 308, 116 326, 100 326 C 114 322, 114 306, 106 296 C 94 282, 74 288, 68 308 C 60 334, 86 358, 118 352 C 162 344, 180 294, 166 240 C 148 178, 82 146, -10 144 Z"
          fill="rgba(24, 98, 178, 0.48)"
          stroke="rgba(125, 211, 252, 0.62)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M -10 168 C 70 170, 134 206, 146 258 C 152 282, 142 304, 130 314 C 138 294, 136 270, 124 248 C 102 212, 54 190, -10 188 Z"
          fill="rgba(56, 189, 248, 0.24)"
          stroke="rgba(147, 197, 253, 0.5)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>

      {/* Right Edge: Silky Translucent Spiral Wave Ribbon + Lower Complementary Ribbon */}
      <svg
        viewBox="0 0 360 540"
        className="absolute right-0 bottom-0 w-40 sm:w-56 md:w-68 h-auto pointer-events-none transition-opacity duration-700"
        style={{ opacity: isNightSky ? 0 : isShadowAbyss ? 0.2 : 0.45 * ribbonFade }}
      >
        <path
          d="M 370 42 C 232 46, 114 134, 112 246 C 110 318, 162 372, 224 374"
          fill="none"
          stroke="rgba(186, 230, 253, 0.45)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 370 68 C 242 74, 138 152, 138 248 C 138 320, 198 366, 260 350 C 304 338, 322 288, 294 252 C 272 224, 232 230, 222 260 C 216 280, 232 298, 248 292 C 236 288, 234 274, 242 264 C 254 250, 276 256, 282 276 C 290 302, 264 328, 230 322 C 180 314, 158 260, 174 202 C 194 134, 268 94, 370 92 Z"
          fill="rgba(24, 98, 178, 0.48)"
          stroke="rgba(125, 211, 252, 0.62)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M 370 118 C 282 122, 212 162, 198 218 C 192 244, 202 268, 216 280 C 206 258, 208 232, 222 208 C 246 168, 300 144, 370 140 Z"
          fill="rgba(56, 189, 248, 0.24)"
          stroke="rgba(147, 197, 253, 0.5)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M 370 392 C 306 398, 256 440, 248 496 C 244 514, 248 530, 254 542 L 284 542 C 274 524, 272 504, 278 486 C 290 450, 326 426, 370 422 Z"
          fill="rgba(24, 104, 189, 0.42)"
          stroke="rgba(125, 211, 252, 0.58)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>

      {/* Sunlit ocean surface shimmer */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-white/25 via-sky-200/10 to-transparent animate-water-rays pointer-events-none transition-opacity duration-700"
        style={{
          opacity: isNightSky
            ? 0
            : isShadowAbyss
              ? 0.03
              : Math.max(0.05, 0.7 * (1 - clampedDepth * 0.9)),
          maskImage: 'linear-gradient(to bottom, black 0%, transparent 65%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 65%)',
        }}
      />

      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          isNightSky ? 'opacity-95' : isShadowAbyss ? 'opacity-45' : 'opacity-100'
        }`}
      />
    </div>
  );
};
