import { sampleCorrelation } from "simple-statistics";
export function corr(x: number[], y = x, k = 0) {
  if (x.length - k < 2) return null;
  const r = sampleCorrelation(x.slice(k), y.slice(0, y.length - k));
  return Number.isFinite(r) ? r : null;
}
