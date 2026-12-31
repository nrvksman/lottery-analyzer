import { test, expect } from "vitest";
import { entry } from "../src/services/entry";
import { validate, type Draw } from "../src/services/data";
import { readFileSync } from "node:fs";
for (const country of ["TH", "LA"])
  test("re-enter archived draw " + country, () => {
    const a: Draw[] = JSON.parse(
      readFileSync(
        "public/data/" + (country === "TH" ? "thailand" : "laos") + ".json",
        "utf8",
      ),
    );
    const row = a
      .filter((r) => r.number.length === 6 && r.number.startsWith("0"))
      .at(-1)!;
    const existing = a.filter((r) => r.date === row.date);
    const data = entry(
      country,
      row.date,
      row.source,
      row.number,
      existing.find((r) => r.prize === "เลขท้าย 2 ตัว")?.number ?? "",
      existing.filter((r) => r.prize.includes("ช่อง")).map((r) => r.number),
    );
    expect(data.length).toBe(existing.length);
    expect(validate([...existing, ...data]).duplicates).toBe(data.length);
    expect(() =>
      entry(country, row.date, row.source, row.number.slice(1), "", []),
    ).toThrow();
  });
