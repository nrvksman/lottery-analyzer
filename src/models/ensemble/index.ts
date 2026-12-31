import type { Log, Forecast } from "../../backtesting";
import { digits, norm, sum } from "../frequency";
import { metrics } from "../../metrics";
export function mix(f: Forecast, w: ForecastWeights, t: number) {
  return norm(
    digits.map(
      (d) => sum(Object.keys(w).map((k) => w[k] * f[k][d])) ** (1 / t),
    ),
  );
}
type ForecastWeights = Record<string, number>;
export function fit(v: Log) {
  const best = Object.keys(v)
    .filter((k) => k !== "Seeded")
    .map((k) => ({ k, l: metrics(v[k], 1).loss }))
    .sort((a, b) => a.l - b.l)
    .slice(0, 5);
  const weights = Object.fromEntries(
    best.map(({ k }, i) => [k, norm(best.map((a) => Math.exp(-5 * a.l)))[i]]),
  );
  const loss = (t: number) =>
    metrics(
      v.Uniform.map((r, i) => ({
        ...r,
        p: mix(
          Object.fromEntries(best.map(({ k }) => [k, v[k][i].p])),
          weights,
          t,
        ),
      })),
      1,
    ).loss;
  return { weights, temp: [1, 1.5, 2, 4].sort((a, b) => loss(a) - loss(b))[0] };
}
