import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
test("Thai entry", () =>
  expect(readFileSync("index.html", "utf8")).toContain('lang="th"'));
import { parse, validate } from "../src/services/data";
test("reject incomplete rows", () => expect(() => validate([{}])).toThrow());
test("preserve strings", () =>
  expect(parse("number,idx\n007,1", true)[0]).toMatchObject({ number: "007" }));
import { digits, sum } from "../src/models/frequency";
import { tests } from "../src/statistics";
import { simulate } from "../src/models/monte-carlo";
import { markov } from "../src/models/markov";
test("entropy", () => expect(tests(digits).H).toBeCloseTo(Math.log2(10)));
test("normalized", () => expect(sum(markov(digits))).toBeCloseTo(1));
test("seed", () =>
  expect(simulate(markov(digits), 100, 8)).toEqual(
    simulate(markov(digits), 100, 8),
  ));
import { walk, defaults } from "../src/backtesting";
import { metrics } from "../src/metrics";
test("uniform tie handling", () => {
  const m = metrics([{ index: 1, actual: 9, p: digits.map(() => 0.1) }], 4);
  expect(m.topK).toBe(0.4);
  expect(m.brier).toBeCloseTo(0.9);
});
test("future isolation", () => {
  const x = Array(6).fill(digits).flat();
  const a = walk(x, x, defaults);
  x[48] = 0;
  const b = walk(x, x, defaults);
  expect(a.validation).toEqual(b.validation);
  for (const k in a.test) expect(a.test[k][0].p).toEqual(b.test[k][0].p);
});
import { logistic } from "../src/models/machine-learning";
test("softmax", () => expect(sum(logistic(digits, 1).p)).toBeCloseTo(1));
test("validation only", () => {
  const x = Array(6).fill(digits).flat();
  const a = walk(x, x, defaults);
  x.fill(1, 48);
  expect(a.ensemble).toEqual(walk(x, x, defaults).ensemble);
  expect(sum(a.next.Ensemble)).toBeCloseTo(1);
});
import { models } from "../src/settings";
test("all model outputs form distributions", () => {
  const x = Array(6).fill(digits).flat(),
    a = walk(x, x, defaults);
  expect(Object.keys(a.test).sort()).toEqual([...models].sort());
  for (const k of models)
    for (const r of a.test[k]) {
      expect(r.p.every((v) => v >= 0)).toBe(true);
      expect(sum(r.p)).toBeCloseTo(1);
    }
});
test("reject invalid calendar dates and numeric conversions", () => {
  const base = {
    country: "TH",
    date: "1999-02-29",
    prize: "test",
    source: "https://example.org",
  };
  expect(() => validate([{ ...base, number: "001" }])).toThrow();
  expect(() =>
    validate([{ ...base, date: "1999-02-28", number: 1 }]),
  ).toThrow();
});
