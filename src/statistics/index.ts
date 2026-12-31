import j from "jstat";
import { counts, sum, digits, norm } from "../models/frequency";
import { mean } from "mathjs";
export function tests(x: number[]) {
  const n = x.length,
    c = counts(x),
    p = norm(c),
    a = sum(c.slice(0, 5)),
    b = n - a;
  const H = -sum(p.map((t) => (t ? t * Math.log2(t) : 0)));
  const y = x.map((t) => t - meanValue()),
    v = sum(y.map((t) => t * t));
  function meanValue() {
    return sum(c.map((t, i) => t * i)) / n;
  }
  const r = (k: number) => sum(y.slice(k).map((t, i) => t * y[i])) / v;
  const chi = (t: number, k: number) => 1 - j.chisquare.cdf(t, k);
  const z = (t: number) => 2 * j.normal.cdf(-Math.abs(t), 0, 1);
  const runs = 1 + x.slice(1).filter((t, i) => t < 5 !== x[i] < 5).length;
  const u = (2 * a * b) / n,
    R = (runs - 1 - u) / Math.sqrt((u * (u - 1)) / (n - 1));
  const C = sum(c.map((t) => (t - n / 10) ** 2 / (n / 10))),
    A = r(1) * Math.sqrt(n);
  const Q = n * (n + 2) * sum([1, 2, 3, 4, 5].map((k) => r(k) ** 2 / (n - k)));
  // Disjoint pairs for independence
  const pairs = digits.map(() => digits.map(() => 0));
  for (let i = 1; i < n; i += 2) pairs[x[i - 1]][x[i]]++;
  const e = pairs.map((row) =>
    digits.map(
      (d) => (sum(row) * sum(pairs.map((t) => t[d]))) / Math.floor(n / 2),
    ),
  );
  const S = sum(
    pairs.flatMap((row, i) => row.map((t, k) => (t - e[i][k]) ** 2 / e[i][k])),
  );
  const rows: [string, number, number, boolean][] = [
    ["Chi-square", C, chi(C, 9), n >= 50],
    ["Runs Z", R, z(R), Math.min(a, b) >= 10],
    ["ACF Z", A, z(A), n >= 30],
    ["Ljung–Box", Q, chi(Q, 5), n >= 50],
    ["Serial", S, chi(S, 81), e.flat().every((t) => t >= 5)],
  ];
  return {
    H,
    average: mean(x),
    rows: rows.map(([name, t, p, ok]) => ({
      name,
      t,
      p,
      adj: ok && Number.isFinite(p) ? Math.min(1, p * 5) : null,
    })),
  };
}
