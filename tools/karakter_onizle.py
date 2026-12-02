"""04_karakterler.json'daki karakterlerin önizleme görselini üretir.

Kullanım: python tools/karakter_onizle.py <slug> [--ifade mutlu] [--poz el_salla]
Çıktı:    hikayeler/<slug>/04_karakterler[_ifade][_poz].png
"""
import argparse
import shutil

from ortak import ANIMATOR, calistir, hikaye_dir, oku_json, yaz_json

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("--ifade", default="normal")
ap.add_argument("--poz", default="normal")
a = ap.parse_args()
d = hikaye_dir(a.slug)
kar = oku_json(d / "04_karakterler.json")["karakterler"]
props = d / "04_onizleme_props.json"
yaz_json(props, {"karakterler": kar, "ifade": a.ifade, "poz": a.poz})
ek = "" if (a.ifade, a.poz) == ("normal", "normal") else f"_{a.ifade}_{a.poz}"
cikti = d / f"04_karakterler{ek}.png"
npx = shutil.which("npx.cmd") or shutil.which("npx") or "npx"
calistir([npx, "remotion", "still", "src/index.ts", "Karakterler", cikti, f"--props={props}", "--scale=0.5"], cwd=ANIMATOR)
print("OK:", cikti)
