#!/usr/bin/env python3
"""Restore a backup made by backup.py on this (new) server.

Usage: restore.py ARCHIVE [--apply]
Without --apply it only lists what would be written. With --apply it stops the services, unpacks the data,
and starts them again. Existing data is first moved aside to <name>.before-restore-<time>.
Code is NOT in the archive: clone github.com/maxone01/frenzypay to ~/frenzypay and run `npm ci && npm run build` first.
Caddy and systemd files are extracted to ~/restore-extra/ for you to review and install with sudo; they are not auto-installed.
"""
import os, subprocess, sys, tarfile, time, shutil

H = os.path.expanduser("~")
def sh(c): subprocess.run(c, shell=True, check=False)

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    arc, apply_ = sys.argv[1], "--apply" in sys.argv
    t = tarfile.open(arc)
    names = [m.name for m in t.getmembers()]
    for m in names:
        if m.startswith("/") or ".." in m.split("/"): sys.exit(f"unsafe path in archive: {m}")
    dest = {"state": f"{H}/frenzypay-data/state", "frenzypay/.dev.vars": f"{H}/frenzypay/.dev.vars",
            "crypto-invoice/data": f"{H}/crypto-invoice/data"}
    print("Archive contains:"); [print("  ", n) for n in names]
    if not apply_: print("\nDry run. Add --apply to restore."); return
    stamp = time.strftime("%Y%m%d-%H%M%S")
    sh("systemctl --user stop frenzypay crypto-invoice")
    for key, path in dest.items():
        if os.path.exists(path): os.rename(path, f"{path}.before-restore-{stamp}")
        os.makedirs(os.path.dirname(path), exist_ok=True)
    extra = f"{H}/restore-extra"; os.makedirs(extra, exist_ok=True)
    for m in t.getmembers():
        top = m.name.split("/")[0]
        if m.name == "MANIFEST.json": continue
        if top in ("systemd", "caddy"): t.extract(m, extra); continue
        for key, path in dest.items():
            if m.name == key or m.name.startswith(key + "/"):
                target = path + m.name[len(key):]
                os.makedirs(os.path.dirname(target), exist_ok=True)
                if m.isdir(): os.makedirs(target, exist_ok=True)
                else:
                    with open(target, "wb") as f: shutil.copyfileobj(t.extractfile(m), f)
                    os.chmod(target, 0o600 if key.endswith(".dev.vars") else m.mode)
    sh("systemctl --user start crypto-invoice frenzypay")
    print(f"\nRestored. Review {extra} (Caddyfile, service files) and install them with sudo / ~/.config/systemd/user, then point DNS here.")

if __name__ == "__main__": main()
