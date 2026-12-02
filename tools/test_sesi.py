"""Senaryodan Piper TTS ile TEST ses kaydı üretir (gerçek kayıt yerine).

Kullanım: python tools/test_sesi.py <slug>
Çıktı:    hikayeler/<slug>/02_ses/kayit.wav  (+ test_sesi.txt işareti)

Karakter sesleri 04_karakterler.json -> karakterler.<id>.ses.{perde,hiz} alanından okunur.
Piper'da tek Türkçe ses var; karakterler perde (pitch) ve hız ile ayrıştırılır.
"""
import io
import sys
import wave

import numpy as np
from piper import PiperVoice, SynthesisConfig

from ortak import PIPER_SES, durum, hikaye_dir, oku_json, senaryo_satirlari
from okunus import okunus, sozluk

if len(sys.argv) < 2:
    sys.exit(__doc__)
slug = sys.argv[1]
d = hikaye_dir(slug)
durum(slug, "ses", "calisiyor", "test sesi üretiliyor")
satirlar = senaryo_satirlari(slug)
karakterler = oku_json(d / "04_karakterler.json", {"karakterler": {}}).get("karakterler", {})

ses = PiperVoice.load(str(PIPER_SES))
sr = ses.config.sample_rate
ARA = 0.35  # satırlar arası sessizlik (sn)


def sentezle(metin: str, perde: float, hiz: float) -> np.ndarray:
    # Perde kaydırma: (length_scale * perde) ile uzun üret, sonra perde oranında hızlandır.
    cfg = SynthesisConfig(length_scale=(1.0 / hiz) * perde, noise_scale=0.667, noise_w_scale=0.8)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        ses.synthesize_wav(metin, w, syn_config=cfg)
    buf.seek(0)
    with wave.open(buf, "rb") as r:
        x = np.frombuffer(r.readframes(r.getnframes()), dtype=np.int16).astype(np.float32)
    if abs(perde - 1.0) > 1e-3:
        yeni = int(len(x) / perde)
        x = np.interp(np.linspace(0, len(x) - 1, yeni), np.arange(len(x)), x)
    return x


parcalar = [np.zeros(int(sr * 0.3), dtype=np.float32)]
sz = sozluk(slug)
for s in satirlar:
    k = karakterler.get(s["konusan"], {})
    v = k.get("ses", {}) if isinstance(k, dict) else {}
    parcalar.append(sentezle(okunus(s["metin"], sz=sz), float(v.get("perde", 1.0)), float(v.get("hiz", 1.0))))
    parcalar.append(np.zeros(int(sr * ARA), dtype=np.float32))
x = np.concatenate(parcalar)
x = np.clip(x, -32768, 32767).astype(np.int16)

cikti = d / "02_ses" / "kayit.wav"
cikti.parent.mkdir(exist_ok=True)
for eski in list(cikti.parent.glob("kayit.*")) + [cikti.parent / "elevenlabs.json", cikti.parent / "chatterbox.json"]:
    eski.unlink(missing_ok=True)  # başka kaynaktan kalan kayıt/zamanlama karışmasın
with wave.open(str(cikti), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes(x.tobytes())
(d / "02_ses" / "test_sesi.txt").write_text("Bu kayıt Piper TTS ile üretilmiş test sesidir.\n", encoding="utf-8")
durum(slug, "ses", "bitti", f"test sesi {len(x) / sr:.1f} sn")
print(f"OK: {cikti}  ({len(x) / sr:.1f} sn, {len(satirlar)} satır)")
