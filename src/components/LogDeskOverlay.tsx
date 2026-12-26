import React, { useId } from 'react';

interface LightDustSpec {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  tone: 'white' | 'ivory' | 'sky';
  variant: 'a' | 'b';
}

const DESK_LIGHT_DUST: LightDustSpec[] = [
  { left: '16%', top: '14%', size: 2, duration: '7.4s', delay: '0s', tone: 'ivory', variant: 'a' },
  { left: '34%', top: '18%', size: 1.6, duration: '8.6s', delay: '-1.8s', tone: 'white', variant: 'b' },
  { left: '58%', top: '12%', size: 2.2, duration: '6.9s', delay: '-3.1s', tone: 'sky', variant: 'a' },
  { left: '78%', top: '20%', size: 1.8, duration: '9.2s', delay: '-0.9s', tone: 'ivory', variant: 'b' },
  { left: '22%', top: '30%', size: 2.4, duration: '7.8s', delay: '-4.2s', tone: 'white', variant: 'a' },
  { left: '46%', top: '28%', size: 1.6, duration: '8.4s', delay: '-2.4s', tone: 'sky', variant: 'b' },
  { left: '70%', top: '32%', size: 2, duration: '7.1s', delay: '-5.1s', tone: 'ivory', variant: 'a' },
  { left: '86%', top: '36%', size: 1.8, duration: '8.9s', delay: '-1.3s', tone: 'white', variant: 'b' },
  { left: '14%', top: '44%', size: 2.2, duration: '7.6s', delay: '-3.7s', tone: 'sky', variant: 'b' },
  { left: '32%', top: '42%', size: 2.5, duration: '6.7s', delay: '-2.0s', tone: 'white', variant: 'a' },
  { left: '52%', top: '46%', size: 1.8, duration: '8.3s', delay: '-4.8s', tone: 'ivory', variant: 'b' },
  { left: '66%', top: '48%', size: 2.2, duration: '7.5s', delay: '-0.5s', tone: 'white', variant: 'a' },
  { left: '82%', top: '52%', size: 1.6, duration: '9.0s', delay: '-6.0s', tone: 'sky', variant: 'b' },
  { left: '20%', top: '58%', size: 2, duration: '8.1s', delay: '-2.9s', tone: 'ivory', variant: 'a' },
  { left: '40%', top: '56%', size: 2.4, duration: '7.2s', delay: '-5.4s', tone: 'white', variant: 'b' },
  { left: '58%', top: '62%', size: 1.8, duration: '8.7s', delay: '-1.6s', tone: 'sky', variant: 'a' },
  { left: '74%', top: '60%', size: 2, duration: '7.0s', delay: '-3.9s', tone: 'ivory', variant: 'b' },
  { left: '28%', top: '70%', size: 1.8, duration: '8.5s', delay: '-4.4s', tone: 'white', variant: 'a' },
  { left: '48%', top: '68%', size: 2.2, duration: '7.3s', delay: '-0.8s', tone: 'sky', variant: 'b' },
  { left: '68%', top: '72%', size: 1.6, duration: '9.1s', delay: '-2.6s', tone: 'ivory', variant: 'a' },
];

export const LogDeskOverlay: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const steamGradId = `log-steam-grad-${uid}`;
  const steamBlurId = `log-steam-blur-${uid}`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]" aria-hidden="true">
      {/* Subtle Wispy White Steam Rising From the Hot Teacup */}
      <svg
        viewBox="0 0 900 1600"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        fill="none"
      >
        <defs>
          <linearGradient id={steamGradId} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="30%" stopColor="#f8fafc" stopOpacity="0.58" />
            <stop offset="72%" stopColor="#e0f2fe" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <filter id={steamBlurId} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Left Wispy Steam Plume */}
        <path
          d="M585 286 C565 245 606 205 586 164 C568 128 598 96 588 64"
          stroke={`url(#${steamGradId})`}
          strokeWidth="16"
          strokeLinecap="round"
          filter={`url(#${steamBlurId})`}
          className="animate-tea-steam-a"
          style={{ transformOrigin: '586px 286px', animationDuration: '5.6s', animationDelay: '0s' }}
        />

        {/* Center Main Steam Plume */}
        <path
          d="M632 280 C656 238 610 192 638 148 C658 116 624 84 640 50"
          stroke={`url(#${steamGradId})`}
          strokeWidth="20"
          strokeLinecap="round"
          filter={`url(#${steamBlurId})`}
          className="animate-tea-steam-b"
          style={{ transformOrigin: '632px 280px', animationDuration: '6.2s', animationDelay: '-2.1s' }}
        />

        {/* Right Delicate Steam Plume */}
        <path
          d="M676 288 C698 250 660 210 682 170 C698 140 670 108 682 78"
          stroke={`url(#${steamGradId})`}
          strokeWidth="14"
          strokeLinecap="round"
          filter={`url(#${steamBlurId})`}
          className="animate-tea-steam-a"
          style={{ transformOrigin: '676px 288px', animationDuration: '5.9s', animationDelay: '-3.8s' }}
        />
      </svg>

      {/* Tiny Sunlit Light-Dust Motes Floating Over the Desk */}
      {DESK_LIGHT_DUST.map((mote, idx) => {
        const bgColor =
          mote.tone === 'white'
            ? 'rgba(255, 255, 255, 0.92)'
            : mote.tone === 'ivory'
              ? 'rgba(240, 249, 255, 0.88)'
              : 'rgba(186, 230, 253, 0.85)';

        const glowShadow =
          mote.tone === 'sky'
            ? '0 0 5px 1px rgba(125, 211, 252, 0.75)'
            : '0 0 5px 1px rgba(255, 255, 255, 0.8)';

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
    </div>
  );
};
