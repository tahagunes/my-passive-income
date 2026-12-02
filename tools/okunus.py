"""Yazılı metni seslendirme (TTS) için OKUNUŞ biçimine çevirir.

Kural: senaryo ve altyazı yazıldığı gibi kalır ("147 lira", "Nike"); TTS'e okunuşu gider
("yüz kırk yedi lira", "nayk"). Hizalayıcı da iki tarafı bu biçime çevirip eşler, zamanları
yazılı kelimelere geri taşır.

Okunuş sözlüğü (marka/yabancı ad -> okunuş), büyük/küçük harf duyarsız:
  kutuphane/okunus.json              genel (tüm hikayeler)
  hikayeler/<slug>/01_okunus.json    hikayeye özel (senarist yazar; genelden önceliklidir)
Biçim: {"Nike": "nayk", "McDonald's": "mekdonılds", "iPhone": "ayfon"}

Komut satırı: python tools/okunus.py <slug>   → her satırın TTS'e gidecek hali
              python tools/okunus.py --metin "147'de Nike aldım"
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from ortak import KOK, hikaye_dir, normallestir, oku_json, tr_kucuk  # noqa: E402

BIRLER = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
ONLAR = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]
BUYUK = [(10**12, "trilyon"), (10**9, "milyar"), (10**6, "milyon"), (1000, "bin")]


def _yuzler(n: int) -> list[str]:
    s = []
    y, n = divmod(n, 100)
    if y:
        s += ([] if y == 1 else [BIRLER[y]]) + ["yüz"]
    o, b = divmod(n, 10)
    return s + [w for w in (ONLAR[o], BIRLER[b]) if w]


def sayi_oku(n: int) -> str:
    """147 -> 'yüz kırk yedi', 1000 -> 'bin', 2026 -> 'iki bin yirmi altı'."""
    if n == 0:
        return "sıfır"
    if n < 0:
        return "eksi " + sayi_oku(-n)
    s = []
    for deger, ad in BUYUK:
        k, n = divmod(n, deger)
        if k:
            s += ([] if (k == 1 and ad == "bin") else _yuzler(k) if k < 1000 else sayi_oku(k).split()) + [ad]
    return " ".join(s + _yuzler(n))


# 1.500 / 3,5 / 14:30 / %50 / 50% ; ardından isteğe bağlı 'ek ("147'de")
SAYI_RE = re.compile(r"^(%?)(\d{1,3}(?:\.\d{3})+|\d+)(?:([,:])(\d+))?(%?)(?:['’]?([a-zçğıöşüâîû]+))?$", re.I)


def _sayi_cevir(cekirdek: str) -> str | None:
    m = SAYI_RE.match(cekirdek)
    if not m:
        return None
    yuzde_on, tam, ayrac, kesir, yuzde_son, ek = m.groups()
    s = sayi_oku(int(tam.replace(".", "")))
    if ayrac == ",":
        s += " virgül " + (" ".join(BIRLER[int(c)] or "sıfır" for c in kesir) if kesir.startswith("0") else sayi_oku(int(kesir)))
    elif ayrac == ":":
        s += " " + ("sıfır " + BIRLER[int(kesir)] if kesir.startswith("0") and kesir != "00" else "" if kesir == "00" else sayi_oku(int(kesir)))
        s = s.strip()
    if yuzde_on or yuzde_son:
        s = "yüzde " + s
    return s + (ek or "")


def sozluk(slug: str | None = None) -> dict[str, str]:
    """anahtar: normallestirilmiş yazım dizisi (boşlukla) -> okunuş."""
    kaynaklar = [oku_json(KOK / "kutuphane" / "okunus.json", {})]
    if slug:
        kaynaklar.append(oku_json(hikaye_dir(slug) / "01_okunus.json", {}))
    s = {}
    for k in kaynaklar:
        for yazim, okunus in k.items():
            if not yazim.startswith("_"):
                s[" ".join(normallestir(p) for p in yazim.split())] = okunus
    return s


_KENAR = re.compile(r"^([^\w%]*)(.*?)([^\w%']*)$")


def tokenlar(metin: str, slug: str | None = None, sz: dict | None = None) -> list[tuple[str, str]]:
    """Boşlukla ayrılmış her yazılı token için (yazılı, okunuş) çiftleri. Çok kelimeli
    sözlük girdilerinde ilk tokene tüm okunuş, sonrakilere '' verilir."""
    sz = sozluk(slug) if sz is None else sz
    en_uzun = max((k.count(" ") + 1 for k in sz), default=1)
    ham = metin.split()
    cikti, i = [], 0
    while i < len(ham):
        bulundu = False
        for n in range(min(en_uzun, len(ham) - i), 0, -1):
            parca = ham[i:i + n]
            on, _, _ = _KENAR.match(parca[0]).groups()
            _, son_cek, son = _KENAR.match(parca[-1]).groups()
            ek = ""
            ilk = [_KENAR.match(p).group(2) for p in parca]
            m = re.match(r"^(.*?)['’](\w+)$", ilk[-1])
            if m and " ".join(normallestir(p) for p in ilk[:-1] + [m.group(1)]) in sz:
                ilk[-1], ek = m.group(1), m.group(2)
            anahtar = " ".join(normallestir(p) for p in ilk)
            if anahtar in sz:
                cikti.append((parca[0], on + sz[anahtar] + ek + (son if n == 1 else "")))
                for j, p in enumerate(parca[1:], 1):
                    cikti.append((p, son if j == n - 1 else ""))
                i += n
                bulundu = True
                break
        if bulundu:
            continue
        on, cek, son = _KENAR.match(ham[i]).groups()
        sayi = _sayi_cevir(cek)
        cikti.append((ham[i], on + sayi + son if sayi else ham[i]))
        i += 1
    return cikti


def okunus(metin: str, slug: str | None = None, sz: dict | None = None) -> str:
    """TTS'e gidecek metin."""
    s = " ".join(o for _, o in tokenlar(metin, slug, sz) if o)
    # cümle rakamla başlıyorsa okunuş da büyük harfle başlasın ("50 yıl" -> "Elli yıl")
    if s and metin.lstrip()[:1].isdigit():
        s = (s[0].replace("i", "İ").upper() if s[0] == "i" else s[0].upper()) + s[1:]
    return s


def cumleler(metin: str) -> list[str]:
    """Metni cümlelere böler (. ! ? … sonrası). Tek cümleyse kendisi."""
    parca = [c.strip() for c in re.split(r"(?<=[.!?…])\s+", metin.strip()) if c.strip()]
    return parca or [metin]


if __name__ == "__main__":
    for akis in (sys.stdout,):
        akis.reconfigure(encoding="utf-8")
    if len(sys.argv) >= 3 and sys.argv[1] == "--metin":
        print(okunus(" ".join(sys.argv[2:])))
    elif len(sys.argv) == 2:
        from ortak import senaryo_satirlari

        sz = sozluk(sys.argv[1])
        for s in senaryo_satirlari(sys.argv[1]):
            for c in cumleler(s["metin"]):
                o = okunus(c, sz=sz)
                print(f"{s['konusan']}: {o}" + ("" if o == c else f"    (yazılı: {c})"))
    else:
        sys.exit(__doc__)
