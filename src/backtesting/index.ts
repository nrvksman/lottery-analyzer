import { fit, mix } from "../models/ensemble";
import { logistic } from "../models/machine-learning";
import { digits, counts, norm } from "../models/frequency";
import { markov } from "../models/markov";
import { posterior } from "../models/bayesian";
import { conditional } from "../models/conditional";
import { moving } from "../models/moving-average";
import { series } from "../models/time-series";
import { rng } from "../models/monte-carlo";
import { metrics, type Step } from "../metrics";
import { tests } from "../statistics";
import { defaults } from "../settings";
export { defaults };
export type Options = typeof defaults;
export type Forecast = Record<string, number[]>;
export function predict(
  x: number[],
  y: number[],
  o: Options,
  i: number,
): Forecast {
  const r = rng(o.seed);
  for (let j = 0; j < i; j++) r();
  return {
    Logistic: logistic(x, o.lag).p,
    Uniform: digits.map(() => 0.1),
    Historical: norm(counts(x)),
    Seeded: norm(digits.map(() => r())),
    Bayes: posterior(x, o.alpha),
    Conditional: conditional(x.slice(1), y.slice(0, -1), y.at(-1)!),
    Markov1: markov(x),
    Markov2: markov(x, 2),
    ...moving(x, o.rolling),
    ...series(x, o.period),
  };
}
export type Log = Record<string, Step[]>;
export function walk(
  x: number[],
  y: number[],
  o: Options,
  progress = (n: number) => {},
) {
  if (x.length < 50 || x.length !== y.length) throw Error("ต้องมีอย่างน้อย 50 งวด");
  const end = x.length,
    start = end - Math.ceil((end * o.test) / 100),
    train = start - Math.ceil(end * 0.2);
  const diagnostics = tests(x.slice(0, train));
  const validation: Log = {},
    test: Log = {};
  let ensemble: ReturnType<typeof fit> | undefined;
  let next: Forecast = {};
  for (let i = train; i <= end; i++) {
    const l = o.window ? Math.max(0, i - o.window) : 0;
    const f = predict(x.slice(l, i), y.slice(l, i), o, i);
    if (i === start) ensemble = fit(validation);
    if (ensemble) f.Ensemble = mix(f, ensemble.weights, ensemble.temp);
    if (i === end) next = f;
    else {
      const log = i < start ? validation : test;
      for (const [name, p] of Object.entries(f))
        (log[name] ??= []).push({ index: i, p, actual: x[i] });
    }
    if (i % 10 === 0) progress(Math.round((100 * (i - train)) / (end - train)));
  }
  const ranking = Object.entries(test)
    .map(([name, a]) => ({ name, ...metrics(a, o.k) }))
    .sort((a, b) => a.loss - b.loss);
  return {
    ensemble,
    train,
    start,
    diagnostics,
    validation,
    test,
    next,
    ranking,
  };
}
