// O caranguejo em facetas de app/icon.svg, na cor do texto em volta.
const FACETAS: [string, number][] = [
  ["M4,9 11,20 4,27Z", 0.82],
  ["M60,9 53,20 60,27Z", 0.58],
  ["M11,20 19,8 20,24 11,32 4,27Z", 1],
  ["M53,20 45,8 44,24 53,32 60,27Z", 0.82],
  ["M11,32 20,24 23,35Z", 0.58],
  ["M53,32 44,24 41,35Z", 0.58],
  ["M32,28 32,52 23,52 13,37Z", 0.82],
  ["M32,28 32,52 41,52 51,37Z", 0.58],
  ["M11,41 2,45 14,46Z", 0.58],
  ["M53,41 62,45 50,46Z", 0.58],
  ["M16,48 9,57 22,53Z", 0.58],
  ["M48,48 55,57 42,53Z", 0.58],
];

export function Marca({ className }: { className?: string }) {
  return <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden className={className}>{FACETAS.map(([d, tom]) => <path key={d} d={d} opacity={tom} />)}</svg>;
}
