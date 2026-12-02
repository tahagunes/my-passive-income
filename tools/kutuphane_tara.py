"""kutuphane/sfx ve kutuphane/muzik klasörlerine elle eklenen (ör. Pixabay'den indirilen) dosyaları kataloğa ekler.

Kullanım: python tools/kutuphane_tara.py
Yeni kayıtların açıklama/etiketleri dosya adından tahmin edilir; efektçi ajan sonra düzeltebilir.
"""
from ortak import KUTUPHANE, oku_json, ses_suresi, yaz_json

UZANTI = {".wav", ".mp3", ".ogg", ".m4a", ".flac"}
katalog = oku_json(KUTUPHANE / "katalog.json", {"sfx": [], "muzik": []})
yeni = 0
for tur in ("sfx", "muzik"):
    (KUTUPHANE / tur).mkdir(parents=True, exist_ok=True)
    mevcut = {e["dosya"] for e in katalog[tur]}
    for p in sorted((KUTUPHANE / tur).iterdir()):
        if p.suffix.lower() not in UZANTI:
            continue
        rel = f"{tur}/{p.name}"
        if rel in mevcut:
            continue
        ad = p.stem.replace("-", " ").replace("_", " ")
        katalog[tur].append({"dosya": rel, "aciklama": ad, "etiketler": ad.lower().split()[:5], "sure": round(ses_suresi(p), 2), "kaynak": "elle"})
        yeni += 1
yaz_json(KUTUPHANE / "katalog.json", katalog)
print(f"OK: {yeni} yeni dosya kataloğa eklendi")
