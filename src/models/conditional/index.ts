import { digits, counts } from "../frequency";
import { posterior } from "../bayesian";
export const conditional = (x: number[], y: number[], v: number) =>
  posterior(x.filter((_, i) => y[i] === v));
export const joint = (x: number[], y: number[]) =>
  digits.map((v) =>
    counts(x.filter((_, i) => y[i] === v)).map((c) => c / x.length),
  );
