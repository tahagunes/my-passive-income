"""Chatterbox Multilingual ile senaryoyu KULLANICININ KLON SESİYLE seslendirir (ücretsiz, yerel, CPU).

Kullanım:
  python tools/chatterbox_ses.py <slug>                 # 02_ses/kayit.wav üretir
  python tools/chatterbox_ses.py <slug> --tahmin        # kaç satır üretilecek, tahmini süre
  python tools/chatterbox_ses.py <slug> --yenile "ninem"  # bu ifadeyi içeren cümle(ler)i yeni tohumla
                                                        # tekrar üret (uzatma/yanlış vurgu olduğunda)
  python tools/chatterbox_ses.py --referans <dosya> [--bas 9.3 --bit 19.2]
                                                        # klon için referans parçayı hazırlar (gizli/)

Normal `python` ile çağrılabilir: torch yoksa kendini Chatterbox sanal ortamında
(.env: CHATTERBOX_PYTHON, varsayılan models/chatterbox-venv) yeniden başlatır.

Karakter başına ayar: 04_karakterler.json -> karakterler.<id>.chatterbox =
  {"exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "hiz": 1.0}
Kurallar: her CÜMLE ayrı üretilir (uzunluk/uydurma riski azalır, tek cümle tekrar üretilebilir);
TTS'e okunuş gider (tools/okunus.py: rakamlar -> yazıyla, markalar -> okunuş sözlüğü),
senaryo/altyazı yazıldığı gibi kalır.
Cümleler 02_ses/chatterbox_onbellek/ altında önbelleğe alınır; aynı metin+ayar tekrar üretilmez.
CPU'da yavaştır (~13x gerçek zaman): 25 sn'lik ses ≈ 5-7 dk.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import re
import subprocess
import sys
import time
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from okunus import cumleler, okunus, sozluk  # noqa: E402
from ortak import FFMPEG, KOK, ayar, calistir, durum, hikaye_dir, oku_json, senaryo_satirlari, yaz_json  # noqa: E402

SR = 24000
BAS_BOSLUK = 0.3  # kaydın başındaki sessizlik
ARA = 0.35  # satırlar arası sessizlik
CUMLE_ARA = 0.15  # aynı satırdaki cümleler arası
VARSAYILAN = {"exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "hiz": 1.0}

for akis in (sys.stdout, sys.stderr):
    akis.reconfigure(encoding="utf-8")


def ref_yolu() -> Path:
    return KOK / ayar("CHATTERBOX_REF", "gizli/chatterbox_ref.wav")


def venv_python() -> Path:
    return KOK / ayar("CHATTERBOX_PYTHON", "models/chatterbox-venv/Scripts/python.exe")


def referans_hazirla(dosya: str, bas: float | None, bit: float | None):
    """Kullanıcının kaydından klon referansı (mono 24 kHz, ses seviyesi dengelenmiş)."""
    kaynak = Path(dosya)
    if not kaynak.exists():
        sys.exit(f"HATA: dosya yok: {kaynak}")
    hedef = ref_yolu()
    hedef.parent.mkdir(parents=True, exist_ok=True)
    kes = (["-ss", str(bas)] if bas is not None else []) + (["-to", str(bit)] if bit is not None else [])
    if bas is None and bit is None:
        kes = ["-t", "10"]
    calistir([FFMPEG, "-y", *kes, "-i", kaynak, "-af", "loudnorm=I=-18:TP=-2", "-ac", "1", "-ar", str(SR), hedef])
    print(f"OK: referans → {hedef.relative_to(KOK)} (en iyi sonuç: 6-12 sn, tek kişi, temiz, cümle sınırında kesilmiş)")


def torch_var() -> bool:
    """Bu Python'da Chatterbox kurulu mu? (ana ortamda torch olabilir ama chatterbox/torchaudio olmaz)"""
    try:
        import chatterbox  # noqa: F401
        import torchaudio  # noqa: F401

        return True
    except ImportError:
        return False


def main():
    p = argparse.ArgumentParser()
    p.add_argument("slug", nargs="?")
    p.add_argument("--tahmin", action="store_true")
    p.add_argument("--yenile", help="bu ifadeyi içeren cümleleri yeni tohumla tekrar üret")
    p.add_argument("--referans")
    p.add_argument("--bas", type=float)
    p.add_argument("--bit", type=float)
    a = p.parse_args()

    if a.referans:
        referans_hazirla(a.referans, a.bas, a.bit)
        return
    if not a.slug:
        sys.exit(__doc__)

    ref = ref_yolu()
    if not ref.exists():
        sys.exit(
            f"HATA: klon referansı yok ({ref.relative_to(KOK)}). Önce:\n"
            "  python tools/chatterbox_ses.py --referans <kendi_kaydın.m4a> --bas <sn> --bit <sn>"
        )

    d = hikaye_dir(a.slug)
    satirlar = senaryo_satirlari(a.slug)
    karakterler = oku_json(d / "04_karakterler.json", {"karakterler": {}}).get("karakterler", {})
    onbellek = d / "02_ses" / "chatterbox_onbellek"
    ref_ozet = hashlib.sha1(ref.read_bytes()).hexdigest()[:10]
    sz = sozluk(a.slug)
    # cümle başına deneme sayacı: --yenile artırır, önbellek anahtarına girer (yeni tohum)
    yenile_p = d / "02_ses" / "chatterbox_yenile.json"
    denemeler = oku_json(yenile_p, {})
    if a.yenile:
        hedef = [y for s in satirlar for y in cumleler(s["metin"]) if a.yenile.lower() in y.lower()]
        if not hedef:
            sys.exit(f"HATA: '{a.yenile}' geçen cümle yok")
        for y in hedef:
            denemeler[y] = denemeler.get(y, 0) + 1
            print(f"yenilenecek ({denemeler[y]}. deneme): {y}")
        yaz_json(yenile_p, denemeler)

    isler = []
    for s in satirlar:
        v = {**VARSAYILAN, **((karakterler.get(s["konusan"]) or {}).get("chatterbox") or {})}
        parca_isler = []
        for yazili in cumleler(s["metin"]):
            c = okunus(yazili, sz=sz)
            ek = (denemeler[yazili],) if denemeler.get(yazili) else ()
            anahtar = hashlib.sha1(repr((c, sorted(v.items()), ref_ozet, *ek)).encode()).hexdigest()[:16]
            parca_isler.append((c, anahtar, (onbellek / f"{anahtar}.wav").exists()))
        isler.append((s, v, parca_isler))
    uretilecek = [c for _, _, pi in isler for c, _, var in pi if not var]

    if a.tahmin:
        karakter = sum(len(c) for c in uretilecek)
        for _, _, pi in isler:
            for c, _, var in pi:
                if not var:
                    print("  ", c)
        print(f"{len(satirlar)} satır, {len(uretilecek)} cümle üretilecek (~{karakter} karakter), "
              f"tahmini süre ~{max(1, round(karakter / 14 * 13 / 60))} dk + model yükleme ~1-2 dk")
        return

    if uretilecek and not torch_var():
        py = venv_python()
        if not py.exists():
            sys.exit(f"HATA: Chatterbox ortamı yok: {py}. Kurulum: README → Chatterbox.")
        sys.exit(subprocess.run([str(py), __file__, *sys.argv[1:]], env={**os.environ, "PYTHONIOENCODING": "utf-8"}).returncode)

    import numpy as np

    onbellek.mkdir(parents=True, exist_ok=True)
    durum(a.slug, "ses", "calisiyor", f"Chatterbox: {len(uretilecek)} cümle üretilecek")
    model = None
    if uretilecek:
        import torch
        import torchaudio as ta

        torch.set_num_threads(max(1, os.cpu_count() or 4))
        print("Chatterbox modeli yükleniyor…", flush=True)
        t0 = time.time()
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS

        model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
        # Referans kaydı bir kez analiz edilir (kütüphane her cümlede baştan yapıyordu);
        # exaggeration farkını generate() kendisi uygular, çıktı aynıdır.
        model.prepare_conditionals(str(ref), exaggeration=VARSAYILAN["exaggeration"])
        print(f"model hazır ({time.time() - t0:.0f} sn)", flush=True)

    def sesi_oku(p: Path) -> "np.ndarray":
        with wave.open(str(p), "rb") as w:
            return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768

    def kirp(x: "np.ndarray", metin: str) -> "np.ndarray":
        """Baştaki/sondaki sessizliği ve cümle bittikten sonra uydurulan sesi at."""
        P = 0.05  # pencere (sn)
        pen = int(SR * P)
        n = len(x) // pen
        if n < 3:
            return x
        db = 20 * np.log10(np.sqrt((x[: n * pen].reshape(n, pen) ** 2).mean(1)) + 1e-9)
        # Chatterbox satır sonuna ~1 sn kısık nefes/hışırtı ekler (tepeden ~30 dB aşağıda):
        # tepeden 22 dB aşağısı sessizlik; konuşmanın sönen sonu (tepeden ~15 dB aşağı) korunur.
        dolu = db > db.max() - 22
        # sesli bölümler; 0.35 sn'den kısa boşluklar (virgül, nefes) birleştirilir
        bolumler = []
        for i in np.where(dolu)[0]:
            if bolumler and i - bolumler[-1][1] < round(0.35 / P):
                bolumler[-1][1] = i + 1
            else:
                bolumler.append([i, i + 1])
        if not bolumler:
            return x
        # Soru/ünlem sonrası uydurma ses ("tamam", gülme vb.): cümlenin beklenen süresi
        # (~17 karakter/sn) dolduktan sonra >=0.35 sn sessizlikle ayrılmış kısa (<=1.8 sn) son bölüm atılır.
        beklenen = len(metin) / 17 / P
        while len(bolumler) > 1:
            son, onceki = bolumler[-1], bolumler[-2]
            if son[1] - son[0] <= round(1.8 / P) and onceki[1] - bolumler[0][0] >= 0.7 * beklenen:
                bolumler.pop()
            else:
                break
        bas, bit = bolumler[0][0], bolumler[-1][1]
        return x[max(0, (bas - 1) * pen): min(len(x), (bit + 2) * pen)]

    sayac, toplam = 0, len(uretilecek)
    parcalar = [np.zeros(int(SR * BAS_BOSLUK), dtype=np.float32)]
    t = BAS_BOSLUK
    zaman = []
    for s, v, parca_isler in isler:
        satir_ses = []
        for c, anahtar, var in parca_isler:
            wp = onbellek / f"{anahtar}.wav"
            if not var:
                sayac += 1
                print(f"[{sayac}/{toplam}] {s['konusan']}: {c[:60]}", flush=True)
                durum(a.slug, "ses", "calisiyor", f"Chatterbox {sayac}/{toplam}: {s['konusan']}")
                torch.manual_seed(int(anahtar[:8], 16))
                t0 = time.time()
                wav = model.generate(c, language_id="tr",
                                     exaggeration=v["exaggeration"], cfg_weight=v["cfg_weight"], temperature=v["temperature"])
                ham = wp.with_suffix(".ham.wav")
                ta.save(str(ham), wav, model.sr)
                hiz = float(v.get("hiz") or 1.0)
                filtre = ["-af", f"atempo={min(2.0, max(0.5, hiz))}"] if abs(hiz - 1.0) > 0.01 else []
                calistir([FFMPEG, "-y", "-i", ham, *filtre, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", wp])
                ham.unlink(missing_ok=True)
                print(f"    {time.time() - t0:.0f} sn", flush=True)
            satir_ses.append(kirp(sesi_oku(wp), c))
            satir_ses.append(np.zeros(int(SR * CUMLE_ARA), dtype=np.float32))
        x = np.concatenate(satir_ses[:-1])
        zaman.append({"konusan": s["konusan"], "metin": s["metin"], "bas": round(t, 3), "bit": round(t + len(x) / SR, 3)})
        parcalar += [x, np.zeros(int(SR * ARA), dtype=np.float32)]
        t += len(x) / SR + ARA

    x = np.concatenate(parcalar)
    x = (np.clip(x / max(1e-6, np.abs(x).max()) * 0.95, -1, 1) * 32767).astype(np.int16)
    ses_dir = d / "02_ses"
    for eski in list(ses_dir.glob("kayit.*")) + [ses_dir / "test_sesi.txt", ses_dir / "elevenlabs.json"]:
        eski.unlink(missing_ok=True)  # başka kaynaktan kalan kayıt karışmasın
    with wave.open(str(ses_dir / "kayit.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(x.tobytes())
    yaz_json(ses_dir / "chatterbox.json", {"referans": ref_ozet, "satirlar": zaman})
    sure = len(x) / SR
    durum(a.slug, "ses", "bitti", f"Chatterbox sesi {sure:.1f} sn ({toplam} yeni cümle)")
    print(f"OK: {ses_dir / 'kayit.wav'}  ({sure:.1f} sn, {toplam} yeni cümle, {sum(len(pi) for *_, pi in isler) - toplam} önbellekten)")


if __name__ == "__main__":
    main()
