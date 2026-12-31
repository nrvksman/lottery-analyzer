import { counts, norm } from "../frequency";
export const moving = (x: number[], w: number) => {
  const a = x.slice(-w);
  return {
    SMA: norm(counts(a)),
    WMA: norm(counts(a, 0, (i) => i + 1)),
    EMA: norm(counts(x, 0, (i) => (1 - 2 / (w + 1)) ** (x.length - i - 1))),
  };
};
