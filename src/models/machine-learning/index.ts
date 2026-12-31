import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";
import { digits, norm } from "../frequency";
// One-hot lag feature: separate multinomial logits per previous digit.
// Grouping identical feature rows gives exact batch gradients.
export function logistic(x: number[], lag: number) {
  const table = digits.map(() => digits.map(() => 0));
  for (let i = lag; i < x.length; i++) table[x[i - lag]][x[i]]++;
  const weights = table.map((row) => {
    const n = row.reduce((a, b) => a + b, 0);
    let w = digits.map(() => 0);
    for (let epoch = 0; epoch < 16; epoch++) {
      const p = norm(w.map(Math.exp));
      w = w.map((v, d) => v + (row[d] - n * p[d] - 0.5 * v) / (n + 1));
    }
    return w;
  });
  const p = tf.tidy(() =>
    Array.from(tf.softmax(tf.tensor1d(weights[x.at(-lag)!])).dataSync()),
  );
  return { p: norm(p), weights };
}
