import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { summarize, seriesFor } from "../src/services/summary";
import type { Draw } from "../src/services/data";
const all: Draw[] = JSON.parse(
  readFileSync("public/data/thailand.json", "utf8"),
);
test("Thai suffixes preserve zero and leave archive intact", () => {
  const first = all.filter((r) => r.prize === "รางวัลที่ 1");
  expect(seriesFor(all, "TH", "3 ตัวบน").map((r) => r.number)).toEqual(
    first.map((r) => r.number.slice(-3)),
  );
  expect(seriesFor(all, "TH", "2 ตัวล่าง").map((r) => r.number)).toEqual(
    all.filter((r) => r.prize === "เลขท้าย 2 ตัว").map((r) => r.number),
  );
});
test("replay uses only earlier draws", () => {
  const { cards, history } = summarize(all, "TH", "1997", "2026");
  expect(history).toHaveLength(666);
  const [date, cells] = history[0];
  const earlier = summarize(
    all.filter((r) => r.date < date),
    "TH",
    "1997",
    "2026",
  );
  expect(cells.map((c) => c.estimate)).toEqual(
    earlier.cards.map((c) => c.f?.number),
  );
  console.log(
    cards.map((c) => [c.label, c.f?.number, c.f?.exact, c.f?.tested]),
  );
});
import { nextDraw } from "../src/models/bayesian/next";
const la: Draw[] = JSON.parse(readFileSync("public/data/laos.json", "utf8"));
test("Lao dashboard, detail, and every replay align with the six-digit forecast", () => {
  const full = seriesFor(la, "LA", "ลาว 6 หลัก");
  const { cards, history } = summarize(la, "LA", "1997", "2026");
  const estimates = new Map<string, string>();
  const f = nextDraw(
    full.map((r) => r.number),
    (i, number) => estimates.set(full[i].date, number),
  )!;
  const parts = (v: string) => [v.slice(-3), v.slice(-2), v.slice(2, 4)];
  expect(cards.map((c) => c.f?.number)).toEqual(parts(f.number));
  expect(history.length).toBe(full.length - 50);
  for (const [date, cells] of history)
    expect(cells.map((c) => c.estimate)).toEqual(parts(estimates.get(date)!));
  for (const card of cards) {
    const series = seriesFor(la, "LA", card.label);
    expect(series.map((r) => r.date)).toEqual(full.map((r) => r.date));
    expect(card.f?.tested).toBe(f.tested);
    expect(nextDraw(series.map((r) => r.number))).toEqual(card.f);
  }
  console.log(
    f.number,
    cards.map((c) => [c.f?.number, c.f?.tested, c.f?.exact]),
  );
});
test("no extrapolation of partial Lao results", () => {
  expect(summarize(la, "LA", "2020", "2020").history).toEqual([]);
  expect(
    summarize(la, "LA", "2020", "2020").cards.every((c) => c.f === null),
  ).toBe(true);
});
