"""Platform yayın paketini hazırlar ve doğrular.

Kullanım: python tools/yayin_paketi.py <slug> <youtube|instagram|tiktok> [--kapak-saniye 12.4]
Kapak: yayin/<platform>/kapak.json (kapak-tasarimci) tools/kapak.py ile çizilir. kapak.json yoksa
--kapak-saniye ve metin.json'daki kapakYazisi ile basit bir kapak.json yazılır ve aynı çizerle çizilir.
Girdi:  yayin/<platform>/metin.json, cikti/<slug>.mp4
Çıktı:  yayin/<platform>/kapak.png, yayin/<platform>/paket.json
"""
import argparse
import sys
from pathlib import Path

from ortak import ayar, calistir, durum, hikaye_dir, oku_json, yaz_json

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

tasarim = oku_json(yd / "kapak.json") if (yd / "kapak.json").exists() else None
if not tasarim:  # kapak-tasarimci çalışmadıysa: basit tasarım (kare + kapakYazisi) aynı çizerle
    if a.kapak_saniye is None:
        print("HATA: yayin/<platform>/kapak.json yok ve --kapak-saniye verilmedi")
        sys.exit(1)
    yazi = (m.get("kapakYazisi") or "").strip()
    tasarim = {"saniye": a.kapak_saniye, "yazi": {"satirlar": [yazi] if yazi else [], "konum": "ust"}}
    yaz_json(yd / "kapak.json", tasarim)
calistir([sys.executable, str(Path(__file__).parent / "kapak.py"), a.slug, a.platform])
a.kapak_saniye = float(tasarim["saniye"])
kapak = yd / "kapak.png"

onceki = oku_json(yd / "paket.json", {}) or {}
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
    "gizlilik": {"youtube": ayar("YOUTUBE_GIZLILIK", "private"), "tiktok": ayar("TIKTOK_GIZLILIK", "SELF_ONLY")}
    .get(a.platform, "public"),
    # daha önce yayınlandıysa kaydı koru: paketi yenilemek aynı videoyu tekrar yayınlatmasın
    "yayin": onceki.get("yayin"),
    "durum": ("taslakta" if onceki["yayin"].get("gizlilik") == "taslak" else "yayinlandi") if onceki.get("yayin") else "hazir",
}
yaz_json(yd / "paket.json", paket)
print(f"OK: {yd / 'paket.json'}")
