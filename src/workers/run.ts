import { walk } from "../backtesting";
import { logistic } from "../models/machine-learning";
self.onmessage = ({ data: { x, y, o } }) => {
  try {
    const result = walk(x, y, o, (n) => postMessage({ n }));
    postMessage({
      result: {
        ...result,
        weights: logistic(x.slice(-o.window), o.lag).weights,
      },
    });
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
