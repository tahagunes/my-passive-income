"""Tüm araçların paylaştığı yollar ve yardımcılar."""
from __future__ import annotations

import datetime as _dt
import json
import re
import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
HIKAYELER = KOK / "hikayeler"
ANIMATOR = KOK / "animator"
KUTUPHANE = KOK / "kutuphane"
DURUM_DIR = KOK / "durum"
MODELLER = KOK / "models"
PIPER_SES = MODELLER / "piper" / "tr_TR-dfki-medium.onnx"

# Sistemdeki ffmpeg Akıllı Uygulama Denetimi tarafından engelli; Remotion'ın paketlediği ffmpeg kullanılır.
FFMPEG = ANIMATOR / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe"
FFPROBE = FFMPEG.with_name("ffprobe.exe")

FPS = 30

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


_AYAR: dict | None = None


def ayar(ad: str, varsayilan: str = "") -> str:
    """Gizli/ortam ayarı: önce ortam değişkeni, sonra proje kökündeki .env dosyası."""
    global _AYAR
    import os

    if ad in os.environ:
        return os.environ[ad]
    if _AYAR is None:
        _AYAR = {}
        p = KOK / ".env"
        if p.exists():
            for satir in p.read_text(encoding="utf-8").splitlines():
                if "=" in satir and not satir.strip().startswith("#"):
                    k, v = satir.split("=", 1)
                    _AYAR[k.strip()] = v.strip().strip('"').strip("'")
    return _AYAR.get(ad) or varsayilan


def hikaye_dir(slug: str) -> Path:
    d = HIKAYELER / slug
    if not d.exists():
        sys.exit(f"HATA: hikaye klasörü yok: {d}")
    return d


def oku_json(p: Path, varsayilan=None):
    if not p.exists():
        if varsayilan is not None:
            return varsayilan
        sys.exit(f"HATA: dosya yok: {p}")
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def yaz_json(p: Path, veri) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, indent=2)


SATIR_RE = re.compile(r"^\s*([a-z0-9_]+)\s*:\s*(.+?)\s*$")


def senaryo_satirlari(slug: str) -> list[dict]:
    """01_senaryo.md içindeki `konusan: metin` satırlarını döndürür."""
    p = hikaye_dir(slug) / "01_senaryo.md"
    if not p.exists():
        sys.exit(f"HATA: senaryo yok: {p}")
    satirlar = []
    yorumda = False
    for ham in p.read_text(encoding="utf-8").splitlines():
        if "<!--" in ham:
            yorumda = True
        if yorumda:
            if "-->" in ham:
                yorumda = False
            continue
        m = SATIR_RE.match(ham)
        if m:
            satirlar.append({"konusan": m.group(1), "metin": m.group(2)})
    if not satirlar:
        sys.exit("HATA: senaryoda `konusan: metin` biçiminde satır bulunamadı.")
    return satirlar


def tr_kucuk(s: str) -> str:
    return s.replace("I", "ı").replace("İ", "i").lower()


def normallestir(kelime: str) -> str:
    k = tr_kucuk(kelime)
    k = k.replace("â", "a").replace("î", "i").replace("û", "u")
    return re.sub(r"[^0-9a-zçğıöşü]", "", k)


def calistir(komut: list, **kw) -> subprocess.CompletedProcess:
    r = subprocess.run([str(c) for c in komut], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    if r.returncode != 0:
        # ilerleme satırları ("Rendered 70/1223 ...") asıl hatayı gömmesin
        ilerleme = re.compile(r"^(Rendered|Encoded|Stitched|Bundled)\b|time remaining")
        for akis in (r.stdout, r.stderr):
            print(chr(10).join(s for s in akis.splitlines() if not ilerleme.search(s))[-3000:])
        sys.exit(f"HATA: komut başarısız: {' '.join(map(str, komut[:3]))} ...")
    return r


def ses_suresi(p: Path) -> float:
    r = calistir([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p])
    return float(r.stdout.strip())


def durum(slug: str | None, ajan: str, durum_: str, not_: str = "") -> None:
    """Dashboard için ajan durumunu kaydeder. durum_: calisiyor | bitti | hata | bekliyor"""
    zaman = _dt.datetime.now().isoformat(timespec="seconds")
    ekip_p = DURUM_DIR / "ekip.json"
    ekip = oku_json(ekip_p, {"ajanlar": {}, "gecmis": []})
    ekip["ajanlar"][ajan] = {"durum": durum_, "hikaye": slug, "not": not_, "zaman": zaman}
    ekip["gecmis"] = (ekip.get("gecmis", []) + [{"ajan": ajan, "durum": durum_, "hikaye": slug, "not": not_, "zaman": zaman}])[-300:]
    yaz_json(ekip_p, ekip)
    if slug and (HIKAYELER / slug).exists():
        hp = HIKAYELER / slug / "durum.json"
        h = oku_json(hp, {"ajanlar": {}})
        h["ajanlar"][ajan] = {"durum": durum_, "not": not_, "zaman": zaman}
        h["son"] = {"ajan": ajan, "durum": durum_, "zaman": zaman}
        yaz_json(hp, h)
