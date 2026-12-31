import { digits, norm } from "../frequency";
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function simulate(p: number[], n: number, seed: number) {
  const r = rng(seed),
    a = digits.map(() => 0);
  for (let i = 0; i < n; i++) {
    let u = r(),
      j = 0;
    while (j < 9 && (u -= p[j]) > 0) j++;
    a[j]++;
  }
  return norm(a);
}
export function interval(p: number, n: number) {
  const z = 1.96,
    d = 1 + (z * z) / n,
    m = (p + (z * z) / (2 * n)) / d,
    h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, m - h), Math.min(1, m + h)];
}
