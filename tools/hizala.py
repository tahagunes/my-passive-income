"""Ses kaydını senaryoyla kelime kelime hizalar + ağız aç/kapa verisini çıkarır.

Kullanım: python tools/hizala.py <slug> [--model small|medium]

Girdi:  hikayeler/<slug>/02_ses/kayit.(wav|mp3|m4a|ogg|webm|flac) ve 01_senaryo.md
Çıktı:  02_ses/ses.wav          (videoda kullanılacak normalize ses)
        03_zamanlama.json       (satır + kelime zamanları, senaryodaki yazımla)
        03_agiz.json            (30 fps kare başına ağız açık/kapalı)
        03_whisper.json         (ham transkript, kontrol için)
"""
import argparse
import difflib
import sys
import wave

import numpy as np

from ortak import FFMPEG, FPS, calistir, durum, hikaye_dir, normallestir, oku_json, senaryo_satirlari, yaz_json

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("--model", default="small")
a = ap.parse_args()
d = hikaye_dir(a.slug)
durum(a.slug, "hizalayici", "calisiyor", "ses hazırlanıyor")

# ---- 1) kaydı bul ve normalize et ----
kayitlar = [p for p in (d / "02_ses").glob("kayit.*") if p.suffix.lower() in {".wav", ".mp3", ".m4a", ".ogg", ".webm", ".flac", ".aac"}]
if not kayitlar:
    durum(a.slug, "hizalayici", "hata", "kayıt yok")
    sys.exit("HATA: 02_ses/kayit.* bulunamadı")
kayit = kayitlar[0]
ses_wav = d / "02_ses" / "ses.wav"
calistir([FFMPEG, "-y", "-i", kayit, "-ac", "1", "-ar", "44100", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "pcm_s16le", ses_wav])

with wave.open(str(ses_wav), "rb") as w:
    sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
sure = len(x) / sr

satirlar = senaryo_satirlari(a.slug)

# ---- 2) kelime zamanları: ElevenLabs verdiyse onu kullan, yoksa whisper ----
el_p = d / "02_ses" / "elevenlabs.json"
el = oku_json(el_p) if el_p.exists() and kayit.name == "kayit.wav" else None
if el and [s["metin"] for s in el["satirlar"]] != [s["metin"] for s in satirlar]:
    print("UYARI: senaryo ElevenLabs sesinden sonra değişmiş; whisper ile hizalanacak. (Yeni ses için elevenlabs_ses.py tekrar çalıştır.)")
    el = None
if el:
    durum(a.slug, "hizalayici", "calisiyor", "ElevenLabs zamanları kullanılıyor")
    wk = [k for s in el["satirlar"] for k in s["kelimeler"]]
else:
    durum(a.slug, "hizalayici", "calisiyor", f"whisper ({a.model}) çalışıyor")
    from faster_whisper import WhisperModel  # noqa: E402

    ipucu = " ".join(s["metin"] for s in satirlar)[:800]
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segs, _ = model.transcribe(str(ses_wav), language="tr", word_timestamps=True, initial_prompt=ipucu, vad_filter=True)
    wk = []
    for s in segs:
        for w in s.words or []:
            wk.append({"k": w.word.strip(), "bas": float(w.start), "bit": float(w.end)})
yaz_json(d / "03_whisper.json", {"kaynak": "elevenlabs" if el else "whisper", "kelimeler": wk})

# ---- 3) senaryo kelimelerini whisper kelimeleriyle eşle ----
sk = []  # senaryo kelimeleri
for si, s in enumerate(satirlar):
    for k in s["metin"].split():
        if normallestir(k):
            sk.append({"k": k, "satir": si, "bas": None, "bit": None})
        elif sk and sk[-1]["satir"] == si:
            sk[-1]["k"] += " " + k  # tek başına noktalama vb. önceki kelimeye eklenir

A = [normallestir(k["k"]) for k in sk]
B = [normallestir(k["k"]) for k in wk]
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
eslesen = 0
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == "equal":
        for o in range(i2 - i1):
            sk[i1 + o]["bas"] = wk[j1 + o]["bas"]
            sk[i1 + o]["bit"] = wk[j1 + o]["bit"]
            eslesen += 1
    elif op == "replace" and j2 > j1:
        # farklı yazılmış ama aynı bölge: whisper aralığını senaryo kelimelerine harf uzunluğuna göre dağıt
        t0, t1 = wk[j1]["bas"], wk[j2 - 1]["bit"]
        uz = [max(1, len(A[i])) for i in range(i1, i2)]
        top = sum(uz)
        t = t0
        for n, i in enumerate(range(i1, i2)):
            dt = (t1 - t0) * uz[n] / top
            sk[i]["bas"], sk[i]["bit"] = t, t + dt
            t += dt

# eşleşmeyenleri komşulardan enterpole et
bilinen = [i for i, k in enumerate(sk) if k["bas"] is not None]
if not bilinen:
    durum(a.slug, "hizalayici", "hata", "hiç kelime eşleşmedi")
    sys.exit("HATA: senaryo ile ses hiç eşleşmedi. Doğru kayıt mı?")
i = 0
while i < len(sk):
    if sk[i]["bas"] is None:
        j = i
        while j < len(sk) and sk[j]["bas"] is None:
            j += 1
        t0 = sk[i - 1]["bit"] if i > 0 else 0.0
        t1 = sk[j]["bas"] if j < len(sk) else sure
        uz = [max(1, len(A[n])) for n in range(i, j)]
        top = sum(uz)
        t = t0
        for n in range(i, j):
            dt = (t1 - t0) * uz[n - i] / top
            sk[n]["bas"], sk[n]["bit"] = t, t + dt
            t += dt
        i = j
    else:
        i += 1

cikti_satir = []
for si, s in enumerate(satirlar):
    ks = [k for k in sk if k["satir"] == si]
    cikti_satir.append(
        {
            "konusan": s["konusan"],
            "metin": s["metin"],
            "bas": round(ks[0]["bas"], 3) if ks else 0,
            "bit": round(ks[-1]["bit"], 3) if ks else 0,
            "kelimeler": [{"k": k["k"], "bas": round(k["bas"], 3), "bit": round(k["bit"], 3)} for k in ks],
        }
    )
oran = eslesen / max(1, len(sk))
kaynak = "elevenlabs" if el else ("test-tts" if (d / "02_ses" / "test_sesi.txt").exists() else "kayit")
yaz_json(d / "03_zamanlama.json", {"sure": round(sure, 3), "kaynak": kaynak, "eslesmeOrani": round(oran, 3), "satirlar": cikti_satir})

# ---- 4) ağız aç/kapa (kare başına ses enerjisi) ----
n_kare = int(np.ceil(sure * FPS))
pencere = sr // FPS
rms = np.array([np.sqrt(np.mean(x[f * pencere:(f + 1) * pencere] ** 2) + 1e-12) for f in range(n_kare)])
konusma = rms[rms > np.percentile(rms, 30)]
esik_ac = max(0.02, np.percentile(konusma, 40) * 0.6) if len(konusma) else 0.05
esik_kapa = esik_ac * 0.7
acik = np.zeros(n_kare, dtype=int)
durum_ = 0
sayac = 0
for f in range(n_kare):
    if durum_ == 0 and rms[f] > esik_ac:
        durum_, sayac = 1, 0
    elif durum_ == 1 and (rms[f] < esik_kapa or sayac >= 5):
        durum_ = 0  # uzun sesli harflerde bile ara ara kapansın ki konuşuyor gibi görünsün
    sayac += 1 if durum_ else 0
    acik[f] = durum_
yaz_json(d / "03_agiz.json", {"fps": FPS, "acik": "".join(map(str, acik))})

msg = f"{len(sk)} kelime, eşleşme %{oran * 100:.0f}, süre {sure:.1f} sn"
durum(a.slug, "hizalayici", "bitti", msg)
print("OK:", msg)
if oran < 0.6:
    print("UYARI: eşleşme oranı düşük. Kayıt senaryodan farklı okunmuş olabilir; 03_whisper.json'a bak.")
