interface ClockMascotProps {
  size?: number;
  running?: boolean;
  thinking?: boolean;
  progress?: number; // 0..1
  complete?: boolean;
}

/**
 * Playful, serene Glass Horizon animated clock character.
 * Blends sky/teal/indigo gradients with subtle blinking eyes and ticking hands.
 */
export function ClockMascot({
  size = 56,
  running = false,
  thinking = false,
  progress = 0,
  complete = false,
}: ClockMascotProps) {
  const ringRadius = 29;
  const circumference = 2 * Math.PI * ringRadius;
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const dashOffset = circumference * (1 - clampedProgress);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="block shrink-0"
    >
      <defs>
        <linearGradient id="clockBodyGrad" x1="12" y1="10" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="55%" stopColor="#0f1e36" />
          <stop offset="100%" stopColor="#0b1526" />
        </linearGradient>
        <linearGradient id="clockRimGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <linearGradient id="clockEarGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>

      {/* Cute minimal top alarm bells */}
      <path
        d="M14 14.5C11.5 11.2 12.2 7.2 15.2 6.2C17.8 5.4 20.4 6.9 21.8 9.2"
        fill="url(#clockEarGrad)"
        opacity="0.92"
      />
      <path
        d="M50 14.5C52.5 11.2 51.8 7.2 48.8 6.2C46.2 5.4 43.6 6.9 42.2 9.2"
        fill="url(#clockEarGrad)"
        opacity="0.92"
      />
      {/* Top bell knob */}
      <rect x="30.5" y="4.5" width="3" height="4.5" rx="1.5" fill="#7dd3fc" />
      <rect x="27" y="3.5" width="10" height="2.8" rx="1.4" fill="#5eead4" />

      {/* Little feet */}
      <path d="M22 55.5L19 59.5" stroke="#7dd3fc" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M42 55.5L45 59.5" stroke="#7dd3fc" strokeWidth="2.6" strokeLinecap="round" />

      {/* Outer progress track */}
      <circle
        cx="32"
        cy="34"
        r={ringRadius}
        stroke="rgba(125, 211, 252, 0.2)"
        strokeWidth="2.5"
        fill="none"
      />
      {(running || clampedProgress > 0) && (
        <circle
          cx="32"
          cy="34"
          r={ringRadius}
          stroke={complete ? '#34d399' : 'url(#clockRimGrad)'}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 32 34)"
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      )}

      {/* Main glass body */}
      <circle
        cx="32"
        cy="34"
        r="24.5"
        fill="url(#clockBodyGrad)"
        stroke="url(#clockRimGrad)"
        strokeWidth="2.2"
      />

      {/* Subtle glass highlight crescent */}
      <path
        d="M17 22C21 15.5 29 12.5 38 14.5"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Minimal hour ticks */}
      <circle cx="32" cy="14" r="1.3" fill="#bae6fd" opacity="0.8" />
      <circle cx="32" cy="54" r="1.2" fill="#94a3b8" opacity="0.5" />
      <circle cx="12" cy="34" r="1.2" fill="#94a3b8" opacity="0.5" />
      <circle cx="52" cy="34" r="1.2" fill="#94a3b8" opacity="0.5" />

      {/* Expressive blinking eyes */}
      <g className="clock-eye">
        <circle cx={thinking ? 24 : 24.5} cy={thinking ? 26.5 : 28.5} r="2.6" fill="#e0f2fe" />
        <circle cx={thinking ? 24.8 : 25.3} cy={thinking ? 25.7 : 27.7} r="0.9" fill="#38bdf8" />
      </g>
      <g className="clock-eye" style={{ animationDelay: '0.08s' }}>
        <circle cx={thinking ? 39 : 39.5} cy={thinking ? 26.5 : 28.5} r="2.6" fill="#e0f2fe" />
        <circle cx={thinking ? 39.8 : 40.3} cy={thinking ? 25.7 : 27.7} r="0.9" fill="#38bdf8" />
      </g>

      {/* Soft glowing cheeks */}
      <ellipse cx="19.5" cy="32.5" rx="2.6" ry="1.4" fill="#38bdf8" opacity="0.28" />
      <ellipse cx="44.5" cy="32.5" rx="2.6" ry="1.4" fill="#5eead4" opacity="0.28" />

      {/* Animated clock hands */}
      <line
        x1="32"
        y1="34"
        x2="32"
        y2="24"
        stroke="#bae6fd"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.88"
        transform={running ? 'rotate(-35 32 34)' : 'rotate(-15 32 34)'}
      />
      <line
        x1="32"
        y1="34"
        x2="40"
        y2="34"
        stroke="#5eead4"
        strokeWidth="1.9"
        strokeLinecap="round"
        className={running || thinking ? 'clock-second-hand-running' : 'clock-second-hand'}
      />
      <circle cx="32" cy="34" r="2.2" fill="#e0f2fe" />

      {/* Friendly smile */}
      <path
        d={
          complete
            ? 'M25.5 41C27.5 45.2 36.5 45.2 38.5 41'
            : thinking
              ? 'M27.5 42.5C29.5 41.2 34.5 41.2 36.5 42.5'
              : 'M26.5 41.2C28.5 44.2 35.5 44.2 37.5 41.2'
        }
        stroke="#7dd3fc"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
