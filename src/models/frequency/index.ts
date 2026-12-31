export const digits = Array.from({ length: 10 }, (_, i) => i);
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export function norm(a: number[]) {
  const s = sum(a);
  return a.map((v) => (s ? v / s : 0.1));
}
export function counts(x: number[], alpha = 0, w = (i: number) => 1) {
  const c = digits.map(() => alpha);
  x.forEach((d, i) => (c[d] += w(i)));
  return c;
}
