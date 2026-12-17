#!/usr/bin/env python3
"""پشتیبان کامل جدول‌های پایگاه‌داده‌ی aiolab.ir در backups/ (خارج از گیت؛ شامل هش رمزهاست — فقط خواندنی)

  backup-live.py [برچسب]   → backups/live-<تاریخ>-<برچسب>.json.gz
"""
import base64, datetime, gzip, json, os, pathlib, sys, zlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from wp import Client, unwrap

TABLES = ["posts", "postmeta", "comments", "commentmeta", "users", "usermeta", "options", "terms", "term_taxonomy", "term_relationships", "termmeta"]
STEP = 400


def main():
    label = sys.argv[1] if len(sys.argv) > 1 else "backup"
    c = Client()
    run = lambda code: unwrap(c.php(code))["return"]
    out = {}
    for t in TABLES:
        n = int(run(f"global $wpdb; return (int) $wpdb->get_var(\"SELECT COUNT(*) FROM {{$wpdb->prefix}}{t}\");"))
        rows = []
        for off in range(0, n, STEP):
            s = run(f"global $wpdb; return base64_encode(gzcompress(json_encode($wpdb->get_results(\"SELECT * FROM {{$wpdb->prefix}}{t} ORDER BY 1 LIMIT {STEP} OFFSET {off}\", ARRAY_A), JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)));")
            rows += json.loads(zlib.decompress(base64.b64decode(s)))
        assert len(rows) == n, (t, len(rows), n)
        out[t] = rows
        print(f"{t}: {n}")
    d = pathlib.Path(__file__).resolve().parents[2] / "backups"
    d.mkdir(exist_ok=True)
    f = d / f"live-{datetime.datetime.now():%Y%m%d-%H%M}-{label}.json.gz"
    with gzip.open(f, "wt", encoding="utf-8") as z:
        json.dump(out, z, ensure_ascii=False)
    os.chmod(f, 0o600)
    print(f, f.stat().st_size)


main()
