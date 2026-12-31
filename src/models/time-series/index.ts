import { digits, norm } from "../frequency";
import { linearRegression } from "simple-statistics";
import { posterior } from "../bayesian";
export function series(x: number[], period: number) {
  const regress = (lag: boolean) =>
    norm(
      digits.map((d) => {
        const y = x.map((v) => +(v === d)),
          { m, b } = linearRegression(
            y.slice(1).map((v, i) => [lag ? y[i] : i, v]),
          );
        return Number.isFinite(m)
          ? Math.max(0.001, b + m * (lag ? y.at(-1)! : y.length - 1))
          : 0.001;
      }),
    );
  return {
    Trend: regress(false),
    AR1: regress(true),
    Season: posterior(x.filter((_, i) => (x.length - i) % period === 0)),
  };
}
