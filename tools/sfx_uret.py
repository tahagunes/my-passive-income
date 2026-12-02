"""Başlangıç ses efekti kütüphanesini matematiksel olarak üretir (tamamen ücretsiz, lisans derdi yok).

Kullanım: python tools/sfx_uret.py
Çıktı:    kutuphane/sfx/*.wav  ve  kutuphane/katalog.json (mevcut elle eklenmiş kayıtlar korunur)
"""
import wave

import numpy as np

from ortak import KUTUPHANE, oku_json, yaz_json

SR = 44100
rng = np.random.default_rng(7)


def t(sure):
    return np.linspace(0, sure, int(SR * sure), endpoint=False)


def zarf(n, atak=0.01, birak=0.2):
    e = np.ones(n)
    a = max(1, int(SR * atak))
    r = max(1, int(SR * birak))
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    return e


def sweep(f0, f1, sure, dalga="sin"):
    tt = t(sure)
    f = np.geomspace(f0, f1, len(tt))
    faz = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(faz) if dalga == "sin" else np.sign(np.sin(faz)) * 0.5


def gurultu(sure):
    return rng.uniform(-1, 1, int(SR * sure))


def alcak_gecir(x, a=0.05):
    y = np.zeros_like(x)
    for i in range(1, len(x)):
        y[i] = y[i - 1] + a * (x[i] - y[i - 1])
    return y


def nota(f, sure, harmonik=(1, 0.5, 0.25), azalma=6):
    tt = t(sure)
    x = sum(g * np.sin(2 * np.pi * f * (i + 1) * tt) for i, g in enumerate(harmonik))
    return x * np.exp(-tt * azalma)


S = {}
S["pop"] = (sweep(300, 1200, 0.08) * zarf(int(SR * 0.08), 0.002, 0.05), "Baloncuk/pop: bir şey belirince", ["pop", "belirme", "komik"])
S["whoosh"] = (alcak_gecir(gurultu(0.45), 0.08) * np.sin(np.linspace(0, np.pi, int(SR * 0.45))) * 3, "Hızlı geçiş/rüzgâr", ["gecis", "hareket", "hizli"])
tt = t(0.6)
S["boing"] = (np.sin(2 * np.pi * np.cumsum(180 + 120 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4)) / SR) * np.exp(-tt * 5), "Yay/zıplama", ["zipla", "komik", "yay"])
S["ding"] = (nota(1320, 1.2, (1, 0.3, 0.15), 3), "Ding: fikir/doğru cevap", ["fikir", "dogru", "zil"])
S["tik"] = (gurultu(0.03) * zarf(int(SR * 0.03), 0.001, 0.025), "Tık/klik", ["klik", "tik", "ui"])
tt = t(0.4)
S["dusus"] = (np.sin(2 * np.pi * np.cumsum(np.geomspace(140, 40, len(tt))) / SR) * np.exp(-tt * 9) + alcak_gecir(gurultu(0.4), 0.03) * np.exp(-tt * 14) * 2, "Düşme/güm", ["dusme", "darbe", "gum"])
S["sasirma"] = (sweep(250, 900, 0.5) * zarf(int(SR * 0.5), 0.02, 0.15) * 0.8, "Şaşırma (yükselen)", ["sasirma", "soru", "yukselen"])
uz = np.concatenate([sweep(392, 370, 0.35, "kare"), sweep(370, 349, 0.35, "kare"), sweep(349, 330, 0.35, "kare"), sweep(330, 290, 0.9, "kare") * np.linspace(1, 0, int(SR * 0.9))])
S["uzgun_trombon"] = (alcak_gecir(uz, 0.15) * 1.6, "Wah-wah-wah başarısızlık", ["basarisiz", "uzgun", "komik"])
S["sihir"] = (np.concatenate([nota(f, 0.12, (1, 0.4), 10) for f in [1047, 1319, 1568, 2093, 2637, 3136]]), "Sihir/parıltı", ["sihir", "parilti", "belirme"])
tt = t(0.9)
kalp = np.zeros_like(tt)
for b in (0.0, 0.18):
    i = int(b * SR)
    n = int(0.12 * SR)
    kalp[i:i + n] += np.sin(2 * np.pi * 55 * t(0.12)) * np.exp(-t(0.12) * 25)
S["kalp_atisi"] = (kalp * 1.5, "Kalp atışı/gerilim", ["gerilim", "kalp", "korku"])
S["dramatik"] = (sum(nota(f, 1.8, (1, 0.6, 0.4, 0.3), 1.6) for f in [110, 131, 156]) * 0.5, "Dramatik vuruş (dun-dun)", ["dramatik", "gerilim", "ifsa"])
tt = t(0.7)
S["kayma"] = (np.sin(2 * np.pi * np.cumsum(np.geomspace(1200, 200, len(tt))) / SR) * zarf(len(tt), 0.01, 0.2), "Kayıp düşme/iniş (alçalan)", ["dusme", "alcalan", "komik"])
alkis = np.zeros(int(SR * 1.5))
for _ in range(60):
    i = rng.integers(0, len(alkis) - 2000)
    alkis[i:i + 2000] += gurultu(2000 / SR) * np.exp(-np.arange(2000) / 200)
S["alkis"] = (alkis * 0.6, "Alkış", ["alkis", "kutlama", "basari"])
tik_tak = np.zeros(int(SR * 2))
for k in range(4):
    i = int(k * 0.5 * SR)
    tik_tak[i:i + 1500] += nota(2000 if k % 2 == 0 else 1500, 1500 / SR, (1,), 80)
S["saat"] = (tik_tak, "Saat tik-tak / bekleme", ["saat", "bekleme", "zaman"])

(KUTUPHANE / "sfx").mkdir(parents=True, exist_ok=True)
katalog = oku_json(KUTUPHANE / "katalog.json", {"sfx": [], "muzik": []})
mevcut = {e["dosya"]: e for e in katalog["sfx"]}
for ad, (x, aciklama, etiket) in S.items():
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.85
    yol = KUTUPHANE / "sfx" / f"{ad}.wav"
    with wave.open(str(yol), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    mevcut[f"sfx/{ad}.wav"] = {"dosya": f"sfx/{ad}.wav", "aciklama": aciklama, "etiketler": etiket, "sure": round(len(x) / SR, 2), "kaynak": "uretildi"}
katalog["sfx"] = sorted(mevcut.values(), key=lambda e: e["dosya"])
yaz_json(KUTUPHANE / "katalog.json", katalog)
print(f"OK: {len(S)} efekt üretildi -> {KUTUPHANE / 'sfx'}")
