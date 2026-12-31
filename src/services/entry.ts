import { validate, type Draw } from "./data";
import { laoLabels, laoPart } from "./summary";
export const todayTH = () =>
  new Date(Date.now() + 25200000).toISOString().slice(0, 10);
export function entry(
  country: string,
  date: string,
  source: string,
  number: string,
  bottom: string,
  extras: string[],
) {
  if (!/^\d{6}$/.test(number)) throw Error("กรอกเลข 6 หลักให้ครบ");
  const rows: Draw[] = [];
  function add(prize: string, value: string) {
    rows.push({ country, date, source: source.trim(), prize, number: value });
  }
  if (country === "LA") {
    add("ลาว 6 หลัก", number);
    laoLabels.forEach((label, i) => add(label, laoPart(number, i)));
  } else {
    if (!/^\d{2}$/.test(bottom)) throw Error("กรอกเลขท้าย 2 ตัวให้ครบ");
    add("รางวัลที่ 1", number);
    add("เลขท้าย 2 ตัว", bottom);
    extras.forEach((v, i) => {
      if (!v) return;
      if (!/^\d{3}$/.test(v)) throw Error("เลขหน้าและท้าย 3 ตัวต้องครบ 3 หลัก");
      add((i < 2 ? "เลขหน้า" : "เลขท้าย") + " 3 ตัว ช่อง " + (1 + (i % 2)), v);
    });
  }
  return validate(rows).data;
}
