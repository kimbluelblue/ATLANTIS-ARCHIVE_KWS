import React, { useId } from 'react';

interface BubbleSpec {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  variant: 'a' | 'b';
  rotate: number;
}

const OCEAN_BUBBLES: BubbleSpec[] = [
  { left: '16%', top: '34%', size: 9, duration: '6.8s', delay: '0s', variant: 'a', rotate: 12 },
  { left: '26%', top: '52%', size: 12, duration: '7.6s', delay: '-2.1s', variant: 'b', rotate: -18 },
  { left: '34%', top: '26%', size: 6, duration: '5.9s', delay: '-1.3s', variant: 'a', rotate: 24 },
  { left: '72%', top: '28%', size: 8, duration: '6.5s', delay: '-3.4s', variant: 'b', rotate: -10 },
  { left: '80%', top: '46%', size: 11, duration: '7.4s', delay: '-0.8s', variant: 'a', rotate: 30 },
  { left: '22%', top: '68%', size: 7, duration: '6.2s', delay: '-4.2s', variant: 'b', rotate: -26 },
  { left: '66%', top: '62%', size: 10, duration: '7.1s', delay: '-2.7s', variant: 'a', rotate: 16 },
  { left: '42%', top: '72%', size: 6, duration: '5.8s', delay: '-1.9s', variant: 'b', rotate: -14 },
  { left: '58%', top: '74%', size: 8, duration: '6.6s', delay: '-4.9s', variant: 'a', rotate: 20 },
  { left: '14%', top: '56%', size: 5, duration: '6.0s', delay: '-3.0s', variant: 'a', rotate: -8 },
  { left: '84%', top: '66%', size: 7, duration: '6.9s', delay: '-5.3s', variant: 'b', rotate: 22 },
  { left: '48%', top: '36%', size: 5, duration: '5.6s', delay: '-2.4s', variant: 'a', rotate: -20 },
  { left: '62%', top: '42%', size: 6, duration: '6.4s', delay: '-0.5s', variant: 'b', rotate: 14 },
  { left: '30%', top: '40%', size: 5, duration: '6.1s', delay: '-4.0s', variant: 'a', rotate: -12 },
];

export const BottleOceanOverlay: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const glassBodyGradId = `qna-body-${uid}`;
  const glassEdgeGradId = `qna-edge-${uid}`;
  const glassShadowGradId = `qna-shadow-${uid}`;
  const corkGradId = `qna-cork-${uid}`;
  const scrollGradId = `qna-scroll-${uid}`;
  const ribbonGradId = `qna-ribbon-${uid}`;
  const softEdgeBlurId = `qna-blur-${uid}`;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      aria-hidden="true"
    >
      {/* Translucent Organic Anime-Style Underwater Air Bubbles */}
      {OCEAN_BUBBLES.map((b, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className={`absolute overflow-visible ${
            b.variant === 'a' ? 'animate-qna-bubble-a' : 'animate-qna-bubble-b'
          }`}
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size,
            animationDuration: b.duration,
            animationDelay: b.delay,
          }}
          fill="none"
        >
          <g transform={`rotate(${b.rotate} 12 12)`}>
            {/* Slightly organic wobbly bubble shape matching anime painted bubbles */}
            <path
              d="M12 2.6 C17.4 2.4 21.4 6.6 21.1 12.1 C20.8 17.5 16.5 21.4 11.4 21.1 C6.2 20.8 2.6 16.8 2.9 11.6 C3.2 6.5 6.8 2.8 12 2.6 Z"
              fill="rgba(186, 230, 253, 0.1)"
              stroke="rgba(186, 230, 253, 0.7)"
              strokeWidth="1.25"
            />
            <path
              d="M6.4 9.2 C7.5 6.3 10.6 5.1 13.4 5.7"
              stroke="#e0f7ff"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M15.6 16.4 C16.9 15.5 17.6 14.2 17.8 12.8"
              stroke="#7dd3fc"
              strokeWidth="1.15"
              strokeLinecap="round"
              opacity="0.65"
            />
          </g>
        </svg>
      ))}

      {/* Gently Reclining Diagonal Glass Bottle Letter Blending Into Underwater Blue Light */}
      <div className="w-full h-full flex items-start justify-center pt-[29%] md:pt-[32%]">
        <div className="relative w-[108px] md:w-[126px] aspect-square animate-bottle-bob">
          <svg
            viewBox="0 0 180 180"
            className="relative w-full h-full overflow-visible drop-shadow-[0_8px_18px_rgba(7,45,88,0.48)]"
            fill="none"
          >
            <defs>
              {/* Soft Underwater-Tinted Translucent Glass Fill */}
              <linearGradient id={glassBodyGradId} x1="12%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.34" />
                <stop offset="38%" stopColor="#38bdf8" stopOpacity="0.14" />
                <stop offset="76%" stopColor="#0284c7" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#075985" stopOpacity="0.4" />
              </linearGradient>

              {/* Soft Painterly Sunlit Glass Rim (No harsh white vector outline) */}
              <linearGradient id={glassEdgeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e0f7ff" stopOpacity="0.72" />
                <stop offset="45%" stopColor="#7dd3fc" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.58" />
              </linearGradient>

              {/* Submerged Ocean Shadow Inside Lower/Back Side of Bottle */}
              <linearGradient id={glassShadowGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0c4a6e" stopOpacity="0" />
                <stop offset="100%" stopColor="#082f49" stopOpacity="0.34" />
              </linearGradient>

              {/* Cool Submerged Cork Stopper */}
              <linearGradient id={corkGradId} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#5b6f8a" stopOpacity="0.94" />
                <stop offset="100%" stopColor="#2c4464" stopOpacity="0.96" />
              </linearGradient>

              {/* Underwater Blue-Tinted Rolled Parchment Letter */}
              <linearGradient id={scrollGradId} x1="0%" y1="0%" x2="100%" y2="15%">
                <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.88" />
                <stop offset="52%" stopColor="#93c5fd" stopOpacity="0.76" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.62" />
              </linearGradient>

              {/* Deep Sapphire Ribbon Inside Bottle */}
              <linearGradient id={ribbonGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#1e40af" stopOpacity="0.92" />
              </linearGradient>

              <filter id={softEdgeBlurId} x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="0.55" />
              </filter>
            </defs>

            {/* Centered at (90, 90) and tilted diagonally (-54deg) so it drifts lazily in the current */}
            <g transform="translate(50, 4) rotate(-54 40 86)">
              {/* Rolled Underwater-Tinted Scroll Resting Slightly Along Lower Wall */}
              <g opacity="0.92">
                <rect
                  x="33"
                  y="78"
                  width="16"
                  height="64"
                  rx="3.5"
                  transform="rotate(3 41 110)"
                  fill={`url(#${scrollGradId})`}
                  stroke="rgba(59, 130, 246, 0.35)"
                  strokeWidth="0.7"
                />
                {/* Soft inner parchment fold shadow */}
                <path
                  d="M37 84 L35.5 135"
                  stroke="rgba(30, 64, 175, 0.32)"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                {/* Top scroll spiral opening */}
                <ellipse
                  cx="42.5"
                  cy="79"
                  rx="7.2"
                  ry="2.1"
                  transform="rotate(3 42.5 79)"
                  fill="#93c5fd"
                  fillOpacity="0.75"
                  stroke="rgba(30, 64, 175, 0.4)"
                  strokeWidth="0.6"
                />
                {/* Ribbon tied softly around the scroll */}
                <rect
                  x="32.4"
                  y="107"
                  width="17.2"
                  height="4"
                  rx="1"
                  transform="rotate(3 41 109)"
                  fill={`url(#${ribbonGradId})`}
                />
                <path
                  d="M40.5 110 C37.5 114 36 118 37.5 121 M42 110 C45 114 46 118 44 121"
                  stroke="#0284c7"
                  strokeWidth="1.25"
                  strokeOpacity="0.85"
                  strokeLinecap="round"
                />
              </g>

              {/* Slender Submerged Cork */}
              <path
                d="M34 14 L46 14 L44.8 31 L35.2 31 Z"
                fill={`url(#${corkGradId})`}
                stroke="rgba(186, 230, 253, 0.45)"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />
              <ellipse cx="40" cy="14" rx="6" ry="1.8" fill="rgba(186, 230, 253, 0.55)" />

              {/* Tall Slender Glass Bottle Body */}
              <path
                d="M33.5 28 L46.5 28 L45.5 48 C52.5 54 57 62 57 74 L57 146 C57 154 51.5 158 40 158 C28.5 158 23 154 23 146 L23 74 C23 62 27.5 54 34.5 48 Z"
                fill={`url(#${glassBodyGradId})`}
                stroke={`url(#${glassEdgeGradId})`}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              {/* Subtle Underside Underwater Volume Shading */}
              <path
                d="M42 49 C49 55 54.5 63 54.5 74 L54.5 145 C54.5 152 49.5 155.5 42 156 L42 49 Z"
                fill={`url(#${glassShadowGradId})`}
              />

              {/* Slender Bottle Neck Lip */}
              <rect
                x="32"
                y="26"
                width="16"
                height="3.8"
                rx="1.9"
                fill="rgba(186, 230, 253, 0.42)"
                stroke="rgba(224, 247, 255, 0.65)"
                strokeWidth="0.85"
              />

              {/* Soft Painterly Water-Refraction Caustic Along Thick Base */}
              <path
                d="M25.5 147 C28 153.5 33.5 155.5 40 155.5 C46.5 155.5 52 153.5 54.5 147"
                stroke="#bae6fd"
                strokeWidth="1.8"
                strokeOpacity="0.45"
                strokeLinecap="round"
                filter={`url(#${softEdgeBlurId})`}
              />

              {/* Soft Sunbeam Highlight Along Upper Sun-Facing Shoulder & Edge */}
              <path
                d="M26.8 72 C26.8 63 29.5 56 35 51"
                stroke="#e0f7ff"
                strokeWidth="1.5"
                strokeOpacity="0.68"
                strokeLinecap="round"
                filter={`url(#${softEdgeBlurId})`}
              />
              <path
                d="M26.5 80 L26.5 138"
                stroke="#bae6fd"
                strokeWidth="1.2"
                strokeOpacity="0.48"
                strokeLinecap="round"
                filter={`url(#${softEdgeBlurId})`}
              />
              <path
                d="M53.5 78 L53.5 132"
                stroke="#7dd3fc"
                strokeWidth="0.9"
                strokeOpacity="0.32"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
