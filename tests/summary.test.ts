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
