import React, { useId } from 'react';

interface StarSpec {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
}

/*
 * Micro pinpoint stars placed strictly inside cloud-free open night sky gaps:
 * - Top open sky (top 3-20%, left 6-62%, avoiding moon at left 18-26% top 11-18%)
 * - Central starry channel between left/right cloud banks (left 36-53%, top 20-43%)
 */
const SKY_STARS: StarSpec[] = [
  /* Upper-left & top open sky */
  { left: '8%', top: '5%', size: 1.4, duration: '3.6s', delay: '0s' },
  { left: '14%', top: '8%', size: 1.2, duration: '4.1s', delay: '-1.4s' },
  { left: '9%', top: '15%', size: 1.5, duration: '3.3s', delay: '-0.7s' },
  { left: '31%', top: '4%', size: 1.3, duration: '4.4s', delay: '-2.1s' },
  { left: '39%', top: '7%', size: 1.6, duration: '3.8s', delay: '-1.1s' },
  { left: '47%', top: '5%', size: 1.2, duration: '3.2s', delay: '-2.7s' },
  { left: '55%', top: '4%', size: 1.5, duration: '4.5s', delay: '-0.5s' },
  { left: '61%', top: '7%', size: 1.2, duration: '3.9s', delay: '-1.9s' },

  /* Clear sky beside/below crescent moon (above left cloud edge at ~top 24%) */
  { left: '33%', top: '14%', size: 1.5, duration: '3.5s', delay: '-2.4s' },
  { left: '42%', top: '13%', size: 1.2, duration: '4.2s', delay: '-0.9s' },
  { left: '51%', top: '11%', size: 1.6, duration: '3.7s', delay: '-3.0s' },
  { left: '58%', top: '13%', size: 1.3, duration: '4.0s', delay: '-1.6s' },
  { left: '28%', top: '21%', size: 1.2, duration: '3.4s', delay: '-2.2s' },
  { left: '37%', top: '19%', size: 1.5, duration: '4.3s', delay: '-0.4s' },
  { left: '46%', top: '18%', size: 1.4, duration: '3.1s', delay: '-1.8s' },

  /* Central open starry channel between the cloud banks */
  { left: '41%', top: '24%', size: 1.4, duration: '3.9s', delay: '-2.6s' },
  { left: '49%', top: '25%', size: 1.6, duration: '3.5s', delay: '-1.0s' },
  { left: '44%', top: '30%', size: 1.2, duration: '4.1s', delay: '-2.9s' },
  { left: '52%', top: '31%', size: 1.4, duration: '3.6s', delay: '-0.6s' },
  { left: '47%', top: '36%', size: 1.5, duration: '4.4s', delay: '-1.7s' },
  { left: '42%', top: '41%', size: 1.2, duration: '3.8s', delay: '-2.3s' },
  { left: '50%', top: '42%', size: 1.3, duration: '3.3s', delay: '-1.2s' },
];

export const NightOceanOverlay: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const moonGradId = `no-moon-${uid}`;
  const waveGradA = `no-wave-a-${uid}`;
  const waveGradB = `no-wave-b-${uid}`;
  const glowFilterId = `no-glow-${uid}`;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      aria-hidden="true"
    >
      {/* Twinkling Crescent Moon in Upper-Left Night Sky */}
      <div
        className="absolute left-[18%] top-[11%] w-8 h-8 md:w-9 md:h-9 animate-moon-twinkle"
        style={{ transformOrigin: 'center center' }}
      >
        <div
          className="absolute inset-0 rounded-full blur-md opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(224,247,255,0.75) 0%, rgba(125,211,252,0.35) 55%, rgba(56,189,248,0) 75%)',
          }}
        />
        <svg
          viewBox="0 0 48 48"
          className="relative w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(224,247,255,0.95)]"
          fill="none"
        >
          <defs>
            <linearGradient id={moonGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#e0f7ff" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
            <filter id={glowFilterId} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M31.5 11.2 C22.4 10.6 14.5 17.5 14.5 26.5 C14.5 34.4 20.6 40.8 28.4 41.4 C32.8 41.7 36.8 40.0 39.6 37.0 C35.5 38.0 31.1 36.8 27.9 33.7 C23.6 29.5 23.4 22.5 27.5 18.0 C29.5 15.8 32.1 14.4 34.9 13.9 C33.8 12.4 32.7 11.4 31.5 11.2 Z"
            fill={`url(#${moonGradId})`}
            filter={`url(#${glowFilterId})`}
          />
        </svg>
      </div>

      {/* Tiny Pinpoint Sky Stars Fading Softly in Clear Cloud-Free Night Sky */}
      {SKY_STARS.map((star, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-white animate-star-twinkle"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
            boxShadow: '0 0 3px 0.5px rgba(224, 247, 255, 0.8)',
            animationDuration: star.duration,
            animationDelay: star.delay,
          }}
        />
      ))}

      {/* Animated Lapping Night Sea Waves Along the Shoreline */}
      <div className="absolute inset-x-0 bottom-[14%] h-[34%] overflow-hidden mix-blend-screen">
        {/* Back Swelling Wave Crest */}
        <svg
          viewBox="0 0 300 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-[10%] w-[112%] -left-[6%] h-[55%] animate-shore-wave-b"
          fill="none"
        >
          <defs>
            <linearGradient id={waveGradB} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e0f7ff" stopOpacity="0.65" />
              <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 42 C45 34 85 50 138 40 C190 30 245 48 300 38 L300 84 L0 84 Z"
            fill={`url(#${waveGradB})`}
          />
          <path
            d="M0 42 C45 34 85 50 138 40 C190 30 245 48 300 38"
            stroke="#e0f7ff"
            strokeWidth="2.2"
            strokeOpacity="0.72"
            strokeLinecap="round"
          />
        </svg>

        {/* Primary Lapping Shoreline Foam Wave */}
        <svg
          viewBox="0 0 300 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-[114%] -left-[7%] h-[68%] animate-shore-wave-a"
          fill="none"
        >
          <defs>
            <linearGradient id={waveGradA} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
              <stop offset="22%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#2563eb" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 54 C52 44 102 64 156 50 C208 38 256 58 300 46 L300 105 L0 105 Z"
            fill={`url(#${waveGradA})`}
          />
          <path
            d="M0 54 C52 44 102 64 156 50 C208 38 256 58 300 46"
            stroke="#f0f9ff"
            strokeWidth="2.8"
            strokeOpacity="0.9"
            strokeLinecap="round"
          />
          <path
            d="M12 66 C66 57 112 75 168 62 C218 50 264 67 296 58"
            stroke="#bae6fd"
            strokeWidth="1.4"
            strokeOpacity="0.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
