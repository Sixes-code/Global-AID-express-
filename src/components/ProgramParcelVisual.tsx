import type { AidProgram } from '../types';

interface ProgramParcelVisualProps {
  category: AidProgram['category'];
  currency: AidProgram['currency'];
}

export function ProgramParcelVisual({ category, currency }: ProgramParcelVisualProps) {
  const accentColor =
    category === 'institutional'
      ? '#4c1d95'
      : category === 'development'
        ? '#ea580c'
        : '#3b0764';

  const bandColor = currency === 'EUR' ? '#ea580c' : '#f97316';

  return (
    <div
      className="relative w-20 h-20 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-105"
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
        {/* Soft shadow */}
        <ellipse cx="60" cy="105" rx="40" ry="7" fill="rgba(46,16,101,0.12)" />

        {/* Left face of 3D isometric parcel */}
        <polygon points="60,64 20,44 20,86 60,104" fill="#b88854" stroke="#2e1065" strokeWidth="1.5" />
        {/* Right face of 3D isometric parcel */}
        <polygon points="60,64 100,44 100,86 60,104" fill="#cfa16d" stroke="#2e1065" strokeWidth="1.5" />
        {/* Top face of 3D isometric parcel */}
        <polygon points="60,24 100,44 60,64 20,44" fill="#e2b987" stroke="#2e1065" strokeWidth="1.5" />

        {/* Orange strapping band across top and right */}
        <polygon points="40,34 80,54 72,58 32,38" fill={bandColor} />
        <polygon points="72,58 80,54 80,95 72,99" fill="#c2410c" />

        {/* Cross strap on left */}
        <polygon points="40,54 48,58 48,99 40,95" fill={bandColor} />

        {/* Deep violet corner guards */}
        <polygon points="20,44 28,40 28,48 20,52" fill={accentColor} />
        <polygon points="100,44 92,40 92,48 100,52" fill={accentColor} />
        <polygon points="60,64 53,60 53,69 60,72 67,69 67,60" fill={accentColor} />
        <polygon points="60,104 54,101 54,94 60,97 66,94 66,101" fill={accentColor} />

        {/* Top currency seal */}
        <circle cx="60" cy="44" r="10" fill="#2e1065" />
        <text
          x="60"
          y="48"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="10"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {currency === 'EUR' ? '€' : '$'}
        </text>
      </svg>
    </div>
  );
}
