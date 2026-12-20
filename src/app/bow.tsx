// The satin bow from the card, drawn as SVG so each part can be animated on its own.
// The knot sits at (120, 80); CSS transforms on the parts use that as their origin.

const SPRIGS: [number, number][] = [
  [60, 30], [80, 13], [101, 5], [124, 3], [146, 9], [166, 21], [182, 37],
];

const BLOSSOM: [number, number][] = [[0, 0], [-5.5, 3], [4.5, 4], [-1.5, -5.5], [5, -3.5]];

function sparkle(cx: number, cy: number, r: number) {
  return `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;
}

const loop = (
  <>
    <path
      d="M120 81C98 44 40 28 23 57C10 82 46 105 120 83Z"
      fill="url(#bow-satin)"
      stroke="#83acd9"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M120 82C101 71 73 66 56 74C74 85 100 87 120 82Z" fill="#7fa9d6" opacity="0.4" />
    <path d="M35 61C43 45 70 40 93 51" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
  </>
);

export function Bow({ className = "" }: { className?: string }) {
  return (
    <svg className={`bow ${className}`} viewBox="0 0 240 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bow-satin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f8ff" />
          <stop offset="0.5" stopColor="#c4ddf6" />
          <stop offset="1" stopColor="#92bbe6" />
        </linearGradient>
        <linearGradient id="bow-tail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9eafa" />
          <stop offset="0.55" stopColor="#a6c9ee" />
          <stop offset="1" stopColor="#cfe3f7" />
        </linearGradient>
      </defs>

      <g className="bow-sprigs">
        {SPRIGS.map(([x, y]) => (
          <path
            key={`s${x}`}
            d={`M120 80Q${(120 + x) / 2 + (x < 120 ? 8 : -8)} ${(80 + y) / 2} ${x} ${y}`}
            fill="none"
            stroke="#93aa9c"
            strokeWidth="1.2"
          />
        ))}
        {SPRIGS.flatMap(([x, y]) =>
          BLOSSOM.map(([dx, dy]) => (
            <circle key={`b${x}${dx}${dy}`} cx={x + dx} cy={y + dy} r="3.2" fill="#fff" stroke="#b7c8bf" strokeWidth="0.7" />
          )),
        )}
      </g>

      <g className="bow-tail bow-tail-left">
        <path d="M113 87L81 172L95 163L103 179L127 92Z" fill="url(#bow-tail)" stroke="#83acd9" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M114 95L92 156" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>
      <g className="bow-tail bow-tail-right">
        <path d="M126 87L163 176L149 170L146 187L114 93Z" fill="url(#bow-tail)" stroke="#83acd9" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M127 97L151 160" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>

      <g className="bow-loop bow-loop-left">{loop}</g>
      <g className="bow-loop bow-loop-right">
        <g transform="matrix(-1 0 0 1 240 0)">{loop}</g>
      </g>

      <g className="bow-knot">
        <rect x="108" y="66" width="24" height="29" rx="8" fill="url(#bow-satin)" stroke="#83acd9" strokeWidth="1.5" />
        <path d="M113 73Q120 69 127 73" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </g>

      <g className="bow-sparkles" fill="#fff">
        <path d={sparkle(70, 48, 9)} />
        <path d={sparkle(176, 56, 11)} />
        <path d={sparkle(120, 30, 7)} />
        <path d={sparkle(84, 118, 6)} />
        <path d={sparkle(160, 120, 8)} />
      </g>
    </svg>
  );
}
