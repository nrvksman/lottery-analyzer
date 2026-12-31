import { expect, test } from "vitest";
import { nextDraw } from "../src/models/bayesian/next";
test("skip short histories", () => expect(nextDraw([])).toBeNull());
test("posterior, leading zero and deterministic ties", () => {
  const f = nextDraw(Array(25).fill(["01", "07"]).flat())!;
  expect(f.number).toBe("01");
  expect(f.positions[1].ties).toEqual([1, 7]);
  expect(f.positions[0].p).toBeCloseTo(51 / 60);
  expect(f.exact).toBe(5);
});
test("score before updating", () => {
  const f = nextDraw([
    ...Array(20).fill(["0", "1"]).flat(),
    ...Array(10).fill("1"),
  ])!;
  expect(f.exact).toBe(9);
  expect(f.accuracy).toBe(0.9);
});
