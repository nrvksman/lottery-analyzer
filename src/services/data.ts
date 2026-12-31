import Papa from "papaparse";
export type Draw = {
  country: string;
  date: string;
  prize: string;
  number: string;
  source: string;
};
export function parse(text: string, csv = false) {
  if (!csv) {
    const a = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (!Array.isArray(a)) throw Error("ต้องเป็น JSON array");
    return a;
  }
  const r = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    delimiter: ",",
  });
  if (r.errors.length) throw Error(r.errors[0].message);
  return r.data;
}
export function validate(rows: unknown[]) {
  const seen = new Map<string, Draw>(),
    widths = new Map<string, number>();
  let duplicates = 0;
  rows.forEach((row, i) => {
    const { country, date, prize, number, source } = (row || {}) as Draw;
    const key = country + "|" + prize,
      id = key + "|" + date;
    if (
      ![country, date, prize, number, source].every(
        (s) => typeof s === "string" && s.trim() === s && s,
      ) ||
      !["TH", "LA"].includes(country) ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      date < "1997-01-01" ||
      date > new Date(Date.now() + 25200000).toISOString().slice(0, 10) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      !/^\d{1,12}$/.test(number) ||
      !/^https?:\/\//.test(source) ||
      !URL.canParse(source) ||
      /^[=+@-]/.test(prize) ||
      (widths.has(key) && widths.get(key) !== number.length)
    )
      throw Error(
        "ตรวจข้อมูลรายการ " +
          (i + 1) +
          " วันที่ ประเทศ รางวัล จำนวนหลัก หรือ URL ไม่ถูกต้อง",
      );
    widths.set(key, number.length);
    if (seen.has(id)) {
      if (seen.get(id)!.number !== number) throw Error("ผลขัดแย้ง " + id);
      duplicates++;
      return;
    }
    seen.set(id, { country, date, prize, number, source });
  });
  return {
    data: [...seen.values()].sort((a, b) => a.date.localeCompare(b.date)),
    duplicates,
  };
}
export function download(rows: unknown, csv = false) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([
      csv
        ? "\uFEFF" + Papa.unparse(rows as Draw[], { escapeFormulae: true })
        : JSON.stringify(rows, null, 2),
    ]),
  );
  a.download = "lottery." + (csv ? "csv" : "json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
