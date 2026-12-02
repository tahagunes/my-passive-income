"""Kapak (küçük resim) tasarım aracı — kapak-tasarimci ajanı kullanır.

Kullanım:
  python tools/kapak.py <slug> --adaylar 2.1,4.8,9.5        # aday karelerden tek bir karşılaştırma sayfası
                                                            #   -> yayin/kapak_adaylar.png
  python tools/kapak.py <slug> <youtube|instagram|tiktok>   # yayin/<platform>/kapak.json tasarımını çizer
                                                            #   -> yayin/<platform>/kapak.png (+ kapak_kontrol.png)

Tasarım dosyası yayin/<platform>/kapak.json (alanlar: docs/sema.md → kapak.json):
{
  "saniye": 4.8,                                   # kare (videodaki saniye)
  "yakinlastir": {"olcek": 1.25, "odak": [0.45, 0.55]},   # isteğe bağlı: odak noktasına yakınlaş (0-1)
  "yazi": {"satirlar": ["40 YILLIK", "SIR"], "vurgu": [1], "konum": "ust", "boyut": 1.0,
           "renk": "#FFFFFF", "vurguRenk": "#FFD60A", "serit": true},
  "isaretler": [{"tip": "daire", "x": 0.07, "y": 0.48, "r": 0.07},
                {"tip": "ok", "x1": 0.3, "y1": 0.35, "x2": 0.1, "y2": 0.45},
                {"tip": "soru", "x": 0.2, "y": 0.6, "boyut": 1.0},
                {"tip": "unlem", "x": 0.8, "y": 0.5}],
  "karartma": 0.25                                 # kenarları karart (0-0.6), yazı ve yüz öne çıksın
}
Koordinatlar ORİJİNAL karenin oranıdır (0-1, sol üst 0,0; aday sayfasındaki kareye göre ölç),
yakınlaştırma varsa araç kendisi çevirir. Kapak 1080x1920; kapak_kontrol.png üzerinde
Instagram profil ızgarası (3:4 orta kesim) ve platform arayüzünün kapattığı alanlar gösterilir.
"""
from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
from ortak import ANIMATOR, FPS, calistir, hikaye_dir, oku_json, yaz_json  # noqa: E402

FONT = "C:/Windows/Fonts/seguibl.ttf"  # Segoe UI Black
KONTUR = "#1d1714"
PLATFORMLAR = ("youtube", "instagram", "tiktok")
# platform arayüzünün kapağı/videoyu kapattığı yaklaşık alanlar (oran): yazı buralara konmaz
ARAYUZ = {
    "youtube": [(0, 0.80, 1, 1), (0.86, 0.45, 1, 0.80)],
    "instagram": [(0, 0.82, 1, 1), (0.86, 0.50, 1, 0.82)],
    "tiktok": [(0, 0.78, 1, 1), (0.84, 0.38, 1, 0.78)],
}


def tr_buyuk(s: str) -> str:
    return s.replace("i", "İ").replace("ı", "I").upper()


def kare_cek(slug: str, saniye: float, hedef: Path, olcek: float = 1.0):
    """Videodan altyazısız bir kare (Remotion still)."""
    d = hikaye_dir(slug)
    kp = oku_json(d / "07_props.json")
    kp["bolum"].setdefault("altyazi", {})["kapali"] = True
    props = d / "yayin" / "kapak_props.json"
    props.parent.mkdir(parents=True, exist_ok=True)
    yaz_json(props, kp)
    npx = shutil.which("npx.cmd") or shutil.which("npx") or "npx"
    ek = [f"--scale={olcek}"] if olcek != 1.0 else []
    calistir([npx, "remotion", "still", "src/index.ts", "Hikaye", hedef, f"--props={props}", f"--frame={int(round(saniye * FPS))}", *ek], cwd=ANIMATOR)


def adaylar(slug: str, saniyeler: list[float]):
    d = hikaye_dir(slug)
    gecici = d / "yayin" / "_aday"
    gecici.mkdir(parents=True, exist_ok=True)
    resimler = []
    for s in saniyeler:
        p = gecici / f"aday_{s:06.2f}.png"
        kare_cek(slug, s, p, olcek=0.25)
        resimler.append((s, Image.open(p).convert("RGB")))
    w, h = resimler[0][1].size
    sutun = min(4, len(resimler))
    satir = (len(resimler) + sutun - 1) // sutun
    sayfa = Image.new("RGB", (sutun * (w + 10) + 10, satir * (h + 50) + 10), "#222")
    dr = ImageDraw.Draw(sayfa)
    yazi = ImageFont.truetype(FONT, 28)
    for i, (s, im) in enumerate(resimler):
        x, y = 10 + (i % sutun) * (w + 10), 10 + (i // sutun) * (h + 50)
        sayfa.paste(im, (x, y + 40))
        dr.text((x, y + 4), f"{i + 1}) {s:.2f} sn", font=yazi, fill="#FFD60A")
    cikti = d / "yayin" / "kapak_adaylar.png"
    sayfa.save(cikti)
    shutil.rmtree(gecici, ignore_errors=True)
    print(f"OK: {cikti} ({len(resimler)} aday)")


def yakinlastir(im: Image.Image, olcek: float, odak):
    """Yakınlaştırılmış resim + orijinal kare oranını yeni kareye çeviren fonksiyon."""
    if olcek <= 1.0:
        return im, (lambda x, y: (x, y))
    W, H = im.size
    w, h = W / olcek, H / olcek
    cx, cy = odak[0] * W, odak[1] * H
    x0 = min(max(0, cx - w / 2), W - w)
    y0 = min(max(0, cy - h / 2), H - h)
    cevir = lambda x, y: ((x * W - x0) / w, (y * H - y0) / h)  # noqa: E731
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W, H), Image.LANCZOS), cevir


def karart(im: Image.Image, guc: float) -> Image.Image:
    if guc <= 0:
        return im
    W, H = im.size
    maske = Image.new("L", (W, H), 0)
    ImageDraw.Draw(maske).ellipse((-W * 0.25, -H * 0.1, W * 1.25, H * 1.1), fill=255)
    maske = maske.filter(ImageFilter.GaussianBlur(W * 0.12))
    koyu = Image.new("RGB", (W, H), "#000")
    return Image.composite(im, Image.blend(im, koyu, min(0.6, guc)), maske)


def yazi_ciz(im: Image.Image, y: dict):
    satirlar = [tr_buyuk(s) for s in y.get("satirlar", []) if s.strip()]
    if not satirlar:
        return
    W, H = im.size
    dr = ImageDraw.Draw(im)
    vurgu = set(y.get("vurgu", []))
    boyut = int(150 * float(y.get("boyut", 1.0)))
    kontur = max(8, boyut // 10)
    fontlar = []
    for s in satirlar:  # her satır genişliğe sığsın
        f = ImageFont.truetype(FONT, boyut)
        gen = dr.textbbox((0, 0), s, font=f, stroke_width=kontur)[2]
        if gen > W * 0.9:
            f = ImageFont.truetype(FONT, int(boyut * W * 0.9 / gen))
        fontlar.append(f)
    yukseklik = [dr.textbbox((0, 0), s, font=f, stroke_width=kontur)[3] for s, f in zip(satirlar, fontlar)]
    toplam = sum(yukseklik) + 10 * (len(satirlar) - 1)
    konum = y.get("konum", "ust")
    ust = {"ust": 0.10, "orta": 0.42, "alt": 0.62}.get(konum, 0.10) * H if isinstance(konum, str) else float(konum) * H
    if y.get("serit", True):  # yazının arkasında yarı saydam şerit: kalabalık arka planda okunur
        serit = Image.new("RGBA", (W, int(toplam + 70)), (20, 16, 14, 150))
        im.paste(serit, (0, int(ust - 35)), serit)
        dr = ImageDraw.Draw(im)
    yy = ust
    for i, (s, f, h) in enumerate(zip(satirlar, fontlar, yukseklik)):
        gen = dr.textbbox((0, 0), s, font=f, stroke_width=kontur)[2]
        renk = y.get("vurguRenk", "#FFD60A") if i in vurgu else y.get("renk", "#FFFFFF")
        dr.text(((W - gen) / 2, yy), s, font=f, fill=renk, stroke_width=kontur, stroke_fill=KONTUR)
        yy += h + 10


def isaret_ciz(im: Image.Image, isaretler: list[dict]):
    W, H = im.size
    dr = ImageDraw.Draw(im)
    kirmizi = "#FF3B30"
    for s in isaretler:
        t = s.get("tip")
        if t == "daire":
            x, y, r = s["x"] * W, s["y"] * H, s.get("r", 0.08) * W
            for k, renk in ((22, "#FFFFFF"), (14, kirmizi)):
                dr.ellipse((x - r, y - r, x + r, y + r), outline=renk, width=k)
        elif t == "ok":
            x1, y1, x2, y2 = s["x1"] * W, s["y1"] * H, s["x2"] * W, s["y2"] * H
            for k, renk in ((34, "#FFFFFF"), (22, kirmizi)):
                dr.line((x1, y1, x2, y2), fill=renk, width=k)
            import math

            a = math.atan2(y2 - y1, x2 - x1)
            u = 70
            uc = [(x2 + 18 * math.cos(a), y2 + 18 * math.sin(a)),
                  (x2 - u * math.cos(a - 0.5), y2 - u * math.sin(a - 0.5)),
                  (x2 - u * math.cos(a + 0.5), y2 - u * math.sin(a + 0.5))]
            dr.polygon(uc, fill=kirmizi, outline="#FFFFFF", width=6)
        elif t in ("soru", "unlem"):
            f = ImageFont.truetype(FONT, int(220 * s.get("boyut", 1.0)))
            dr.text((s["x"] * W, s["y"] * H), "?" if t == "soru" else "!", font=f, fill=s.get("renk", "#FFD60A"),
                    stroke_width=16, stroke_fill=KONTUR, anchor="mm")


def kontrol_ciz(kapak: Image.Image, platform: str) -> Image.Image:
    """Arayüzün kapattığı alanlar (kırmızı) ve IG ızgara kesimi (yeşil çerçeve)."""
    im = kapak.copy().convert("RGBA")
    W, H = im.size
    kat = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(kat)
    for x0, y0, x1, y1 in ARAYUZ[platform]:
        dr.rectangle((x0 * W, y0 * H, x1 * W, y1 * H), fill=(255, 0, 0, 70))
    if platform == "instagram":
        h = W * 4 / 3  # profil ızgarası 3:4
        dr.rectangle((0, (H - h) / 2, W - 1, (H + h) / 2), outline=(0, 255, 0, 255), width=8)
    return Image.alpha_composite(im, kat).convert("RGB").resize((W // 2, H // 2))


def ciz(slug: str, platform: str):
    yd = hikaye_dir(slug) / "yayin" / platform
    t = oku_json(yd / "kapak.json", None)
    if not t:
        sys.exit(f"HATA: tasarım yok: {yd / 'kapak.json'}")
    ham = yd / "kapak_ham.png"
    kare_cek(slug, float(t["saniye"]), ham)
    im = Image.open(ham).convert("RGB")
    yk = t.get("yakinlastir") or {}
    olcek = max(1.0, float(yk.get("olcek", 1.0)))
    im, cevir = yakinlastir(im, olcek, yk.get("odak", [0.5, 0.5]))
    im = karart(im, float(t.get("karartma", 0.0)))
    # işaret koordinatları ORİJİNAL karenin (aday sayfasındaki) oranıdır; yakınlaştırmaya göre çevrilir
    isaretler = []
    for i in t.get("isaretler", []):
        i = dict(i)
        for kx, ky in (("x", "y"), ("x1", "y1"), ("x2", "y2")):
            if kx in i:
                i[kx], i[ky] = cevir(i[kx], i[ky])
        if "r" in i:
            i["r"] *= olcek
        isaretler.append(i)
    yazi_ciz(im, t.get("yazi", {}))
    isaret_ciz(im, isaretler)  # işaretler şeridin üstünde kalsın
    im.save(yd / "kapak.png")
    kontrol_ciz(im, platform).save(yd / "kapak_kontrol.png")
    ham.unlink(missing_ok=True)
    print(f"OK: {yd / 'kapak.png'}  (kontrol: {yd / 'kapak_kontrol.png'})")


if __name__ == "__main__":
    for akis in (sys.stdout, sys.stderr):
        akis.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("platform", nargs="?", choices=PLATFORMLAR)
    ap.add_argument("--adaylar")
    a = ap.parse_args()
    if a.adaylar:
        adaylar(a.slug, [float(s) for s in a.adaylar.split(",")])
    elif a.platform:
        ciz(a.slug, a.platform)
    else:
        sys.exit(__doc__)
