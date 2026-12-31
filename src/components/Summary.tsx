import { CircleHelp, Target } from "lucide-react";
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
  const [help, toggle] = useState(false);
  const dates = new Set(cards.map((c) => c.date));
  if (!cards.some((c) => c.date)) return null;
  return (
    <section className="picks">
      <div className="summary-head">
        <h2>ประมาณการงวดถัดไป</h2>
        <button
          aria-label="วิธีอ่านเลข"
          aria-expanded={help}
          onClick={() => toggle(!help)}
        >
          <CircleHelp size={19} />
        </button>
      </div>
      <p>
        {dates.size === 1 ? "หลังงวด " + cards[0].date : "ตามงวดล่าสุดแต่ละชุด"} ·
        Bayes
      </p>
      {help && (
        <p>
          {country === "LA"
            ? "นับจากซ้าย เลขบนใช้หลัก 4–6 หรือ 5–6 เลขล่างใช้หลัก 3–4"
            : "เลขบนมาจากท้ายรางวัลที่ 1 เลขล่างเป็นรางวัลแยก"}{" "}
          • รูปเป้าแสดงจำนวนครั้งที่ตรงทั้งชุดจากการทดสอบ 20% ท้าย
        </p>
      )}
      <div className="grid grid-cols-3 gap-2 my-3">
        {cards.map(({ label, f, date }, i) => (
          <button
            key={label}
            className={"pick pick" + i}
            onClick={() => select(label)}
          >
            <span className="text-sm">{label.replace("ลาว ", "")}</span>
            <svg viewBox="0 0 70 8" width="68" height="9" aria-hidden="true">
              {Array.from(
                { length: i === 2 && country === "TH" ? 2 : 6 },
                (_, j) => (
                  <rect
                    key={j}
                    x={i === 2 && country === "TH" ? 24 + j * 12 : j * 12}
                    y="1"
                    rx="2"
                    width="10"
                    height="5"
                    fill="currentColor"
                    opacity={
                      (
                        i === 2
                          ? country === "TH" || j === 2 || j === 3
                          : j >= 3 + i
                      )
                        ? 1
                        : 0.18
                    }
                  />
                ),
              )}
            </svg>
            <strong>{f?.number ?? "—"}</strong>
            <small>
              <Target size={13} />
              {f ? f.exact + " / " + f.tested : "< 50 งวด"}
            </small>
            {dates.size > 1 && <small>{date}</small>}
          </button>
        ))}
      </div>
      <small>ยังไม่ยืนยันว่าแม่นกว่าสุ่ม</small>
      {history.length > 0 && (
        <details onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary>เทียบผลจริง ({history.length} งวด)</summary>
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
