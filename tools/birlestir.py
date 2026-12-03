"""Tüm ajan çıktılarını tek bir bölüm dosyasında birleştirir, doğrular ve dosyaları Remotion'a kopyalar.

Kullanım: python tools/birlestir.py <slug>
Girdi: 03_zamanlama.json, 03_agiz.json, 04_karakterler.json, 05_storyboard.json, 06_efektler.json (opsiyonel)
Çıktı: 07_bolum.json (+ animator/public/ altına ses ve kullanılan efektler)
"""
import shutil
import sys

from ortak import ANIMATOR, FPS, KUTUPHANE, durum, hikaye_dir, oku_json, yaz_json

if len(sys.argv) < 2:
    sys.exit(__doc__)
slug = sys.argv[1]
d = hikaye_dir(slug)
durum(slug, "montajci", "calisiyor", "birleştiriliyor")

zam = oku_json(d / "03_zamanlama.json")
agiz = oku_json(d / "03_agiz.json")
kar = oku_json(d / "04_karakterler.json")["karakterler"]
sb = oku_json(d / "05_storyboard.json")
ef = oku_json(d / "06_efektler.json", {"efektler": [], "muzik": None})

hatalar, uyarilar = [], []
sure = float(zam["sure"])

# konuşanlar karakter listesinde olmalı
for s in zam["satirlar"]:
    if s["konusan"] not in kar:
        hatalar.append(f"senaryodaki konuşan '{s['konusan']}' 04_karakterler.json'da yok")

sahneler = sorted(sb["sahneler"], key=lambda s: s["bas"])
if not sahneler:
    hatalar.append("storyboard'da sahne yok")
else:
    if sahneler[0]["bas"] > 0.01:
        uyarilar.append(f"ilk sahne {sahneler[0]['bas']} sn'de başlıyor; 0'a çekildi")
        sahneler[0]["bas"] = 0
    for a_, b_ in zip(sahneler, sahneler[1:]):
        if abs(a_["bit"] - b_["bas"]) > 0.05:
            uyarilar.append(f"{a_['id']} bitişi ({a_['bit']}) ile {b_['id']} başlangıcı ({b_['bas']}) arasında boşluk/çakışma; düzeltildi")
            a_["bit"] = b_["bas"]
    if abs(sahneler[-1]["bit"] - sure) > 0.05:
        uyarilar.append(f"son sahne bitişi {sahneler[-1]['bit']} -> ses süresi {sure} olarak ayarlandı")
        sahneler[-1]["bit"] = sure
    for s in sahneler:
        for o in s.get("oyuncular", []):
            if o["id"] not in kar:
                hatalar.append(f"sahne {s['id']}: oyuncu '{o['id']}' karakterlerde yok")

# dosyaları kopyala
pub = ANIMATOR / "public"
hedef = pub / "hikayeler" / slug
hedef.mkdir(parents=True, exist_ok=True)
ses_kaynak = d / "02_ses" / "ses.wav"
if not ses_kaynak.exists():
    hatalar.append("02_ses/ses.wav yok (önce hizala.py çalışmalı)")
else:
    shutil.copy2(ses_kaynak, hedef / "ses.wav")


def kutuphane_kopyala(rel: str) -> str | None:
    kaynak = KUTUPHANE / rel
    if not kaynak.exists():
        hatalar.append(f"kütüphanede dosya yok: {rel}")
        return None
    h = pub / "kutuphane" / rel
    h.parent.mkdir(parents=True, exist_ok=True)
    if not h.exists() or h.stat().st_size != kaynak.stat().st_size:
        shutil.copy2(kaynak, h)
    return f"kutuphane/{rel}"


efektler = []
for e in ef.get("efektler", []):
    yol = kutuphane_kopyala(e["dosya"])
    if yol:
        ek = {"bit": float(e["bit"])} if e.get("bit") is not None else {}
        efektler.append({"dosya": yol, "t": float(e["t"]), "ses": float(e.get("ses", 0.7)), **ek})
muzik = None
if ef.get("muzik"):
    yol = kutuphane_kopyala(ef["muzik"]["dosya"])
    if yol:
        muzik = {"dosya": yol, "ses": float(ef["muzik"].get("ses", 0.12))}

for u in uyarilar:
    print("UYARI:", u)
if hatalar:
    for h in hatalar:
        print("HATA:", h)
    durum(slug, "montajci", "hata", hatalar[0])
    sys.exit(1)

bolum = {
    "slug": slug,
    "fps": FPS,
    "genislik": 1080,
    "yukseklik": 1920,
    "sure": sure,
    "sesDosyasi": f"hikayeler/{slug}/ses.wav",
    "muzik": muzik,
    "karakterler": kar,
    "sahneler": sahneler,
    "yazilar": sb.get("yazilar", []),
    "satirlar": zam["satirlar"],
    "agiz": agiz["acik"],
    "efektler": efektler,
    "altyazi": sb.get("altyazi", {}),
}
yaz_json(d / "07_bolum.json", bolum)
yaz_json(d / "07_props.json", {"bolum": bolum})
durum(slug, "montajci", "calisiyor", "birleştirildi")
print(f"OK: {d / '07_bolum.json'}  ({len(sahneler)} sahne, {len(efektler)} efekt, {sure:.1f} sn)")
