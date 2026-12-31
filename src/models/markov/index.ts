import { posterior } from "../bayesian";
export const markov = (x: number[], k = 1) =>
  posterior(
    x.filter(
      (_, i) => i >= k && x.slice(i - k, i).join("") === x.slice(-k).join(""),
    ),
  );
