"""ElevenLabs ile senaryoyu kullanıcının klon sesiyle seslendirir (kelime zamanlarıyla birlikte).

Kullanım:
  python tools/elevenlabs_ses.py <slug>        -> 02_ses/kayit.wav + 02_ses/elevenlabs.json
  python tools/elevenlabs_ses.py --sesler      -> hesaptaki sesleri listeler (voice_id bulmak için)
  python tools/elevenlabs_ses.py --kredi       -> kalan kredi
  python tools/elevenlabs_ses.py <slug> --tahmin -> harcanacak krediyi gösterir, üretmez

Ayarlar proje kökündeki .env dosyasından okunur:
  ELEVENLABS_API_KEY=...
  ELEVENLABS_VOICE_ID=...            (klon sesinin id'si)
  ELEVENLABS_MODEL=eleven_multilingual_v2   (opsiyonel)

Karakter başına ses ayarı: 04_karakterler.json -> karakterler.<id>.elevenlabs = {"stability", "style", "speed", "similarity_boost"}
Aynı metin + aynı ayar tekrar istenirse önbellekten gelir, kredi harcanmaz (02_ses/elevenlabs_onbellek/).
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import sys
import urllib.error
import urllib.request
import wave

import numpy as np

from ortak import FFMPEG, ayar, calistir, durum, hikaye_dir, oku_json, senaryo_satirlari, yaz_json

API = "https://api.elevenlabs.io"
SR = 44100
ARA = 0.35  # satırlar arası sessizlik (sn)


def istek(yol: str, anahtar: str, govde: dict | None = None) -> dict:
    req = urllib.request.Request(
        API + yol,
        data=json.dumps(govde).encode() if govde is not None else None,
        headers={"xi-api-key": anahtar, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST" if govde is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        govde_ = e.read().decode(errors="replace")[:500]
        sys.exit(f"HATA: ElevenLabs {e.code}: {govde_}")


def kredi(anahtar: str) -> dict:
    s = istek("/v1/user/subscription", anahtar)
    return {"kullanilan": s["character_count"], "limit": s["character_limit"], "kalan": s["character_limit"] - s["character_count"], "plan": s.get("tier"), "klonlama": s.get("can_use_instant_voice_cloning")}


ap = argparse.ArgumentParser()
ap.add_argument("slug", nargs="?")
ap.add_argument("--sesler", action="store_true")
ap.add_argument("--kredi", action="store_true")
ap.add_argument("--tahmin", action="store_true")
a = ap.parse_args()

ANAHTAR = ayar("ELEVENLABS_API_KEY")
if not ANAHTAR:
    sys.exit("HATA: .env içinde ELEVENLABS_API_KEY yok. (.env.example dosyasına bak)")

if a.kredi:
    print(json.dumps(kredi(ANAHTAR), ensure_ascii=False))
    sys.exit(0)
if a.sesler:
    r = istek("/v2/voices?page_size=100", ANAHTAR)
    for v in r["voices"]:
        print(f"{v['voice_id']}  [{v.get('category')}]  {v['name']}")
    sys.exit(0)
if not a.slug:
    sys.exit(__doc__)

SES_ID = ayar("ELEVENLABS_VOICE_ID")
MODEL = ayar("ELEVENLABS_MODEL", "eleven_multilingual_v2")
if not SES_ID:
    sys.exit("HATA: .env içinde ELEVENLABS_VOICE_ID yok. `python tools/elevenlabs_ses.py --sesler` ile bul.")

d = hikaye_dir(a.slug)
satirlar = senaryo_satirlari(a.slug)
karakterler = oku_json(d / "04_karakterler.json", {"karakterler": {}}).get("karakterler", {})
onbellek = d / "02_ses" / "elevenlabs_onbellek"
onbellek.mkdir(parents=True, exist_ok=True)


def ayarlar(konusan: str) -> dict:
    v = {"stability": 0.5, "similarity_boost": 0.8, "style": 0.0, "use_speaker_boost": True, "speed": 1.0}
    v.update((karakterler.get(konusan) or {}).get("elevenlabs", {}))
    return v


isler = []
harcanacak = 0
for i, s in enumerate(satirlar):
    govde = {
        "text": s["metin"],
        "model_id": MODEL,
        "voice_settings": ayarlar(s["konusan"]),
        "previous_text": satirlar[i - 1]["metin"] if i > 0 else None,
        "next_text": satirlar[i + 1]["metin"] if i + 1 < len(satirlar) else None,
    }
    anahtar = hashlib.sha1(json.dumps([SES_ID, govde], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    var = (onbellek / f"{anahtar}.json").exists()
    if not var:
        harcanacak += len(s["metin"])
    isler.append((s, govde, anahtar, var))

if a.tahmin:
    k = kredi(ANAHTAR)
    print(json.dumps({"harcanacak": harcanacak, "onbellekte": sum(1 for x in isler if x[3]), "satir": len(isler), **k}, ensure_ascii=False))
    sys.exit(0)

durum(a.slug, "ses", "calisiyor", f"ElevenLabs: {len(isler)} satır, ~{harcanacak} kredi")
parcalar = [np.zeros(int(SR * 0.3), dtype=np.float32)]
t = 0.3
zaman = []
for s, govde, anahtar, var in isler:
    jp = onbellek / f"{anahtar}.json"
    mp = onbellek / f"{anahtar}.mp3"
    wp = onbellek / f"{anahtar}.wav"
    if not var:
        r = istek(f"/v1/text-to-speech/{SES_ID}/with-timestamps?output_format=mp3_44100_128", ANAHTAR, govde)
        mp.write_bytes(base64.b64decode(r["audio_base64"]))
        yaz_json(jp, {"alignment": r.get("alignment") or r.get("normalized_alignment")})
    if not wp.exists():
        calistir([FFMPEG, "-y", "-i", mp, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", wp])
    with wave.open(str(wp), "rb") as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    al = oku_json(jp)["alignment"]
    # karakter zamanlarından kelime zamanları (boşluğa göre böl)
    kelimeler, mevcut, bas, bit = [], "", None, None
    for ch, cb, ce in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if ch.isspace():
            if mevcut:
                kelimeler.append({"k": mevcut, "bas": round(t + bas, 3), "bit": round(t + bit, 3)})
            mevcut, bas = "", None
            continue
        if bas is None:
            bas = cb
        mevcut += ch
        bit = ce
    if mevcut:
        kelimeler.append({"k": mevcut, "bas": round(t + bas, 3), "bit": round(t + bit, 3)})
    zaman.append({"konusan": s["konusan"], "metin": s["metin"], "kelimeler": kelimeler})
    parcalar.append(x)
    parcalar.append(np.zeros(int(SR * ARA), dtype=np.float32))
    t += len(x) / SR + ARA

x = np.clip(np.concatenate(parcalar), -32768, 32767).astype(np.int16)
ses_dir = d / "02_ses"
for eski in list(ses_dir.glob("kayit.*")) + [ses_dir / "test_sesi.txt", ses_dir / "chatterbox.json"]:
    eski.unlink(missing_ok=True)
with wave.open(str(ses_dir / "kayit.wav"), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(x.tobytes())
yaz_json(ses_dir / "elevenlabs.json", {"model": MODEL, "ses": SES_ID, "satirlar": zaman})
durum(a.slug, "ses", "bitti", f"ElevenLabs sesi {len(x) / SR:.1f} sn, {harcanacak} kredi")
print(f"OK: {ses_dir / 'kayit.wav'}  ({len(x) / SR:.1f} sn, {harcanacak} kredi harcandı)")
