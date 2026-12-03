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

from okunus import sozluk, tokenlar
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
    cb_p = d / "02_ses" / "chatterbox.json"
    cb = oku_json(cb_p) if cb_p.exists() and kayit.name == "kayit.wav" else None
    cb_uyar = bool(cb) and [s["metin"] for s in cb["satirlar"]] == [s["metin"] for s in satirlar]
    try:
        from faster_whisper import WhisperModel  # noqa: E402
    except ImportError as e:  # ör. Windows Akıllı Uygulama Denetimi ctranslate2 DLL'ini engelledi
        if not cb_uyar:
            durum(a.slug, "hizalayici", "hata", "whisper yüklenemedi")
            sys.exit(f"HATA: faster_whisper yüklenemedi ({e}). Whisper'sız yol yalnızca güncel chatterbox.json ile çalışır.")
        WhisperModel = None
        print(f"UYARI: whisper yüklenemedi ({e}); Chatterbox satır zamanları + sessizliklerle hizalanıyor.")
    wk = []
    if WhisperModel is None:
        # Satır sınırı Chatterbox'tan kesin; satır içinde cümleler sessizliklerden, kelimeler harf uzunluğundan.
        durum(a.slug, "hizalayici", "calisiyor", "chatterbox zamanlarıyla hizalanıyor (whisper yok)")
        sz0 = sozluk(a.slug)
        pen = int(sr * 0.01)
        en = np.array([np.sqrt(np.mean(x[i:i + pen] ** 2) + 1e-12) for i in range(0, len(x) - pen, pen)])
        esik = max(0.01, np.percentile(en, 60) * 0.12)
        for s in cb["satirlar"]:
            cumleler = [c for c in __import__("re").split(r"(?<=[.!?])\s+", s["metin"].strip()) if c]
            kel = [[normallestir(p) for _, o in tokenlar(c, sz=sz0) for p in o.split() if normallestir(p)] for c in cumleler]
            i0, i1 = int(s["bas"] / 0.01), int(s["bit"] / 0.01)
            ses_var = en[i0:i1] > esik
            bosluk, j = [], 0  # satır içi sessizlikler (≥0.15 sn): (uzunluk, orta)
            while j < len(ses_var):
                if not ses_var[j]:
                    k = j
                    while k < len(ses_var) and not ses_var[k]:
                        k += 1
                    if k - j >= 15 and j > 0 and k < len(ses_var):
                        bosluk.append((k - j, (i0 + j) * 0.01, (i0 + k) * 0.01))
                    j = k
                else:
                    j += 1
            sinir = sorted(sorted(bosluk, reverse=True)[:len(cumleler) - 1], key=lambda b: b[1])
            araliklar, t = [], s["bas"]
            for _, b0, b1 in sinir:
                araliklar.append((t, b0))
                t = b1
            araliklar.append((t, s["bit"]))
            if len(araliklar) != len(cumleler):  # cümle arası bulunamadı: tüm satırı tek parça say
                kel, araliklar = [[w for c in kel for w in c]], [(s["bas"], s["bit"])]
            for ws, (t0, t1) in zip(kel, araliklar):
                top = sum(max(1, len(w)) for w in ws) or 1
                t = t0
                for w in ws:
                    dt = (t1 - t0) * max(1, len(w)) / top
                    wk.append({"k": w, "bas": t, "bit": t + dt})
                    t += dt
    else:
        durum(a.slug, "hizalayici", "calisiyor", f"whisper ({a.model}) çalışıyor")
        model = WhisperModel(a.model, device="cpu", compute_type="int8")
    if WhisperModel is None:
        pass
    elif cb_uyar:
        # Satır sınırları biliniyor (Chatterbox): her satırı ayrı çöz. Uzun dosyada whisper
        # bağlamı kayıp uydurabiliyor; satır satır hem sağlam hem daha hassas.
        from faster_whisper.audio import decode_audio

        x16 = decode_audio(str(ses_wav), sampling_rate=16000)
        for s in cb["satirlar"]:
            b0 = max(0.0, s["bas"] - 0.1)
            parca = x16[int(b0 * 16000): int((s["bit"] + 0.1) * 16000)]
            segs, _ = model.transcribe(parca, language="tr", word_timestamps=True, initial_prompt=s["metin"])
            for g in segs:
                for w in g.words or []:
                    wk.append({"k": w.word.strip(), "bas": b0 + float(w.start), "bit": b0 + float(w.end)})
    else:
        ipucu = " ".join(s["metin"] for s in satirlar)[:800]
        segs, _ = model.transcribe(str(ses_wav), language="tr", word_timestamps=True, initial_prompt=ipucu, vad_filter=True)
        for g in segs:
            for w in g.words or []:
                wk.append({"k": w.word.strip(), "bas": float(w.start), "bit": float(w.end)})
yaz_json(d / "03_whisper.json", {"kaynak": "elevenlabs" if el else "whisper", "kelimeler": wk})

# ---- 3) senaryo kelimelerini whisper kelimeleriyle eşle ----
# İki taraf da OKUNUŞ biçiminde eşlenir ("147" ~ "yüz kırk yedi", "Nike" ~ "nayk");
# zamanlar sonra yazılı kelimelere geri taşınır (altyazı senaryodaki yazımla kalır).
sz = sozluk(a.slug)
sk = []  # senaryo kelimeleri (yazılı)
alt = []  # okunuş alt-kelimeleri: (normal biçim, sk indeksi)
for si, s in enumerate(satirlar):
    for yazili, ok in tokenlar(s["metin"], sz=sz):
        parcalar = [normallestir(p) for p in ok.split() if normallestir(p)]
        if normallestir(yazili) or parcalar:
            sk.append({"k": yazili, "satir": si, "bas": None, "bit": None})
            alt += [(p, len(sk) - 1) for p in parcalar]
        elif sk and sk[-1]["satir"] == si:
            sk[-1]["k"] += " " + yazili  # tek başına noktalama vb. önceki kelimeye eklenir

wk_alt = []  # whisper kelimeleri de okunuşa çevrilir ("147" yazdıysa)
for w in wk:
    ps = [normallestir(p) for _, o in tokenlar(w["k"], sz=sz) for p in o.split() if normallestir(p)] or [normallestir(w["k"])]
    dt = (w["bit"] - w["bas"]) / len(ps)
    wk_alt += [{"k": p, "bas": w["bas"] + n * dt, "bit": w["bas"] + (n + 1) * dt} for n, p in enumerate(ps)]

A = [p for p, _ in alt]
B = [w["k"] for w in wk_alt]
at = [{"bas": None, "bit": None} for _ in alt]  # alt-kelime zamanları
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
eslesen = 0
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == "equal":
        for o in range(i2 - i1):
            at[i1 + o]["bas"] = wk_alt[j1 + o]["bas"]
            at[i1 + o]["bit"] = wk_alt[j1 + o]["bit"]
    elif op == "replace" and j2 > j1:
        # farklı yazılmış ama aynı bölge: whisper aralığını senaryo kelimelerine harf uzunluğuna göre dağıt
        t0, t1 = wk_alt[j1]["bas"], wk_alt[j2 - 1]["bit"]
        uz = [max(1, len(A[i])) for i in range(i1, i2)]
        top = sum(uz)
        t = t0
        for n, i in enumerate(range(i1, i2)):
            dt = (t1 - t0) * uz[n] / top
            at[i]["bas"], at[i]["bit"] = t, t + dt
            t += dt

# alt-kelimelerden yazılı kelimelere: ilk alt-kelimenin başı, sonuncunun sonu.
# Bir yazılı kelime, tüm alt-kelimeleri birebir eşleştiyse "eşleşti" sayılır.
esit = set()
for op, i1, i2, _, _ in sm.get_opcodes():
    if op == "equal":
        esit.update(range(i1, i2))
for n, (_, ki) in enumerate(alt):
    if at[n]["bas"] is None:
        continue
    k = sk[ki]
    k["bas"] = at[n]["bas"] if k["bas"] is None else min(k["bas"], at[n]["bas"])
    k["bit"] = at[n]["bit"] if k["bit"] is None else max(k["bit"], at[n]["bit"])
for ki in range(len(sk)):
    idx = [n for n, (_, k) in enumerate(alt) if k == ki]
    if idx and all(n in esit for n in idx):
        eslesen += 1
A = [normallestir(k["k"]) for k in sk]  # enterpolasyon ağırlığı için yazılı uzunluk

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
kaynak = "elevenlabs" if el else ("test-tts" if (d / "02_ses" / "test_sesi.txt").exists() else "chatterbox" if (d / "02_ses" / "chatterbox.json").exists() else "kayit")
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
