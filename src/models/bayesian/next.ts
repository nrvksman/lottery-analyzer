// Dirichlet(1,...,1) posterior predictive, independently per position.
export function nextDraw(
  values: string[],
  before?: (index: number, pick: string) => void,
) {
  if (values.length < 50) return null;
  const counts = Array.from(values[0], () => Array<number>(10).fill(1));
  const tested = Math.ceil(values.length / 5);
  let hits = 0,
    exact = 0;
  function pick() {
    return counts.map((c) => c.indexOf(Math.max(...c))).join("");
  }
  values.forEach((number, i) => {
    if (i >= 50) before?.(i, pick());
    if (i >= values.length - tested) {
      const predicted = pick();
      exact += Number(predicted === number);
      for (let j = 0; j < number.length; j++)
        hits += Number(predicted[j] === number[j]);
    }
    for (let j = 0; j < number.length; j++) counts[j][Number(number[j])]++;
  });
  return {
    number: pick(),
    tested,
    exact,
    accuracy: hits / (tested * counts.length),
    positions: counts.map((c) => ({
      p: Math.max(...c) / (values.length + 10),
      ties: c.flatMap((v, i) => (v === Math.max(...c) ? [i] : [])),
    })),
  };
}
