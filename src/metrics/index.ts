import { digits, sum } from "../models/frequency";
export type Step = { index: number; actual: number; p: number[] };
export function score({ p, actual: y }: Step, k: number) {
  const top = (j: number) =>
    Math.min(
      1,
      Math.max(0, j - p.filter((v) => v > p[y]).length) /
        p.filter((v) => v === p[y]).length,
    );
  return {
    one: top(1),
    three: top(3),
    five: top(5),
    k: top(k),
    loss: -Math.log(Math.max(1e-15, p[y])),
    brier: sum(p.map((v, i) => (v - +(i === y)) ** 2)),
    confidence: Math.max(...p),
  };
}
export function metrics(rows: Step[], k: number) {
  const a = rows.map((r) => score(r, k)),
    n = a.length;
  const avg = (key: keyof (typeof a)[number]) => sum(a.map((r) => r[key])) / n;
  const ECE =
    sum(
      digits.map((i) =>
        Math.abs(
          sum(
            a
              .filter((r) => Math.min(9, Math.floor(10 * r.confidence)) === i)
              .map((r) => r.confidence - r.one),
          ),
        ),
      ),
    ) / n;
  const one = avg("one"),
    h = Math.sqrt(Math.log(40) / (2 * n));
  return {
    one,
    three: avg("three"),
    five: avg("five"),
    topK: avg("k"),
    loss: avg("loss"),
    brier: avg("brier"),
    ECE,
    gain: one - 0.1,
    ci: [Math.max(0, one - h), Math.min(1, one + h)],
  };
}
