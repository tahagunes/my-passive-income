"""Platform yayın paketini hazırlar ve doğrular.

Kullanım: python tools/yayin_paketi.py <slug> <youtube|instagram|tiktok> [--kapak-saniye 12.4]
Kapak: yayin/<platform>/kapak.json varsa (kapak-tasarimci) tasarım tools/kapak.py ile çizilir;
yoksa --kapak-saniye karesine metin.json'daki kapakYazisi basılır (eski basit yöntem).
Girdi:  yayin/<platform>/metin.json, cikti/<slug>.mp4
Çıktı:  yayin/<platform>/kapak.png, yayin/<platform>/paket.json
"""
import argparse
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from ortak import ANIMATOR, FPS, ayar, calistir, durum, hikaye_dir, oku_json, yaz_json

SINIR = {
    "youtube": {"baslik": 100, "aciklama": 5000, "hashtag": 15, "etiketToplam": 500},
    "instagram": {"baslik": 0, "aciklama": 2200, "hashtag": 30, "etiketToplam": 0},
    "tiktok": {"baslik": 0, "aciklama": 2200, "hashtag": 10, "etiketToplam": 0},
}

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("platform", choices=list(SINIR))
ap.add_argument("--kapak-saniye", type=float)
a = ap.parse_args()
d = hikaye_dir(a.slug)
yd = d / "yayin" / a.platform
m = oku_json(yd / "metin.json")
S = SINIR[a.platform]
video = d / "cikti" / f"{a.slug}.mp4"
hatalar = []

if not video.exists():
    hatalar.append(f"video yok: {video} (önce montajcı render etmeli)")
hashtagler = ["#" + h.lstrip("#").replace(" ", "") for h in m.get("hashtagler", [])]
aciklama = m.get("aciklama", "").strip()
eksik = [h for h in hashtagler if h.lower() not in aciklama.lower()]
tam_aciklama = (aciklama + ("\n\n" + " ".join(eksik) if eksik else "")).strip()
baslik = m.get("baslik", "").strip()

if a.platform == "youtube":
    if not baslik:
        hatalar.append("YouTube başlığı boş")
    if len(baslik) > S["baslik"]:
        hatalar.append(f"başlık {len(baslik)} karakter > {S['baslik']}")
    if sum(len(e) for e in m.get("etiketler", [])) > S["etiketToplam"]:
        hatalar.append(f"etiketlerin toplamı > {S['etiketToplam']} karakter")
if len(tam_aciklama) > S["aciklama"]:
    hatalar.append(f"açıklama {len(tam_aciklama)} karakter > {S['aciklama']}")
if len(hashtagler) > S["hashtag"]:
    hatalar.append(f"{len(hashtagler)} hashtag > {S['hashtag']}")

if hatalar:
    for h in hatalar:
        print("HATA:", h)
    durum(a.slug, {"youtube": "yt", "instagram": "ig", "tiktok": "tt"}[a.platform] + "-yayinci", "hata", hatalar[0])
    sys.exit(1)

tasarim = oku_json(yd / "kapak.json", None)
if tasarim:  # kapak-tasarimci'nin tasarımı
    calistir([sys.executable, str(Path(__file__).parent / "kapak.py"), a.slug, a.platform])
    a.kapak_saniye = float(tasarim["saniye"])
elif a.kapak_saniye is None:
    print("HATA: yayin/<platform>/kapak.json yok ve --kapak-saniye verilmedi")
    sys.exit(1)
kapak = yd / "kapak.png"
if not tasarim:
    # eski basit yöntem: kare (tam çözünürlük) + kapak yazısı; kapakta altyazı olmasın
    kp = oku_json(d / "07_props.json")
    kp["bolum"].setdefault("altyazi", {})["kapali"] = True
    props = yd / "kapak_props.json"
    yaz_json(props, kp)
    npx = shutil.which("npx.cmd") or shutil.which("npx") or "npx"
    calistir([npx, "remotion", "still", "src/index.ts", "Hikaye", kapak, f"--props={props}", f"--frame={int(round(a.kapak_saniye * FPS))}"], cwd=ANIMATOR)
    yazi = (m.get("kapakYazisi") or "").strip().replace("i", "İ").replace("ı", "I").upper()
    if yazi:
        im = Image.open(kapak).convert("RGB")
        dr = ImageDraw.Draw(im)
        try:
            font = ImageFont.truetype("C:/Windows/Fonts/seguibl.ttf", 120)
        except OSError:
            font = ImageFont.load_default()
        w = dr.textbbox((0, 0), yazi, font=font, stroke_width=14)[2]
        if w > im.width - 80:
            font = ImageFont.truetype(font.path, int(120 * (im.width - 80) / w)) if hasattr(font, "path") else font
            w = dr.textbbox((0, 0), yazi, font=font, stroke_width=14)[2]
        dr.text(((im.width - w) / 2, int(im.height * 0.14)), yazi, font=font, fill="#FFD60A", stroke_width=14, stroke_fill="#2a2320")
        im.save(kapak)

paket = {
    "platform": a.platform,
    "slug": a.slug,
    "video": str(video),
    "kapak": str(kapak),
    "kapakSaniye": a.kapak_saniye,
    "baslik": baslik,
    "aciklama": tam_aciklama,
    "hashtagler": hashtagler,
    "etiketler": m.get("etiketler", []),
    "ilkYorum": m.get("ilkYorum", ""),
    "gizlilik": ayar("YOUTUBE_GIZLILIK", "private") if a.platform == "youtube" else "public",
    "durum": "hazir",
    # daha önce yayınlandıysa kaydı koru: paketi yenilemek aynı videoyu tekrar yayınlatmasın
    "yayin": (oku_json(yd / "paket.json", {}) or {}).get("yayin"),
}
yaz_json(yd / "paket.json", paket)
print(f"OK: {yd / 'paket.json'}")
