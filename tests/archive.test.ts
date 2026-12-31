import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { validate, type Draw } from "../src/services/data";
const load = (name: string): Draw[] =>
  JSON.parse(readFileSync("public/data/" + name + ".json", "utf8"));
const th = load("thailand"),
  la = load("laos");
test("archive matches app inputs without duplicates", () => {
  const { data, duplicates } = validate([...th, ...la]);
  expect(duplicates).toBe(0);
  expect(data).toEqual(load("lottery_thailand_laos_1997_2026"));
});
test("Thai 30 year coverage and prize lengths", () => {
  expect(new Set(th.map((r) => r.date.slice(0, 4))).size).toBe(30);
  expect(th.filter((r) => r.prize === "รางวัลที่ 1")).toHaveLength(716);
  for (const r of th)
    expect(r.number.length).toBe(
      r.prize === "รางวัลที่ 1" ? 6 : r.prize.includes("2 ตัว") ? 2 : 3,
    );
});
test("Laos suffix consistency and actual availability", () => {
  const series = (prize: string) =>
    new Map(la.filter((r) => r.prize === prize).map((r) => [r.date, r.number]));
  const six = series("ลาว 6 หลัก"),
    three = series("ลาว 3 ตัวบน"),
    two = series("ลาว 2 ตัวบน"),
    bottom = series("ลาว 2 ตัวล่าง");
  expect(six.size).toBe(941);
  expect(three.size).toBe(1046);
  for (const [date, value] of six) {
    expect(value.slice(-3)).toBe(three.get(date));
    expect(value.slice(2, 4)).toBe(bottom.get(date));
  }
  for (const [date, value] of three)
    expect(value.slice(-2)).toBe(two.get(date));
});
