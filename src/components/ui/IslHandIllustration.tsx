import type { GestureId } from '../../types/glove';

interface IslHandIllustrationProps {
  gestureId: GestureId;
  size?: 'sm' | 'lg';
}

export function IslHandIllustration({
  gestureId,
  size = 'sm',
}: IslHandIllustrationProps) {
  const dims = size === 'lg' ? 'h-24 w-24' : 'h-12 w-12';

  // Finger extension map [thumb, index, middle, ring, pinky] for clear technical silhouette
  const ext: Record<GestureId, [boolean, boolean, boolean, boolean, boolean]> = {
    hello: [true, true, true, true, true],
    'thank-you': [true, true, true, true, true],
    yes: [false, false, false, false, false],
    no: [true, true, true, false, false],
    water: [false, true, true, true, false],
    food: [false, false, false, false, false],
    sorry: [true, false, false, false, true],
    please: [true, true, true, true, true],
    help: [true, false, false, false, false],
  };

  const [tOpen, iOpen, mOpen, rOpen, pOpen] = ext[gestureId];

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`${dims} shrink-0 rounded-lg border border-white/10 bg-[#080b10] p-1`}
      aria-hidden="true"
    >
      {/* Secondary supporting base palm for Help */}
      {gestureId === 'help' && (
        <path
          d="M12 52 H52 C54 52 54 56 50 56 H14 C10 56 10 52 12 52 Z"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeDasharray="3 2"
          fill="rgba(56,189,248,0.12)"
        />
      )}

      {/* Palm Base */}
      <rect
        x="21"
        y="30"
        width="22"
        height="19"
        rx="6"
        fill="#141c28"
        stroke="#64748b"
        strokeWidth="1.6"
      />

      {/* Thumb */}
      {tOpen ? (
        <path
          d={
            gestureId === 'help'
              ? 'M21 35 L15 20'
              : 'M21 38 L12 31'
          }
          stroke="#38bdf8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M21 39 L28 38"
          stroke="#475569"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}

      {/* Index Finger */}
      <path
        d={iOpen ? 'M24 30 L24 14' : 'M24 30 L24 25'}
        stroke={iOpen ? '#38bdf8' : '#475569'}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Middle Finger */}
      <path
        d={mOpen ? 'M30 30 L30 11' : 'M30 30 L30 24'}
        stroke={mOpen ? '#38bdf8' : '#475569'}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Ring Finger */}
      <path
        d={rOpen ? 'M36 30 L36 13' : 'M36 30 L36 25'}
        stroke={rOpen ? '#38bdf8' : '#475569'}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Little Finger */}
      <path
        d={pOpen ? 'M41 31 L42 18' : 'M41 31 L41 26'}
        stroke={pOpen ? '#38bdf8' : '#475569'}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Bunched fingertip cluster highlight for Food */}
      {gestureId === 'food' && (
        <circle
          cx="31"
          cy="22"
          r="5"
          stroke="#22d3ee"
          strokeWidth="1.6"
          fill="rgba(34,211,238,0.16)"
        />
      )}

      {/* Distinct Movement Vector Indicators */}
      {gestureId === 'hello' && (
        <path
          d="M12 12 C18 7, 24 7, 28 11 M46 11 C50 7, 54 10, 54 16"
          stroke="#22d3ee"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {gestureId === 'thank-you' && (
        <path
          d="M46 22 C52 26, 54 34, 48 42 M45 40 L48 43 L52 40"
          stroke="#22d3ee"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {gestureId === 'yes' && (
        <path
          d="M50 22 L50 38 M47 35 L50 39 L53 35"
          stroke="#22d3ee"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {gestureId === 'no' && (
        <path
          d="M10 18 H20 M44 18 H54 M13 15 L10 18 L13 21 M51 15 L54 18 L51 21"
          stroke="#22d3ee"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {gestureId === 'water' && (
        <path
          d="M49 16 C52 20, 52 24, 48 28 M47 25 L48 29 L52 28"
          stroke="#22d3ee"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
      {gestureId === 'food' && (
        <path
          d="M31 14 L31 8 M28 11 L31 8 L34 11"
          stroke="#22d3ee"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {(gestureId === 'sorry' || gestureId === 'please') && (
        <path
          d="M47 36 A9 9 0 1 1 44 26 M42 23 L45 26 L41 28"
          stroke="#22d3ee"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {gestureId === 'help' && (
        <path
          d="M51 44 L51 24 M48 27 L51 23 L54 27"
          stroke="#22d3ee"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
