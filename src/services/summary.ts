import type { Draw } from "./data";
import { nextDraw } from "../models/bayesian/next";
export const thaiLabels = ["3 ตัวบน", "2 ตัวบน", "2 ตัวล่าง"];
export const laoLabels = ["ลาว 3 ตัวบน", "ลาว 2 ตัวบน", "ลาว 2 ตัวล่าง"];
export function seriesFor(all: Draw[], country: string, prize: string) {
  const idx = country === "TH" ? thaiLabels.indexOf(prize) : -1;
  const source = idx < 0 ? prize : idx === 2 ? "เลขท้าย 2 ตัว" : "รางวัลที่ 1";
  const rows = all.filter((r) => r.country === country && r.prize === source);
  if (idx < 0) return rows;
  return rows
    .filter((r) => r.number.length === (idx === 2 ? 2 : 6))
    .map((r) => ({ ...r, prize, number: r.number.slice(idx === 0 ? -3 : -2) }));
}
export function summarize(
  all: Draw[],
  country: string,
  from: string,
  to: string,
) {
  const labels = country === "TH" ? thaiLabels : laoLabels;
  const history = new Map<string, { estimate: string; actual: string }[]>();
  const cards = labels.map((label, j) => {
    const rows = seriesFor(all, country, label).filter(
      (r) => r.date.slice(0, 4) >= from && r.date.slice(0, 4) <= to,
    );
    const f = nextDraw(
      rows.map((r) => r.number),
      (i, estimate) => {
        const { date, number } = rows[i];
        const cells = history.get(date) ?? [];
        cells[j] = { estimate, actual: number };
        history.set(date, cells);
      },
    );
    return { label, f, date: rows.at(-1)?.date };
  });
  return {
    cards,
    history: [...history.entries()].sort(([a], [b]) => b.localeCompare(a)),
  };
}
