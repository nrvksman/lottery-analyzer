import { useState } from "react";
import { entry, todayTH } from "../services/entry";
import { validate, type Draw } from "../services/data";
export default function Entry({
  country,
  all,
  busy,
  commit,
}: {
  country: string;
  all: Draw[];
  busy: boolean;
  commit: (rows: Draw[]) => Promise<void>;
}) {
  const [code, change] = useState(country),
    [preview, show] = useState<Draw[]>([]),
    [error, warn] = useState("");
  const last = all
    .slice()
    .reverse()
    .find(
      (r) =>
        r.country === code &&
        r.prize === (code === "TH" ? "รางวัลที่ 1" : "ลาว 6 หลัก"),
    );
  function digits(id: string, label: string, n: number, required = true) {
    return (
      <label key={id}>
        {label}
        <input
          key={code + id}
          name={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          pattern={"[0-9]{" + n + "}"}
          required={required}
          placeholder={n + " หลัก"}
        />
      </label>
    );
  }
  return (
    <section>
      <h2>เพิ่มผลทีละงวด</h2>
      <form
        onChange={() => {
          show([]);
          warn("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const field = (s: string) => String(form.get(s) ?? "");
          try {
            const a = entry(
              code,
              field("date"),
              field("source"),
              field("number"),
              field("bottom"),
              [0, 1, 2, 3].map((i) => field("extra" + i)),
            );
            if (validate([...all, ...a]).duplicates === a.length)
              throw Error("มีผลนี้ในคลังแล้ว");
            show(a);
          } catch (err) {
            warn(String(err));
          }
        }}
      >
        <fieldset
          disabled={busy || !!preview.length}
          className="grid gap-3 grid-cols-1 sm:grid-cols-2 min-w-0"
        >
          <label>
            ประเทศ
            <select value={code} onChange={(e) => change(e.target.value)}>
              <option value="TH">ไทย</option>
              <option value="LA">ลาว</option>
            </select>
          </label>
          <label>
            วันที่งวด
            <input
              type="date"
              name="date"
              min="1997-01-01"
              max={todayTH()}
              required
            />
          </label>
          <p className="sm:col-span-2">
            งวดล่าสุดในเครื่อง {last?.date ?? "—"} • เลือกวันที่ตามประกาศ
          </p>
          {digits("number", code === "TH" ? "รางวัลที่ 1" : "ผลลาว 6 หลัก", 6)}
          {code === "TH" && (
            <>
              {digits("bottom", "เลขท้าย 2 ตัว (ล่าง)", 2)}
              <details className="sm:col-span-2">
                <summary>เพิ่มรางวัลเลขหน้าและเลขท้าย 3 ตัว (ถ้ามี)</summary>
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1, 2, 3].map((i) =>
                    digits(
                      "extra" + i,
                      (i < 2 ? "เลขหน้า" : "เลขท้าย") + " ช่อง " + ((i % 2) + 1),
                      3,
                      false,
                    ),
                  )}
                </div>
              </details>
            </>
          )}
          <label className="sm:col-span-2">
            ลิงก์ประกาศผล
            <input name="source" type="url" required placeholder="https://" />
          </label>
          {!preview.length && <button className="primary">ตรวจสอบผล</button>}
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {preview.length > 0 && (
        <div className="my-4">
          <h2>ยืนยันงวด {preview[0].date}</h2>
          {preview.map((r) => (
            <div key={r.prize}>
              {r.prize}　<b>{r.number}</b>
            </div>
          ))}
          {code === "TH" && (
            <div>
              3 ตัวบน <b>{preview[0].number.slice(-3)}</b> • 2 ตัวบน{" "}
              <b>{preview[0].number.slice(-2)}</b> • 2 ตัวล่าง{" "}
              <b>{preview[1].number}</b>
            </div>
          )}
          <div className="row my-3">
            <button
              className="primary"
              disabled={busy}
              onClick={() => commit(preview).catch((e) => warn(String(e)))}
            >
              ยืนยันบันทึก
            </button>
            <button disabled={busy} onClick={() => show([])}>
              แก้ไข
            </button>
          </div>
        </div>
      )}
      <p className="mt-3">
        ตรวจเลขกับประกาศจริงก่อนยืนยัน ระบบตรวจเฉพาะรูปแบบและรายการซ้ำ
        บันทึกในเบราว์เซอร์นี้เท่านั้น
      </p>
    </section>
  );
}
