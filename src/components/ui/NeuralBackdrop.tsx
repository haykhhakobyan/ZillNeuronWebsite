/**
 * Optional, restrained decoration: a sparse field of nodes and thin links.
 * Static (no animation), decorative only (aria-hidden), low contrast.
 * It is deliberately an irregular scatter — NOT a symbol, and never a
 * substitute for the approved Neural Z/N logo.
 */
const nodes: [number, number][] = [
  [40, 60],
  [150, 30],
  [260, 95],
  [390, 50],
  [470, 150],
  [330, 190],
  [200, 170],
  [90, 210],
  [60, 330],
  [190, 290],
  [310, 320],
  [430, 270],
  [540, 330],
  [560, 90],
  [600, 220],
  [470, 400],
  [250, 410],
  [120, 430],
];

const links: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 13],
  [2, 6],
  [6, 5],
  [5, 4],
  [4, 13],
  [4, 14],
  [6, 7],
  [7, 0],
  [7, 8],
  [8, 9],
  [9, 6],
  [9, 10],
  [10, 5],
  [10, 11],
  [11, 4],
  [11, 12],
  [12, 14],
  [11, 15],
  [10, 16],
  [16, 17],
  [17, 8],
  [15, 12],
];

export function NeuralBackdrop({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 640 460"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <g stroke="var(--zn-color-accent)" strokeWidth="1" strokeOpacity="0.22">
        {links.map(([a, b]) => {
          const from = nodes[a]!;
          const to = nodes[b]!;
          return <line key={`${a}-${b}`} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />;
        })}
      </g>
      <g fill="var(--zn-color-accent)">
        {nodes.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 4 : 2.5} fillOpacity={i % 4 === 0 ? 0.55 : 0.35} />
        ))}
      </g>
    </svg>
  );
}
