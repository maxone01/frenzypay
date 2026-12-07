#!/usr/bin/env python3
"""Backup everything needed to move FrenzyPay to another server.

Usage: backup.py [--keep N]      -> writes ~/backups/frenzypay-YYYYmmdd-HHMMSS.tar.gz (mode 600, holds secrets)
SQLite files are copied with the online backup API, so the live service does not need to stop.
"""
import argparse, glob, io, os, sqlite3, sys, tarfile, tempfile, time, json, shutil

H = os.path.expanduser("~")
STATE = f"{H}/frenzypay-data/state"
PLAIN = [  # (path on disk, name inside archive)
    (f"{H}/frenzypay/.dev.vars", "frenzypay/.dev.vars"),
    (f"{H}/crypto-invoice/data", "crypto-invoice/data"),
    (f"{H}/.config/systemd/user/frenzypay.service", "systemd/frenzypay.service"),
    (f"{H}/.config/systemd/user/crypto-invoice.service", "systemd/crypto-invoice.service"),
    ("/etc/caddy/Caddyfile", "caddy/Caddyfile"),
]

def snapshot_sqlite(src, dst):
    a = sqlite3.connect(f"file:{src}?mode=ro", uri=True)
    b = sqlite3.connect(dst)
    a.backup(b)
    ok = b.execute("PRAGMA integrity_check").fetchone()[0]
    b.close(); a.close()
    if ok != "ok":
        raise SystemExit(f"integrity_check failed for {src}: {ok}")

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--keep", type=int, default=14); ap.add_argument("--out", default=f"{H}/backups")
    n = ap.parse_args()
    os.makedirs(n.out, mode=0o700, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    final = f"{n.out}/frenzypay-{stamp}.tar.gz"
    tmpdir = tempfile.mkdtemp(prefix="fpbak-")
    manifest = {"created": stamp, "sqlite": [], "files": [], "skipped": []}
    try:
        tmp_out = final + ".part"
        with tarfile.open(tmp_out, "w:gz") as tar:
            for f in glob.glob(f"{STATE}/v3/d1/**/*.sqlite", recursive=True):
                snap = os.path.join(tmpdir, os.path.basename(f))
                snapshot_sqlite(f, snap)
                arc = "state/" + os.path.relpath(f, STATE)
                tar.add(snap, arcname=arc); manifest["sqlite"].append(arc)
            for src, arc in PLAIN:
                if os.path.exists(src):
                    try: tar.add(src, arcname=arc); manifest["files"].append(arc)
                    except PermissionError: manifest["skipped"].append(arc + " (no permission)")
                else: manifest["skipped"].append(arc + " (missing)")
            data = json.dumps(manifest, indent=1).encode()
            ti = tarfile.TarInfo("MANIFEST.json"); ti.size = len(data); ti.mtime = time.time()
            tar.addfile(ti, io.BytesIO(data))
        os.chmod(tmp_out, 0o600); os.rename(tmp_out, final)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    for old in sorted(glob.glob(f"{n.out}/frenzypay-*.tar.gz"))[:-n.keep]: os.remove(old)
    print(final, f"{os.path.getsize(final)/1e6:.1f} MB"); print(json.dumps(manifest))

if __name__ == "__main__": main()
