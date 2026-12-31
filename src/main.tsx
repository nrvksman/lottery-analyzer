import { Menu, X, SlidersHorizontal, Plus, Target } from "lucide-react";
import Entry from "./components/Entry";
import { todayTH } from "./services/entry";
import Summary from "./components/Summary";
import { seriesFor, thaiLabels, laoLabels } from "./services/summary";
import { nextDraw } from "./models/bayesian/next";
import { createRoot } from "react-dom/client";
import {
  useState as state,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  LayoutDashboard,
  Database,
  ChartColumn,
  Network,
  Dices,
  FlaskConical,
  History,
  Trophy,
  Layers,
  FolderOpen,
  Moon,
  Sun,
  CalendarDays,
  Hash,
  ChartSpline,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { get, set } from "idb-keyval";
import { parse, validate, download, type Draw } from "./services/data";
import { digits, norm, counts } from "./models/frequency";
import { corr } from "./models/correlation";
import { joint } from "./models/conditional";
import { tests } from "./statistics";
import type { walk } from "./backtesting";
import { models, defaults } from "./settings";
import { interval, simulate } from "./models/monte-carlo";
import { score } from "./metrics";
import Chart from "./components/Chart";
import "./style.css";
const names = [
  "ภาพรวม",
  "ข้อมูลย้อนหลัง",
  "วิเคราะห์ความถี่",
  "วิเคราะห์รูปแบบ",
  "ความน่าจะเป็น",
  "ห้องทดลองโมเดล",
  "ทดสอบย้อนหลัง",
  "เปรียบเทียบโมเดล",
  "Ensemble",
  "จัดการข้อมูล",
];
const icons = [
  LayoutDashboard,
  Database,
  ChartColumn,
  Network,
  Dices,
  FlaskConical,
  History,
  Trophy,
  Layers,
  FolderOpen,
];
const titles = ["จำนวนงวด", "ผลล่าสุด", "Shannon Entropy", "ชุดทดสอบ"];
const pct = (v: number) => (100 * v).toFixed(2) + "%";
const fix = (v: number | null) =>
  v != null && Number.isFinite(v) ? v.toFixed(4) : "—";
function table(head: ReactNode[], rows: ReactNode[][]) {
  return (
    <div className="overflow-auto max-h-96">
      <table>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, k) => (
                <td key={k}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function heat(a: number[][]) {
  return table(
    ["หลัก / ค่า", ...a[0].map((_, i) => i)],
    a.map((r, i) => [
      i,
      ...r.map((v, j) => (
        <span
          key={j}
          className="block p-2 rounded"
          style={{
            background:
              "rgba(0,174,147," + Math.min(0.7, Math.abs(v) * 2) + ")",
          }}
        >
          {fix(v)}
        </span>
      )),
    ]),
  );
}
function App() {
  const [menu, setMenu] = state(false),
    [filters, setFilters] = state(false);
  const [page, go] = state(0),
    [dark, toggle] = state(false),
    [all, save] = state<Draw[]>([]),
    [country, C] = state("TH"),
    [prize, P] = state(""),
    [from, F] = state("1997"),
    [to, T] = state(todayTH().slice(0, 4)),
    [pos, B] = state(0),
    [feature, Y] = state(0),
    [q, Q] = state(""),
    [msg, M] = state(""),
    [o, O] = state(defaults),
    [model, L] = state("Bayes"),
    [result, R] = state<ReturnType<typeof walk>>(),
    [progress, G] = state(-1),
    [busy, U] = state(true);
  const worker = useRef<Worker | null>(null);
  useEffect(() => {
    Promise.all([
      get<Draw[]>("rows"),
      ...["thailand", "laos"].map(async (f) =>
        (await fetch("./data/" + f + ".json")).json(),
      ),
    ])
      .then(([saved, th, la]) =>
        save(validate([...th, ...la, ...(saved || [])]).data),
      )
      .catch((e) => M(String(e)))
      .finally(() => U(false));
  }, []);
  async function mergeRows(a: Draw[]) {
    const { data, duplicates } = validate([...all, ...a]);
    await set("rows", data);
    save(data);
    C(a[0].country);
    P(a[0].prize);
    B(0);
    Y(0);
    F("1997");
    T(String(Math.max(2026, ...data.map((r) => +r.date.slice(0, 4)))));
    M(
      "เพิ่ม " +
        (data.length - all.length) +
        " รายการ • ข้ามรายการซ้ำ " +
        duplicates,
    );
  }
  async function upload(file: File) {
    U(true);
    try {
      const a = parse(await file.text(), /\.csv$/i.test(file.name));
      if (!a.length) throw Error("ไฟล์ว่าง");
      await mergeRows(a);
    } catch (e) {
      M(String(e));
    } finally {
      U(false);
    }
  }
  const prizes = [
      ...new Set([
        ...(country === "TH"
          ? ["รางวัลที่ 1", ...thaiLabels]
          : ["ลาว 6 หลัก", ...laoLabels]),
        ...all.filter((r) => r.country === country).map((r) => r.prize),
      ]),
    ],
    selected = prize || prizes[0];
  const rawLao = country === "LA" && page === 1;
  const series = useMemo(
    () =>
      rawLao
        ? all.filter((r) => r.country === "LA" && r.prize === selected)
        : seriesFor(all, country, selected),
    [all, country, selected, rawLao],
  );
  const rows = useMemo(
    () =>
      series.filter(
        (r) => r.date.slice(0, 4) >= from && r.date.slice(0, 4) <= to,
      ),
    [series, from, to],
  );
  const forecast = useMemo(() => nextDraw(rows.map((r) => r.number)), [rows]);
  const n = rows.length,
    last = rows.at(-1),
    cols = Array.from(
      {
        length: last?.number.length || series[0]?.number.length || 1,
      },
      (_, i) => rows.map((r) => +r.number[i]),
    ),
    x = cols[pos],
    y = cols[feature],
    c = counts(x),
    freq = norm(c);
  const stat = useMemo(
    () => (rows.length ? tests(rows.map((r) => +r.number[pos])) : null),
    [rows, pos],
  );
  useEffect(() => {
    worker.current?.terminate();
    G(-1);
    R(undefined);
  }, [rows, pos, feature, o]);
  function run() {
    const w = new Worker(new URL("./workers/run.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    G(0);
    M("");
    w.onerror = (e) => {
      M(e.message || "Worker error");
      G(-1);
      w.terminate();
    };
    w.onmessage = ({ data }) => {
      if (data.n != null) return G(data.n);
      G(-1);
      w.terminate();
      if (data.error) return M(data.error);
      R(data.result);
      set("last-run", { rows, pos, feature, o, result: data.result }).catch(
        (e) => M(String(e)),
      );
    };
    w.postMessage({ x, y, o });
  }
  const picker = (
    label: string,
    value: string,
    opts: string[],
    change: (s: string) => void,
  ) => (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {opts.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </label>
  );
  const years = Array.from(
    { length: Math.max(+todayTH().slice(0, 4), 2026) - 1996 },
    (_, i) => String(1997 + i),
  );
  const positions = cols.map((_, i) => String(i + 1));
  const history = rows
    .filter((r) => r.date.includes(q) || r.number.includes(q))
    .reverse();
  const absent = years.filter(
    (t) => t >= from && t <= to && !rows.some((r) => r.date.startsWith(t)),
  );
  const button = (
    <button className="primary" onClick={() => go(9)}>
      <Plus size={18} />
      เพิ่มผล
    </button>
  );
  const config = {
    window: "หน้าต่างฝึก (0 = สะสม)",
    rolling: "งวดเฉลี่ย",
    seed: "Random seed",
    k: "Top-K",
    test: "ชุดทดสอบ (%)",
    period: "คาบ (งวด)",
    alpha: "Dirichlet α",
    iterations: "รอบจำลอง",
    lag: "Lag ของ Logistic",
  };
  const bounds = {
    window: [0, 5000],
    rolling: [2, 500],
    seed: [0, 999999],
    k: [1, 10],
    test: [10, 40],
    period: [2, 100],
    alpha: [1, 100],
    iterations: [100, 100000],
    lag: [1, 10],
  };
  const lab = (
    <section>
      <h2>ตั้งค่าการทดลอง</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {picker("โมเดลที่ดู", model, models, L)}
        {picker("หลักอ้างอิง", String(feature + 1), positions, (v) => Y(+v - 1))}
        {(Object.keys(o) as (keyof typeof o)[]).map((k) => (
          <label key={k}>
            {config[k]}
            <input
              type="number"
              min={bounds[k][0]}
              max={bounds[k][1]}
              value={o[k]}
              onChange={(e) => O({ ...o, [k]: Math.trunc(+e.target.value) })}
            />
          </label>
        ))}
      </div>
      <p className="my-4">
        ใช้ 20% ก่อนชุดทดสอบสำหรับ Validation • ทดสอบทุกโมเดลในงวดเดียวกัน
        เลือกโมเดลเพื่อดูรายละเอียด • ต้องมี 50 งวดขึ้นไป
      </p>
      <button
        className="primary disabled:opacity-50"
        disabled={
          n < 50 ||
          progress >= 0 ||
          Object.entries(o).some(([k, v]) => {
            const [a, b] = bounds[k as keyof typeof o];
            return v < a || v > b || (k === "window" && v > 0 && v < 12);
          })
        }
        onClick={run}
      >
        <FlaskConical size={18} />
        {progress < 0 ? "เริ่มทดสอบ" : "กำลังทดสอบ " + progress + "%"}
      </button>
      {progress >= 0 && <progress value={progress} max={100} />}
      <details>
        <summary>สูตรและข้อจำกัดของโมเดล</summary>
        <p>
          Uniform = 1/10 • Historical = จำนวนครั้ง / จำนวนงวด • Seeded สุ่มน้ำหนัก 10
          ค่าแล้วหารด้วยผลรวม • Bayes = (จำนวนครั้ง + α)/(n + 10α) • Conditional
          นับตามหลักอ้างอิงงวดก่อน • Markov ใช้ลำดับก่อนหน้า 1 หรือ 2 งวด
          ทั้งสองวิธีบวกหนึ่งทุกช่องเพื่อลดปัญหาตัวอย่างน้อย
        </p>
        <p>
          SMA เฉลี่ยตัวบ่งชี้ในหน้าต่าง • WMA ถ่วง 1 ถึง w • EMA ให้น้ำหนักลดตาม (1−2/(w+1))
          ยกกำลังอายุ • Trend และ ARIMA(1,0,0)
          ใช้เส้นถดถอยรายเลขกับเวลาและค่าก่อนหน้าตามลำดับ แล้วปรับผลรวมเป็นหนึ่ง • Season
          นับงวดที่ห่างเป็นจำนวนเท่าของคาบ • Logistic ใช้ softmax(Wx) กับเลขย้อนหลังแบบ
          one-hot • Ensemble ถ่วงตาม exp(−5 × Validation loss) แล้วปรับอุณหภูมิ
        </p>
      </details>
    </section>
  );
  const ranking = result && (
    <section>
      <h2>ผลทดสอบนอกชุดฝึก</h2>
      <p>
        ฝึก {result.train} • Validation {result.start - result.train} • Test{" "}
        {n - result.start} งวด ตั้งแต่ {rows[result.start]?.date} • เรียงตาม Log
        Loss ต่ำสุด
      </p>
      {table(
        [
          "โมเดล",
          "Top-1",
          "95% CI",
          "Top-3",
          "Top-5",
          "Top-" + o.k,
          "Log Loss",
          "Brier",
          "ECE",
          "Δ Top-1",
        ],
        result.ranking.map((r) => [
          r.name,
          pct(r.one),
          r.ci.map(pct).join(" – "),
          pct(r.three),
          pct(r.five),
          pct(r.topK),
          fix(r.loss),
          fix(r.brier),
          fix(r.ECE),
          pct(r.gain),
        ]),
      )}
      <p>
        คะแนนเสมอแบ่งตามโอกาส • Δ เทียบ Uniform • ช่วง Hoeffding สมมติคะแนนอิสระ
        การเลือกจากอันดับอาจทำให้ประเมินสูงเกินจริง
      </p>
      <button onClick={() => download({ rows, pos, feature, o, result })}>
        ดาวน์โหลดการทดลอง JSON ↓
      </button>
    </section>
  );
  const probability = result?.next[model],
    mc = useMemo(
      () => (probability ? simulate(probability, o.iterations, o.seed) : []),
      [probability, o],
    );
  const diagnostic = page === 0 || page === 3 ? stat : result?.diagnostics;
  return (
    <div className={"app " + (dark ? "dark" : "")}>
      <aside>
        <div className="brand text-xl text-white">
          <Activity
            className="bg-teal-400 text-slate-900 p-1 rounded-lg"
            size={34}
          />
          Lottery Lab
          <button
            className="mobile-menu"
            aria-label="เมนู"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <nav className={menu ? "opened" : ""}>
          {names.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                key={t}
                onClick={() => {
                  go(i);
                  setMenu(false);
                  window.scrollTo(0, 0);
                }}
                className={page === i ? "active" : ""}
              >
                <Icon size={18} />
                {t}
              </button>
            );
          })}
        </nav>
        <div className="hidden lg:block text-xs mt-12 px-3 text-slate-400">
          TH / LA　 •　1997 – {todayTH().slice(0, 4)}
        </div>
      </aside>
      <div className="body">
        <main>
          <header>
            <div>
              <h1>{page ? names[page] : "ภาพรวมสถิติ"}</h1>
            </div>
            <div className="row">
              <button aria-label="สลับธีม" onClick={() => toggle(!dark)}>
                {dark ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              {page !== 9 && button}
            </div>
          </header>
          {msg && (
            <section role="status" className="break-words">
              {msg}
            </section>
          )}
          {page !== 9 && (
            <section className={"filters " + (filters ? "expanded" : "")}>
              <label>
                ประเทศ
                <select
                  value={country}
                  onChange={(e) => {
                    C(e.target.value);
                    P("");
                    B(0);
                    Y(0);
                  }}
                >
                  <option value="TH">🇹🇭　ไทย</option>
                  <option value="LA">🇱🇦　ลาว</option>
                </select>
              </label>
              {picker(
                "รางวัล",
                selected || "ทั้งหมด",
                prizes.length ? prizes : ["ทั้งหมด"],
                (v) => {
                  P(v);
                  B(0);
                  Y(0);
                },
              )}
              <button
                className="filter-switch"
                aria-label="ช่วงปีและหลัก"
                aria-expanded={filters}
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal size={19} />
              </button>
              <div className="advanced">
                {picker(
                  "ตั้งแต่ ค.ศ.",
                  from,
                  years.filter((t) => t <= to),
                  F,
                )}
                {picker(
                  "ถึง ค.ศ.",
                  to,
                  years.filter((t) => t >= from),
                  T,
                )}
                {picker("หลักจากซ้าย", String(pos + 1), positions, (v) =>
                  B(+v - 1),
                )}
              </div>
            </section>
          )}
          {!busy && page !== 9 && (
            <details className="sources">
              <summary>
                {from}–{to} · หลัก {pos + 1} · {n} งวด
              </summary>
              <p>
                {n > 0 && rows[0].date + " — " + last?.date}
                {country === "LA" &&
                  (rawLao ? " • รวมเลขสั้น" : " • ใช้เฉพาะงวดที่มีเลขครบ 6 หลัก")}
              </p>
              <a
                className="text-teal-600 underline"
                href="./data/lottery_thailand_laos_1997_2026.json"
                download
              >
                ดาวน์โหลด JSON
              </a>
              {selected?.includes("ช่อง") && (
                <p>ลำดับช่องตามแหล่งข้อมูล อาจต่างจากลำดับการจับรางวัล</p>
              )}
            </details>
          )}
          {page === 0 && (
            <Summary
              all={all}
              country={country}
              from={from}
              to={to}
              select={(s) => {
                P(s);
                B(0);
                Y(0);
              }}
            />
          )}
          {page === 0 && n > 0 && (
            <section className="hero">
              <h2>{selected} · ประมาณการ</h2>
              {forecast ? (
                <>
                  <div
                    className="balls"
                    style={{
                      gridTemplateColumns:
                        "repeat(" +
                        Math.min(6, forecast.positions.length) +
                        ", minmax(0,1fr))",
                    }}
                    aria-label={forecast.number}
                  >
                    {forecast.positions.map(({ p, ties }, i) => (
                      <div key={i} className="text-center">
                        <strong className="block rounded-lg bg-teal-100 text-slate-900 text-3xl py-2 mb-1">
                          {forecast.number[i]}
                        </strong>
                        <span className="text-xs">
                          {(100 * p).toFixed(1)}%{ties.length > 1 ? "*" : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="compare">
                    <div>
                      <Target size={16} /> ตรงรายหลัก{" "}
                      <b>{pct(forecast.accuracy)}</b>
                    </div>
                    <div>สุ่ม 10%</div>
                  </div>
                  <svg
                    className="meter"
                    width="100%"
                    height="12"
                    aria-hidden="true"
                  >
                    <rect
                      y="3"
                      width="100%"
                      height="6"
                      rx="3"
                      fill="#ffffff25"
                    />
                    <rect
                      y="3"
                      width={
                        (100 * forecast.accuracy) /
                          Math.max(0.2, forecast.accuracy) +
                        "%"
                      }
                      height="6"
                      rx="3"
                      fill="#60edc6"
                    />
                    <rect
                      x={10 / Math.max(0.2, forecast.accuracy) + "%"}
                      width="2"
                      height="12"
                      fill="#ffbb59"
                    />
                  </svg>
                  <details className="mt-2">
                    <summary className="text-teal-200">
                      Bayes · ตรงทั้งชุด {forecast.exact}/{forecast.tested} งวด
                    </summary>
                    <div>
                      เลือกเลขที่มีค่า (จำนวนครั้ง + 1) / (จำนวนงวด + 10)
                      สูงสุดในแต่ละหลักจากซ้าย เปอร์เซ็นต์ใต้เลขเป็นค่าประมาณเฉพาะหลัก ทดสอบ
                      20% ท้ายโดยใช้เฉพาะงวดก่อนหน้า และใช้ทุกงวดที่เลือกเพื่อประมาณงวดถัดไป
                      โมเดลนี้ใช้ค่าคงที่ แยกจากการตั้งค่าในห้องทดลอง
                    </div>
                    {forecast.positions.map(
                      ({ ties }, i) =>
                        ties.length > 1 && (
                          <div key={i}>
                            * หลักที่ {i + 1} เสมอกัน {ties.join(", ")} เลือกเลขน้อยสุด
                          </div>
                        ),
                    )}
                  </details>
                </>
              ) : (
                <p>ต้องมีอย่างน้อย 50 งวดเพื่อแสดงประมาณการ</p>
              )}
            </section>
          )}
          {page === 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[Database, CalendarDays, Hash, ChartSpline].map((Icon, i) => (
                <div key={i} className="tile">
                  <div className="row justify-between">
                    <small>{titles[i]}</small>
                    <Icon />
                  </div>
                  <strong>
                    {[
                      n,
                      last?.number,
                      stat?.H.toFixed(3),
                      result && n - result.start,
                    ][i] ?? "—"}
                  </strong>
                  <small>
                    {
                      [
                        "งวดที่นำเข้า",
                        last?.date || "ไม่มีข้อมูล",
                        "บิต / หลัก",
                        result ? "งวด" : "ยังไม่ได้ทดสอบ",
                      ][i]
                    }
                  </small>
                </div>
              ))}
            </div>
          )}
          {busy ? (
            <section>กำลังอ่านข้อมูล…</section>
          ) : (
            !n &&
            page !== 9 && (
              <section className="hero">
                <svg className="art" viewBox="0 0 300 180">
                  {[0, 1, 2].map((i) => (
                    <g key={i} transform={"translate(0 " + (45 - i * 20) + ")"}>
                      <path
                        d="M40 65L150 14L260 65V78L150 130L40 78Z"
                        fill="#0c686d"
                        stroke="#51dbc4"
                      />
                      <path
                        d="M40 65L150 14L260 65L150 117Z"
                        fill="#138786"
                        stroke="#7af5da"
                      />
                    </g>
                  ))}
                  {[36, 55, 76, 50].map((h, i) => (
                    <rect
                      key={i}
                      x={92 + i * 30}
                      y={90 - h + i * 4}
                      width="17"
                      height={h}
                      rx="4"
                      fill="#7cf2cb"
                    />
                  ))}
                </svg>
                <h2>เริ่มต้นด้วยข้อมูลผลสลาก</h2>
                <p>
                  ยังไม่มีข้อมูลในช่วงที่เลือก นำเข้าไฟล์ JSON หรือ CSV
                  เพื่อดูสถิติและเปรียบเทียบโมเดลกับการสุ่ม
                </p>
                {button}
              </section>
            )
          )}
          {page === 9 && (
            <Entry
              country={country}
              all={all}
              busy={busy}
              commit={async (a) => {
                U(true);
                try {
                  await mergeRows(a);
                  M("บันทึกงวด " + a[0].date + " แล้ว • คำนวณประมาณการใหม่แล้ว");
                  go(0);
                  window.scrollTo(0, 0);
                } finally {
                  U(false);
                }
              }}
            />
          )}
          {page === 9 && (
            <section>
              <h2>นำเข้าผลสลาก • {all.length} รายการในเครื่อง</h2>
              <p>ใช้ JSON array หรือ CSV แบบ UTF-8 โดยมีหัวตารางดังนี้</p>
              <code className="break-all">
                country,date,prize,number,source
              </code>
              <p>
                TH หรือ LA • YYYY-MM-DD • ชื่อรางวัล • เลขเป็นข้อความ • URL ต้นทาง
                ตรวจรูปแบบเท่านั้น โปรดตรวจสอบกับประกาศจริงก่อนใช้
              </p>
              <input
                className="my-5"
                disabled={busy}
                type="file"
                accept=".json,.csv"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload(f);
                  e.target.value = "";
                }}
              />
              <div className="row">
                <ShieldCheck size={18} />
                จัดเก็บในเบราว์เซอร์นี้เท่านั้น
              </div>
              {all.length > 0 && (
                <button onClick={() => download(all)}>ส่งออกทั้งหมด JSON ↓</button>
              )}
            </section>
          )}
          {page === 1 && (
            <section>
              <h2>ผลที่นำเข้า</h2>
              <p>
                ปีที่ไม่มีรายการ {absent.join(", ") || "ไม่มี"} •
                ยังไม่มีปฏิทินทางการสำหรับตรวจงวดขาด
              </p>
              <div className="row my-3">
                <input
                  placeholder="ค้นหาวันที่หรือเลข"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
                <button onClick={() => download(history, true)}>CSV ↓</button>
                <button onClick={() => download(history)}>JSON ↓</button>
              </div>
              {table(
                ["วันที่", "รางวัล", "เลข", "ที่มา"],
                history.map((r) => [
                  r.date,
                  r.prize,
                  r.number,
                  <a href={r.source} target="_blank" rel="noreferrer">
                    {r.source}
                  </a>,
                ]),
              )}
            </section>
          )}
          {(page === 0 || page === 2) && (
            <section>
              <div className="row justify-between">
                <h2>การกระจายตัวเลข</h2>
                <small>
                  <span className="text-teal-600">●</span> ข้อมูลจริง　
                  <span className="text-orange-500">┄</span> เกณฑ์สุ่ม 10%
                </small>
              </div>
              <Chart a={n ? freq : []} />
              {!n && <p className="text-center">แสดงเฉพาะเกณฑ์สุ่มสำหรับเลข 0–9</p>}
            </section>
          )}
          {page === 2 && !!n && (
            <section>
              <h2>ความถี่รายหลัก • แถวเริ่มที่ 0</h2>
              {heat(cols.map((v) => norm(counts(v))))}
              {table(
                [
                  "เลข",
                  "ครั้ง",
                  "คาดหมาย",
                  "สัดส่วน",
                  "ล่าสุด " + o.rolling,
                  "ถ่วงเวลา",
                ],
                digits.map((d) => [
                  d,
                  c[d],
                  n / 10,
                  pct(freq[d]),
                  pct(norm(counts(x.slice(-o.rolling)))[d]),
                  pct(norm(counts(x, 0, (i) => i + 1))[d]),
                ]),
              )}
            </section>
          )}
          {page === 3 && n > 1 && (
            <section>
              <h2>การเปลี่ยนผ่าน • แถวก่อนหน้า → คอลัมน์ถัดไป</h2>
              {heat(
                joint(x.slice(1), x.slice(0, -1)).map((r) =>
                  r.some(Boolean) ? norm(r) : r,
                ),
              )}
              <h2>สหสัมพันธ์ระหว่างหลัก (เริ่มที่ 0)</h2>
              {heat(cols.map((v) => cols.map((u) => corr(v, u) ?? NaN)))}
              {table(
                ["Lag", "ACF", "เทียบหลักอ้างอิง " + (feature + 1)],
                digits.map((k) => [
                  k + 1,
                  fix(corr(x, x, k + 1)),
                  fix(corr(x, y, k + 1)),
                ]),
              )}
            </section>
          )}
          {page >= 4 && page <= 8 && lab}
          {diagnostic && (
            <section>
              <details open={page !== 0}>
                <summary>
                  ทดสอบความสุ่ม • {diagnostic === stat ? "ทั้งช่วง" : "ชุดฝึก"} • H ={" "}
                  {fix(diagnostic.H)}
                </summary>
                {table(
                  ["วิธี", "ค่าสถิติ", "p", "p ปรับแล้ว", "α = 0.05"],
                  diagnostic.rows.map((r) => [
                    r.name,
                    fix(r.t),
                    r.adj == null ? "—" : fix(r.p),
                    fix(r.adj),
                    r.adj == null
                      ? "ข้อมูลไม่พอ"
                      : r.adj < 0.05
                        ? "ปฏิเสธสมมติฐานศูนย์"
                        : "หลักฐานไม่พอปฏิเสธ",
                  ]),
                )}
                <p>ปรับ Bonferroni 5 วิธี ผลไม่ยืนยันความสุ่มหรือความสามารถในการทำนาย</p>
              </details>
            </section>
          )}
          {page === 8 && result && (
            <section>
              <h2>น้ำหนักจาก Validation • T = {result.ensemble?.temp}</h2>
              {table(
                ["โมเดล", "น้ำหนัก"],
                Object.entries(result.ensemble!.weights).map(([k, v]) => [
                  k,
                  pct(v),
                ]),
              )}
              <button onClick={() => L("Ensemble")}>ดูการกระจาย Ensemble</button>
            </section>
          )}
          {probability && page >= 4 && page <= 8 && (
            <section>
              <h2>ค่าประมาณงวดถัดไป • {model}</h2>
              <Chart a={probability} />
              {table(
                ["เลข", "โมเดล", "จำลอง", "Wilson 95% ของการจำลอง"],
                digits.map((d) => [
                  d,
                  pct(probability[d]),
                  pct(mc[d]),
                  interval(mc[d], o.iterations).map(pct).join(" – "),
                ]),
              )}
              <p>ช่วงนี้วัดความคลาดเคลื่อนจากการจำลองเท่านั้น</p>
            </section>
          )}
          {page === 6 && result && (
            <section>
              <h2>Top-1 ตามเวลา • {model}</h2>
              {table(
                ["วันที่", "เลขจริงรายหลัก", "Top-1", "Log Loss"],
                result.test[model].map((r) => [
                  rows[r.index].date,
                  r.actual,
                  pct(score(r, o.k).one),
                  fix(score(r, o.k).loss),
                ]),
              )}
            </section>
          )}
          {(page === 0 || (page >= 4 && page <= 8)) && ranking}
          {page === 0 && !result && (
            <section>
              <h2>ประสิทธิภาพโมเดล</h2>
              <button onClick={() => go(5)}>เปิดห้องทดลองโมเดล →</button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
