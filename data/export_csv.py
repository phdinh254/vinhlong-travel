"""Xuất mọi bảng của CSDL vinhlongtour (MySQL trong Docker) ra CSV, mỗi bảng một file.
Bỏ cột nhạy cảm (mật khẩu băm, google_sub, phản hồi thô của cổng thanh toán)."""
import csv, subprocess, sys
from pathlib import Path

OUT = Path(sys.argv[1])
SKIP_TABLES = {"flyway_schema_history"}
SKIP_COLS = {("accounts", "password_hash"), ("accounts", "google_sub"), ("payments", "raw_response")}


def q(sql):
    r = subprocess.run(["docker", "exec", "vinhlongtour-mysql", "mysql", "-uvinhlong", "-pvinhlong",
                        "--default-character-set=utf8mb4", "--batch", "vinhlongtour", "-e", sql],
                       capture_output=True, check=True)
    lines = r.stdout.decode("utf-8").split("\n")
    return [line.split("\t") for line in lines if line != ""]


def unescape(v):
    if v == "NULL":
        return ""
    out, i = [], 0
    while i < len(v):
        c = v[i]
        if c == "\\" and i + 1 < len(v):
            out.append({"n": "\n", "t": "\t", "0": "\0", "\\": "\\"}.get(v[i + 1], v[i + 1]))
            i += 2
        else:
            out.append(c)
            i += 1
    return "".join(out)


OUT.mkdir(parents=True, exist_ok=True)
tables = [r[0] for r in q("SHOW TABLES")[1:]]
for t in tables:
    if t in SKIP_TABLES:
        continue
    cols = [r[0] for r in q(f"SHOW COLUMNS FROM `{t}`")[1:]]
    keep = [c for c in cols if (t, c) not in SKIP_COLS]
    order = "ORDER BY id" if "id" in cols else ""
    rows = q(f"SELECT {', '.join('`'+c+'`' for c in keep)} FROM `{t}` {order}")
    data = [[unescape(v) for v in r] for r in rows[1:]]
    with open(OUT / f"{t}.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(keep)
        w.writerows(data)
    print(f"{t}\t{len(data)}")
