import { useMemo, useState } from "react";
import { summarize } from "../services/summary";
import type { Draw } from "../services/data";
export default function Summary({
  all,
  country,
  from,
  to,
  select,
}: {
  all: Draw[];
  country: string;
  from: string;
  to: string;
  select: (s: string) => void;
}) {
  const { cards, history } = useMemo(
    () => summarize(all, country, from, to),
    [all, country, from, to],
  );
  const [open, setOpen] = useState(false);
  const dates = new Set(cards.map((c) => c.date));
  if (!cards.some((c) => c.date)) return null;
  return (
    <section>
      <h2>สรุปเลขบน–ล่าง • {country === "TH" ? "ไทย" : "ลาว"}</h2>
      <p>
        ประมาณการงวดถัดไป
        {dates.size === 1
          ? " หลัง " + cards[0].date
          : " ตามข้อมูลล่าสุดของแต่ละประเภท"}{" "}
        • Bayes
      </p>
      {country === "LA" && (
        <p>
          3 ตัวบนใช้หลัก 4–6 • 2 ตัวบนใช้หลัก 5–6 • 2 ตัวล่างใช้หลัก 3–4 นับจากซ้ายของเลขลาว
          6 หลัก
        </p>
      )}
      <div className="grid grid-cols-3 gap-2 my-3">
        {cards.map(({ label, f, date }) => (
          <button
            key={label}
            className="flex-col gap-1 bg-teal-500/10 px-1 py-3"
            onClick={() => select(label)}
          >
            <span className="text-sm">{label.replace("ลาว ", "")}</span>
            <strong className="text-3xl tracking-wider">
              {f?.number ?? "—"}
            </strong>
            <small>{f ? f.exact + " / " + f.tested : "ไม่ถึง 50 งวด"}</small>
            {dates.size > 1 && <small>{date}</small>}
          </button>
        ))}
      </div>
      <p>ตัวเลขใต้แต่ละชุดคือจำนวนครั้งที่ตรงทั้งชุด / งวดทดสอบ 20% ท้าย แตะเลขเพื่อดูรายหลัก</p>
      {country === "TH" && (
        <p>บนใช้ท้ายรางวัลที่ 1 ส่วนล่างใช้รางวัลเลขท้าย 2 ตัว เลขบนทั้งสองชุดจึงสัมพันธ์กัน</p>
      )}
      <p>ยังไม่มีหลักฐานว่าเลขเหล่านี้มีโอกาสออกมากกว่าการสุ่ม</p>
      {history.length > 0 && (
        <details onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary>
            เทียบเลขประมาณการกับผลจริงรายงวด ({history.length} งวด)
          </summary>
          {open && (
            <>
              <p>
                แต่ละช่องแสดงค่าประมาณ → ผลจริง โดยคำนวณใหม่จากอย่างน้อย 50 งวดก่อนหน้า
              </p>
              <div className="overflow-auto max-h-80">
                <table>
                  <thead>
                    <tr>
                      <th>งวด</th>
                      {cards.map((c) => (
                        <th key={c.label}>{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(([date, cells]) => (
                      <tr key={date}>
                        <td>{date}</td>
                        {cards.map(({ label }, i) => {
                          const v = cells[i];
                          return (
                            <td key={label}>
                              {v ? (
                                <>
                                  {v.estimate} → <b>{v.actual}</b>
                                  {v.estimate === v.actual ? " ✓" : ""}
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </details>
      )}
    </section>
  );
}
