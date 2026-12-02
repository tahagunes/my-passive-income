"""Bölümü Remotion ile render eder.

Kullanım:
  python tools/render.py <slug>                    -> cikti/<slug>.mp4 (tam kalite)
  python tools/render.py <slug> --taslak           -> yarım çözünürlük, hızlı
  python tools/render.py <slug> --kareler 1.5,4,9  -> sadece o saniyelerin PNG'leri (cikti/kareler/)
Önce birlestir.py çalışmış olmalı (07_props.json).
"""
import argparse
import shutil
import sys

from ortak import ANIMATOR, FPS, calistir, durum, hikaye_dir, oku_json

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("--taslak", action="store_true")
ap.add_argument("--kareler", default="")
a = ap.parse_args()
d = hikaye_dir(a.slug)
props = d / "07_props.json"
oku_json(props)
npx = shutil.which("npx.cmd") or shutil.which("npx") or "npx"

if a.kareler:
    kd = d / "cikti" / "kareler"
    kd.mkdir(parents=True, exist_ok=True)
    for s in [float(v) for v in a.kareler.split(",") if v.strip()]:
        kare = int(round(s * FPS))
        cikti = kd / f"kare_{s:06.2f}.png"
        calistir([npx, "remotion", "still", "src/index.ts", "Hikaye", cikti, f"--props={props}", f"--frame={kare}", "--scale=0.5"], cwd=ANIMATOR)
        print("OK:", cikti)
else:
    durum(a.slug, "montajci", "calisiyor", "render ediliyor" + (" (taslak)" if a.taslak else ""))
    ad = f"{a.slug}_taslak.mp4" if a.taslak else f"{a.slug}.mp4"
    cikti = d / "cikti" / ad
    # Önce geçici dosyaya render: eski video panelde oynarken (Windows dosyayı kilitler) render bozulmasın.
    gecici = cikti.with_name("." + ad.replace(".mp4", ".yeni.mp4"))
    komut = [npx, "remotion", "render", "src/index.ts", "Hikaye", gecici, f"--props={props}", "--codec=h264", "--crf=20", "--audio-bitrate=192k"]
    if a.taslak:
        komut.append("--scale=0.5")
    calistir(komut, cwd=ANIMATOR)
    import os
    import time

    for deneme in range(20):
        try:
            os.replace(gecici, cikti)
            break
        except PermissionError:
            time.sleep(1)  # eski dosya panelde açık; akış bitince kilit kalkar
    else:
        durum(a.slug, "montajci", "hata", "eski video dosyası kilitli")
        sys.exit(f"HATA: {cikti.name} başka bir program tarafından açık (panelde video oynuyor olabilir). "
                 f"Yeni video hazır: {gecici}. Oynatmayı kapatıp render'ı tekrar çalıştır.")
    durum(a.slug, "montajci", "bitti", f"render: {ad}")
    print("OK:", cikti)
