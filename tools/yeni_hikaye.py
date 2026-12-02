"""Yeni hikaye klasörü oluşturur.

Kullanım: python tools/yeni_hikaye.py <slug> "konu / kaba olay"
"""
import sys

from ortak import HIKAYELER, durum

if len(sys.argv) < 3:
    sys.exit(__doc__)
slug, konu = sys.argv[1], " ".join(sys.argv[2:])
d = HIKAYELER / slug
if d.exists():
    sys.exit(f"HATA: {d} zaten var")
(d / "02_ses").mkdir(parents=True)
(d / "cikti").mkdir()
(d / "00_konu.md").write_text(f"# Konu\n\n{konu}\n", encoding="utf-8")
durum(slug, "orkestra", "calisiyor", "hikaye oluşturuldu")
print(f"OK: {d}")
