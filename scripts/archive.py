"""Rebuild 1997–2026 snapshot. Python 3 + beautifulsoup4. Pass an empty cache directory."""
import csv
import datetime as dt
import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from pathlib import Path
from bs4 import BeautifulSoup

cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True)
out = Path("public/data")
records = {}
coverage = Counter()

def fetch(name, url):
    path = cache / name
    if not path.exists():
        temp = path.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--retry", "2", url, "-o", temp], check=True)
        temp.replace(path)
    return path

def add(country, date, prize, value, width, source):
    assert 1997 <= dt.date.fromisoformat(date).year <= 2026
    assert re.fullmatch("[0-9]{%d}" % width, value), (date, value)
    key = (country, date, prize)
    assert key not in records, key
    records[key] = dict(country=country, date=date, prize=prize, number=value, source=source)
    coverage[date[:4], prize] += 1

for year in range(2540, 2570):
    url = f"https://www.myhora.com/lottery/result-{year}.aspx"
    soup = BeautifulSoup(fetch(f"m{year}", url).read_text(), "html.parser")
    for block in soup.select(".lot-id"):
        link = block.find_previous_sibling("a")["href"]
        d, m, y = map(int, re.findall(r"\d+", link))
        assert year == y
        date = dt.date(y - 543, m, d).isoformat()
        [first], front, last, [two] = [c.text.split() for c in block.select(".lotto-fxl")]
        assert len(front) + len(last) == 4
        add("TH", date, "รางวัลที่ 1", first, 6, url)
        add("TH", date, "เลขท้าย 2 ตัว", two, 2, url)
        for label, values in [("เลขหน้า", front), ("เลขท้าย", last)]:
            for i, value in enumerate(values, 1):
                add("TH", date, f"{label} 3 ตัว ช่อง {i}", value, 3, url)

base = "https://lotto.thaiorc.com/lao/stats/lottery-years10.php"
six = {}
for i in range(1, 33):
    page = fetch(f"la{i}", f"{base}?pg={i}").read_text("cp874", errors="replace")
    for row in page.split("</tr>"):
        match = re.search(r"contentID=(\d{4})(\d\d)(\d\d)", row)
        if not match:
            continue
        y, m, d = match.groups()
        date = f"{int(y)-543}-{m}-{d}"
        value, three, top, bottom = re.findall(r">(\d+)</td>", row)
        assert value[-3:] == three and value[-2:] == top and value[-4:-2] == bottom
        url = "https://lotto.thaiorc.com/lao/jackpot.php?contentID=" + y + m + d
        if len(value) == 6:
            six[date] = value
            add("LA", date, "ลาว 6 หลัก", value, 6, url)
        add("LA", date, "ลาว 3 ตัวบน", three, 3, url)
        add("LA", date, "ลาว 2 ตัวบน", top, 2, url)
        add("LA", date, "ลาว 2 ตัวล่าง", bottom, 2, url)

mirror = "https://raw.githubusercontent.com/dbreport1234-sudo/LaoLotteryFormulaLab/06da16637275577ccb08658c85933768ffa2adbf/data/lao_lottery_full.csv"
with fetch("11lao_lottery_full.csv", mirror).open(encoding="utf-8-sig") as f:
    assert six == {r["draw_date"]: r["number6"] for r in csv.DictReader(f)}
book = "https://raw.githubusercontent.com/konmunlnw/lao-lottery-analyzer/19dd9a2b22ae7e75cae00ffc9b7b0069480ea378/lao_lottery_years10_894_draws.xlsx"
with zipfile.ZipFile(fetch("20lao_lottery_years10_894_draws.xlsx", book)) as z:
    sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
    for row in sheet.findall("./{*}sheetData/{*}row")[1:]:
        fields = list(row.itertext())
        if len(fields) != 4:
            assert fields == ["25/03/2567"]
            continue
        raw, value, three, two = fields
        d, m, y = map(int, raw.split("/"))
        date = dt.date(y-543, m, d).isoformat()
        assert int(value) % 1000 == int(three) and int(three) % 100 == int(two)
        if y == 2563:
            add("LA", date, "ลาว 3 ตัวบน", three.zfill(3), 3, book)
            add("LA", date, "ลาว 2 ตัวบน", two.zfill(2), 2, book)
        elif date in six:
            assert int(six[date]) == int(value)
assert len(six) == 941
rows = sorted(records.values(), key=lambda r:r["date"])
for country, filename in [("TH","thailand"), ("LA","laos"), ("","lottery_thailand_laos_1997_2026")]:
    data = [r for r in rows if not country or r["country"] == country]
    print(filename, len(data), len({r["date"] for r in data}), data[0]["date"], data[-1]["date"])
    (out / (filename + ".json")).write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in data) + "\n]\n")
with open("docs/coverage.csv","w",newline="") as f:
    writer = csv.writer(f)
    labels = sorted({p for y,p in coverage})
    writer.writerow(["year", *labels])
    for y in range(1997,2027):
        writer.writerow([y, *[coverage[str(y),p] for p in labels]])
