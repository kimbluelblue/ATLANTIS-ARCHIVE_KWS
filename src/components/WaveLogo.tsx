import React, { useId } from 'react';

interface WaveLogoProps {
  className?: string;
  variant?: 'ocean-light' | 'ocean-blue';
  fillProgress?: number;
  wavePhase?: number;
  ariaLabel?: string;
}

export const WaveLogo: React.FC<WaveLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'ocean-light',
  fillProgress,
  wavePhase = 0,
  ariaLabel = 'Atlanties Archive 로고',
}) => {
  const rawId = useId().replace(/:/g, '');
  const filterId = `waveKey_${rawId}`;
  const clipId = `waveClip_${rawId}`;
  const maskId = `waveMask_${rawId}`;
  const fillGradId = `waveFill_${rawId}`;
  const glassGradId = `waveGlass_${rawId}`;

  const isAnimatedFill = typeof fillProgress === 'number';
  const clampedProgress = isAnimatedFill ? Math.max(0, Math.min(100, fillProgress)) : 100;

  const fillY = 114 - (clampedProgress / 100) * 110;
  const waveShift = Math.sin(wavePhase) * 6;
  const waveAmp = clampedProgress >= 99 ? 0 : 4.5;

  const waterFillPath = `
    M -20 ${fillY}
    Q 15 ${fillY - waveAmp + waveShift * 0.3}, 50 ${fillY}
    T 120 ${fillY}
    T 150 ${fillY}
    L 150 135
    L -20 135
    Z
  `;

  return (
    <svg
      viewBox="0 0 120 120"
      className={`overflow-visible ${className}`}
      aria-label={ariaLabel}
    >
      <defs>
        {/* Isolate the uploaded wave emblem from its white background & watermark lines */}
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="-4.2 0 0 0 2.55  -4.2 0 0 0 2.55  -4.2 0 0 0 2.55  0 0 0 0 1"
          />
        </filter>

        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="50" />
        </clipPath>

        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect x="0" y="0" width="120" height="120" fill="black" />
          <g clipPath={`url(#${clipId})`}>
            <image
              href="/assets/aistudio/0f8399f0aee45ffedc8466a78f8777f9_1__886db1d4.jpg"
              x="-24"
              y="-6"
              width="160"
              height="134"
              preserveAspectRatio="none"
              filter={`url(#${filterId})`}
            />
          </g>
        </mask>

        {variant === 'ocean-light' ? (
          <>
            <linearGradient id={fillGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#e0f7ff" />
              <stop offset="100%" stopColor="#9ce3ff" />
            </linearGradient>
            <radialGradient id={glassGradId} cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="rgba(224, 247, 255, 0.16)" />
              <stop offset="100%" stopColor="rgba(186, 230, 253, 0.05)" />
            </radialGradient>
          </>
        ) : (
          <>
            <linearGradient id={fillGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#075985" />
            </linearGradient>
            <radialGradient id={glassGradId} cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e0f2fe" />
            </radialGradient>
          </>
        )}
      </defs>

      {/* Circular medallion frame for round balance & stability */}
      <circle
        cx="60"
        cy="60"
        r="53"
        fill={`url(#${glassGradId})`}
        stroke={variant === 'ocean-light' ? 'rgba(224, 247, 255, 0.34)' : 'rgba(56, 189, 248, 0.45)'}
        strokeWidth={variant === 'ocean-light' ? '0.9' : '1.4'}
      />
      <circle
        cx="60"
        cy="60"
        r="57"
        fill="none"
        stroke={variant === 'ocean-light' ? 'rgba(186, 230, 253, 0.48)' : 'rgba(2, 132, 199, 0.35)'}
        strokeWidth={variant === 'ocean-light' ? '1.2' : '1.6'}
      />

      {/* Masked spiral wave emblem */}
      <g mask={`url(#${maskId})`}>
        {isAnimatedFill && (
          <rect
            x="0"
            y="0"
            width="120"
            height="120"
            fill="rgba(224, 247, 255, 0.28)"
          />
        )}
        {isAnimatedFill ? (
          <path d={waterFillPath} fill={`url(#${fillGradId})`} />
        ) : (
          <rect x="0" y="0" width="120" height="120" fill={`url(#${fillGradId})`} />
        )}
      </g>
    </svg>
  );
};
