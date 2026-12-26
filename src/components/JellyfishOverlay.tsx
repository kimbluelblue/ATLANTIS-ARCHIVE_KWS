import React, { useId } from 'react';

interface DustMote {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  tone: 'white' | 'ice' | 'sky' | 'cobalt';
  variant: 'a' | 'b';
}

const ABYSS_DUST_MOTES: DustMote[] = [
  { left: '14%', top: '14%', size: 2.5, duration: '6.8s', delay: '0s', tone: 'white', variant: 'a' },
  { left: '26%', top: '22%', size: 2, duration: '8.2s', delay: '-1.5s', tone: 'sky', variant: 'b' },
  { left: '38%', top: '12%', size: 3, duration: '7.4s', delay: '-3.1s', tone: 'ice', variant: 'a' },
  { left: '62%', top: '15%', size: 2, duration: '9.1s', delay: '-2.2s', tone: 'cobalt', variant: 'b' },
  { left: '76%', top: '20%', size: 2.8, duration: '6.4s', delay: '-4.0s', tone: 'white', variant: 'a' },
  { left: '86%', top: '28%', size: 2, duration: '8.7s', delay: '-0.8s', tone: 'sky', variant: 'b' },
  { left: '10%', top: '34%', size: 3, duration: '7.9s', delay: '-5.2s', tone: 'ice', variant: 'b' },
  { left: '22%', top: '42%', size: 2.2, duration: '6.5s', delay: '-2.7s', tone: 'white', variant: 'a' },
  { left: '34%', top: '36%', size: 1.8, duration: '8.5s', delay: '-4.8s', tone: 'cobalt', variant: 'b' },
  { left: '68%', top: '35%', size: 2.5, duration: '7.1s', delay: '-1.9s', tone: 'ice', variant: 'a' },
  { left: '82%', top: '44%', size: 2.2, duration: '9.4s', delay: '-6.1s', tone: 'white', variant: 'b' },
  { left: '16%', top: '54%', size: 2.6, duration: '8.0s', delay: '-3.6s', tone: 'sky', variant: 'a' },
  { left: '30%', top: '60%', size: 2, duration: '6.9s', delay: '-0.4s', tone: 'white', variant: 'b' },
  { left: '46%', top: '52%', size: 2.2, duration: '7.6s', delay: '-5.5s', tone: 'ice', variant: 'a' },
  { left: '58%', top: '48%', size: 2.8, duration: '8.8s', delay: '-2.4s', tone: 'sky', variant: 'b' },
  { left: '74%', top: '56%', size: 2, duration: '7.2s', delay: '-4.3s', tone: 'cobalt', variant: 'a' },
  { left: '88%', top: '52%', size: 2.5, duration: '6.6s', delay: '-1.1s', tone: 'ice', variant: 'b' },
  { left: '24%', top: '70%', size: 2, duration: '9.0s', delay: '-6.8s', tone: 'sky', variant: 'a' },
  { left: '48%', top: '66%', size: 2.5, duration: '7.7s', delay: '-3.0s', tone: 'white', variant: 'b' },
  { left: '66%', top: '68%', size: 2.2, duration: '8.3s', delay: '-5.0s', tone: 'ice', variant: 'a' },
  { left: '80%', top: '64%', size: 1.8, duration: '7.5s', delay: '-2.0s', tone: 'cobalt', variant: 'b' },
];

export const JellyfishOverlay: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const bellGradId = `jf-bell-${uid}`;
  const rimGradId = `jf-rim-${uid}`;
  const coreGradId = `jf-core-${uid}`;
  const tentacleGradA = `jf-tent-a-${uid}`;
  const tentacleGradB = `jf-tent-b-${uid}`;
  const glowFilterId = `jf-glow-${uid}`;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[6]"
      aria-hidden="true"
    >
      {/* Floating Blue & White Light-Dust Motes Around the Jellyfish */}
      {ABYSS_DUST_MOTES.map((mote, idx) => {
        const bgColor =
          mote.tone === 'white'
            ? 'rgba(255, 255, 255, 0.92)'
            : mote.tone === 'ice'
              ? 'rgba(224, 247, 255, 0.88)'
              : mote.tone === 'sky'
                ? 'rgba(125, 211, 252, 0.88)'
                : 'rgba(96, 165, 250, 0.85)';

        const glowShadow =
          mote.tone === 'white' || mote.tone === 'ice'
            ? '0 0 6px 1px rgba(224, 247, 255, 0.85), 0 0 12px rgba(56, 189, 248, 0.55)'
            : '0 0 7px 1px rgba(56, 189, 248, 0.9), 0 0 14px rgba(37, 99, 235, 0.6)';

        return (
          <span
            key={idx}
            className={`absolute rounded-full ${
              mote.variant === 'a' ? 'animate-abyss-dust-a' : 'animate-abyss-dust-b'
            }`}
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              backgroundColor: bgColor,
              boxShadow: glowShadow,
              animationDuration: mote.duration,
              animationDelay: mote.delay,
            }}
          />
        );
      })}

      {/* Translucent Bioluminescent Blue Jellyfish */}
      <div className="w-full h-full flex items-start justify-center pt-[24%] md:pt-[26%]">
        <div className="relative w-14 md:w-[64px] aspect-[120/235] animate-jellyfish-float mix-blend-screen">
          <svg
            viewBox="0 0 120 235"
            className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(125,211,252,0.92)] drop-shadow-[0_0_20px_rgba(37,99,235,0.75)]"
            fill="none"
          >
            <defs>
              {/* Glass-like Translucent Bell Fill so dark sea shines through */}
              <radialGradient id={bellGradId} cx="50%" cy="22%" r="76%">
                <stop offset="0%" stopColor="#e0f7ff" stopOpacity="0.46" />
                <stop offset="32%" stopColor="#7dd3fc" stopOpacity="0.26" />
                <stop offset="72%" stopColor="#2563eb" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.44" />
              </radialGradient>

              <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.88" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.88" />
              </linearGradient>

              <radialGradient id={coreGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.86" />
                <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
              </radialGradient>

              <linearGradient id={tentacleGradA} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#e0f7ff" stopOpacity="0.82" />
                <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.55" />
                <stop offset="72%" stopColor="#2563eb" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
              </linearGradient>

              <linearGradient id={tentacleGradB} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.62" />
                <stop offset="45%" stopColor="#60a5fa" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
              </linearGradient>

              <filter id={glowFilterId} x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Gossamer Outer Trailing Tentacles */}
            <g style={{ transformOrigin: '60px 56px' }} className="animate-tentacle-sway-a">
              <path
                d="M33 54 C28 90 36 125 30 160 C26 185 33 206 29 226"
                stroke={`url(#${tentacleGradB})`}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <path
                d="M87 54 C92 92 84 128 90 162 C94 186 87 207 91 226"
                stroke={`url(#${tentacleGradB})`}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <path
                d="M40 56 C35 94 44 128 37 164 C33 188 40 209 36 229"
                stroke={`url(#${tentacleGradB})`}
                strokeWidth="1"
                strokeLinecap="round"
              />
            </g>

            <g
              style={{ transformOrigin: '60px 56px', animationDelay: '-1.6s' }}
              className="animate-tentacle-sway-b"
            >
              <path
                d="M47 57 C41 92 50 126 43 162 C38 186 45 209 41 231"
                stroke={`url(#${tentacleGradA})`}
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <path
                d="M74 57 C80 93 71 127 78 162 C83 186 75 209 79 231"
                stroke={`url(#${tentacleGradA})`}
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <path
                d="M80 56 C85 95 76 130 83 166 C87 190 80 211 84 229"
                stroke={`url(#${tentacleGradB})`}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>

            {/* Translucent Glowing Inner Oral Arms */}
            <g
              style={{ transformOrigin: '60px 55px', animationDelay: '-0.7s' }}
              className="animate-tentacle-sway-a"
            >
              <path
                d="M54 55 C49 84 58 112 52 142 C48 164 55 186 51 212"
                stroke={`url(#${tentacleGradA})`}
                strokeWidth="1.65"
                strokeLinecap="round"
                filter={`url(#${glowFilterId})`}
              />
              <path
                d="M66 55 C71 84 62 112 68 142 C72 164 65 186 69 212"
                stroke={`url(#${tentacleGradA})`}
                strokeWidth="1.65"
                strokeLinecap="round"
                filter={`url(#${glowFilterId})`}
              />
            </g>

            <g
              style={{ transformOrigin: '60px 55px', animationDelay: '-2.3s' }}
              className="animate-tentacle-sway-b"
            >
              <path
                d="M60 55 C55 86 65 116 58 148 C54 174 62 199 59 225"
                stroke={`url(#${tentacleGradA})`}
                strokeWidth="1.95"
                strokeLinecap="round"
                filter={`url(#${glowFilterId})`}
              />
              <path
                d="M58 57 C62 84 55 110 62 138 C66 160 59 181 63 203"
                stroke="#e0f7ff"
                strokeWidth="0.75"
                strokeOpacity="0.65"
                strokeLinecap="round"
              />
            </g>

            {/* Crystal-Translucent Radiant Bell */}
            <g style={{ transformOrigin: '60px 42px' }} className="animate-jellyfish-bell">
              <ellipse
                cx="60"
                cy="49"
                rx="10"
                ry="11"
                fill={`url(#${coreGradId})`}
                filter={`url(#${glowFilterId})`}
              />

              <path
                d="M28 52 C27 30 42 17 60 17 C78 17 93 30 92 52 C86 56 80 54 75 56 C70 58 65 55 60 56 C55 55 50 58 45 56 C40 54 34 56 28 52 Z"
                fill={`url(#${bellGradId})`}
                stroke={`url(#${rimGradId})`}
                strokeWidth="1.5"
                filter={`url(#${glowFilterId})`}
              />

              <path
                d="M60 19 C56 30 54 42 55 54"
                stroke="#e0f7ff"
                strokeWidth="0.85"
                strokeOpacity="0.55"
                strokeLinecap="round"
              />
              <path
                d="M60 19 C64 30 66 42 65 54"
                stroke="#e0f7ff"
                strokeWidth="0.85"
                strokeOpacity="0.55"
                strokeLinecap="round"
              />
              <path
                d="M52 21 C43 31 39 41 39 53"
                stroke="#7dd3fc"
                strokeWidth="0.75"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              <path
                d="M68 21 C77 31 81 41 81 53"
                stroke="#7dd3fc"
                strokeWidth="0.75"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />

              <path
                d="M36 37 C42 24 51 20 60 20 C69 20 78 24 84 37"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeOpacity="0.9"
                strokeLinecap="round"
              />

              <path
                d="M29 52 C35 55 40 54 45 56 C50 57.5 55 55 60 56 C65 55 70 57.5 75 56 C80 54 85 55 91 52"
                stroke="#e0f7ff"
                strokeWidth="1.6"
                strokeOpacity="0.95"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
