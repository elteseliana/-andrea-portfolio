/* Original hand-drawn-style illustrations, drawn in SVG (no outside artwork). */

/** A watercolour-ish wobble so shapes look painted, not vector-perfect. */
function PaintFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
      <feDisplacementMap in="SourceGraphic" scale="3.2" />
    </filter>
  );
}

/** Blue-striped vase with rose & plum blooms. */
export function FlowerVase({ className }: { className?: string }) {
  const blooms: [number, number, number, string][] = [
    [62, 40, 13, "#d595a0"],
    [92, 30, 15, "#e3aab3"],
    [120, 46, 12, "#a0688a"],
    [76, 66, 12, "#c97f8e"],
    [108, 70, 13, "#e3aab3"],
    [48, 70, 10, "#a0688a"],
    [136, 74, 10, "#d595a0"],
  ];
  return (
    <svg viewBox="0 0 180 230" className={className} aria-hidden>
      <defs>
        <PaintFilter id="paint-vase" />
        <clipPath id="vase-body">
          <path d="M66 120c-4 10-18 26-18 52 0 30 18 48 42 48s42-18 42-48c0-26-14-42-18-52z" />
        </clipPath>
      </defs>
      <g filter="url(#paint-vase)">
        {/* stems & leaves */}
        <g stroke="#7f9a6a" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M90 122C88 96 70 72 62 42" />
          <path d="M90 122c2-34 2-62 2-90" />
          <path d="M92 122c8-26 18-52 28-74" />
          <path d="M88 122c-6-20-8-36-12-54" />
          <path d="M94 122c4-18 10-36 14-50" />
          <path d="M86 120c-12-16-24-30-38-48" />
          <path d="M96 120c14-14 26-28 40-44" />
        </g>
        <g fill="#9bb07f" opacity="0.85">
          <path d="M72 92c-10-2-18 2-20 8 8 2 16-2 20-8z" />
          <path d="M108 96c10-4 18-1 21 4-8 3-16 1-21-4z" />
          <path d="M84 104c-6-8-14-10-19-8 3 7 11 10 19 8z" />
        </g>
        {/* blooms: overlapping washes */}
        {blooms.map(([x, y, r, c], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill={c} opacity="0.55" />
            <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.62} fill={c} opacity="0.55" />
            <circle cx={x + r * 0.25} cy={y + r * 0.2} r={r * 0.5} fill="#fffcf5" opacity="0.35" />
            <circle cx={x} cy={y} r={r * 0.22} fill="#6d2f52" opacity="0.55" />
          </g>
        ))}
        {/* vase */}
        <path d="M66 120c-4 10-18 26-18 52 0 30 18 48 42 48s42-18 42-48c0-26-14-42-18-52z" fill="#eef1fa" />
        <g clipPath="url(#vase-body)" fill="#8b9fd3" opacity="0.75">
          {[44, 58, 72, 86, 100, 114, 128].map((x) => (
            <rect key={x} x={x} y="110" width="6.5" height="120" rx="3" />
          ))}
        </g>
        <path d="M64 116h52" stroke="#8b9fd3" strokeWidth="5" strokeLinecap="round" />
        {/* handles */}
        <path d="M62 132c-12 0-14 16-4 20" stroke="#8b9fd3" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M118 132c12 0 14 16 4 20" stroke="#8b9fd3" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* soft shadow */}
        <ellipse cx="100" cy="222" rx="46" ry="5" fill="#b9a98a" opacity="0.25" />
      </g>
    </svg>
  );
}

/** Tiny tennis racket + ball, for empty states. */
export function RacketSketch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <defs>
        <PaintFilter id="paint-racket" />
      </defs>
      <g filter="url(#paint-racket)" fill="none" strokeLinecap="round">
        <ellipse cx="34" cy="30" rx="18" ry="22" transform="rotate(-30 34 30)" stroke="#2f4f3c" strokeWidth="3" />
        <g stroke="#a9bfa3" strokeWidth="1">
          {[-12, -6, 0, 6, 12].map((d) => (
            <path key={d} d={`M${22 + d} 12 L${44 + d} 50`} />
          ))}
        </g>
        <path d="M46 50l18 18" stroke="#8a6a24" strokeWidth="5" />
        <circle cx="62" cy="22" r="7" fill="#e7e08a" stroke="#c9c06a" strokeWidth="1" />
      </g>
    </svg>
  );
}
