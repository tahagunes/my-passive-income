"""Hazır yayın paketini platforma yükler (tek tuş yayın).

Kullanım:
  python tools/yayinla.py <slug> youtube      # paketi YouTube'a yükler
  python tools/yayinla.py <slug> instagram    # Reels, herkese açık (Instagram'da gizli paylaşım yok)
  python tools/yayinla.py <slug> tiktok       # doğrudan paylaşım, SELF_ONLY (denetimsiz uygulama: hesap gizli olmalı)
  python tools/yayinla.py --baglan tiktok     # TikTok girişi → gizli/tiktok_token.json
  python tools/yayinla.py --bilgi tiktok      # bağlı TikTok hesabı ve izin verilen gizlilik seçenekleri
  python tools/yayinla.py <slug> instagram --kuru   # yükler + işletir, YAYINLAMAZ (bağlantı testi)
  python tools/yayinla.py --baglan youtube    # yalnızca hesap bağlantısı (OAuth) yapar

Instagram: .env → INSTAGRAM_ACCESS_TOKEN (Meta Unified login sistem kullanıcısı token'ı, süresiz),
INSTAGRAM_USER_ID. INSTAGRAM_DENEME_REELS=1 → deneme Reels'i (hesap uygunsa); INSTAGRAM_KAPAK_KARESI=0 → kapak.png
videonun başına eklenmez (o zaman kapak olarak kapakSaniye karesi seçilir).

Bu araç ajanlar tarafından ÇAĞRILMAZ; yalnızca kullanıcının paneldeki
"Yayınla" onayıyla (ya da kendi komutuyla) çalışır.

YouTube: Google Cloud'da "Masaüstü uygulaması" OAuth istemcisi oluşturup JSON'unu
gizli/youtube_client_secret.json olarak koy. İlk çalıştırmada tarayıcı açılır,
girişi sen yaparsın; token gizli/youtube_token.json'a yazılır (gitignore'da).
Yalnızca standart kütüphane kullanır.
"""
from __future__ import annotations

import base64
import hashlib
import http.server
import json
import secrets
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from ortak import KOK, ayar, hikaye_dir, oku_json, yaz_json  # noqa: E402

YT_KAPSAM = "https://www.googleapis.com/auth/youtube.upload"


def hata(mesaj: str, kod: int = 1):
    print(f"HATA: {mesaj}", file=sys.stderr)
    sys.exit(kod)


def istek(url, veri=None, basliklar=None, yontem=None, zaman_asimi=120):
    req = urllib.request.Request(url, data=veri, headers=basliklar or {}, method=yontem)
    try:
        with urllib.request.urlopen(req, timeout=zaman_asimi) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


# ---------------------------------------------------------------- YouTube OAuth
def yt_istemci() -> dict:
    p = KOK / ayar("YOUTUBE_CLIENT_SECRET_FILE", "gizli/youtube_client_secret.json")
    if not p.exists():
        hata(
            f"YouTube bağlı değil: {p.relative_to(KOK)} yok.\n"
            "  1) console.cloud.google.com → yeni proje → 'YouTube Data API v3'ü etkinleştir\n"
            "  2) OAuth izin ekranı (External, test kullanıcısı olarak kendi hesabını ekle)\n"
            "  3) Kimlik bilgileri → OAuth istemci kimliği → 'Masaüstü uygulaması' → JSON indir\n"
            f"  4) Dosyayı {p.relative_to(KOK)} olarak kaydet, sonra: python tools/yayinla.py --baglan youtube",
            2,
        )
    d = json.loads(p.read_text(encoding="utf-8"))
    return d.get("installed") or d.get("web") or d


def yt_token_yolu() -> Path:
    return KOK / ayar("YOUTUBE_TOKEN_FILE", "gizli/youtube_token.json")


def yt_baglan(ist: dict) -> dict:
    """Tarayıcıda Google girişi (kullanıcı kendisi yapar) → yerel geri dönüşle kod alır."""
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    yonlendirme = f"http://127.0.0.1:{port}"
    dogrulayici = secrets.token_urlsafe(64)
    meydan = base64.urlsafe_b64encode(hashlib.sha256(dogrulayici.encode()).digest()).rstrip(b"=").decode()
    durum = secrets.token_urlsafe(16)
    url = (ist.get("auth_uri", "https://accounts.google.com/o/oauth2/auth") + "?" + urllib.parse.urlencode({
        "client_id": ist["client_id"], "redirect_uri": yonlendirme, "response_type": "code",
        "scope": YT_KAPSAM, "access_type": "offline", "prompt": "consent",
        "state": durum, "code_challenge": meydan, "code_challenge_method": "S256",
    }))
    sonuc: dict = {}

    class Isleyici(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if "code" in q or "error" in q:
                sonuc.update({k: v[0] for k, v in q.items()})
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write("<h2>Bağlantı tamam, bu sekmeyi kapatabilirsin.</h2>".encode())

        def log_message(self, *a):
            pass

    sunucu = http.server.HTTPServer(("127.0.0.1", port), Isleyici)
    sunucu.timeout = 5
    print("Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n" + url, flush=True)
    webbrowser.open(url)
    bitis = time.time() + 300
    while not sonuc and time.time() < bitis:
        sunucu.handle_request()
    sunucu.server_close()
    if not sonuc:
        hata("5 dakika içinde giriş tamamlanmadı.")
    if "error" in sonuc or sonuc.get("state") != durum:
        hata(f"Google girişi reddedildi: {sonuc.get('error', 'state uyuşmadı')}")
    kod, _, govde = istek(ist.get("token_uri", "https://oauth2.googleapis.com/token"), urllib.parse.urlencode({
        "code": sonuc["code"], "client_id": ist["client_id"], "client_secret": ist.get("client_secret", ""),
        "redirect_uri": yonlendirme, "grant_type": "authorization_code", "code_verifier": dogrulayici,
    }).encode(), {"Content-Type": "application/x-www-form-urlencoded"})
    if kod != 200:
        hata(f"Token alınamadı ({kod}): {govde[:300].decode(errors='replace')}")
    tok = json.loads(govde)
    tok["bitis"] = time.time() + tok.get("expires_in", 3600) - 60
    yol = yt_token_yolu()
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(json.dumps(tok, indent=2), encoding="utf-8")
    print(f"YouTube bağlandı → {yol.relative_to(KOK)}")
    return tok


def yt_erisim(ist: dict, etkilesimli: bool = True) -> str:
    yol = yt_token_yolu()
    tok = json.loads(yol.read_text(encoding="utf-8")) if yol.exists() else None
    if tok and tok.get("bitis", 0) > time.time():
        return tok["access_token"]
    if tok and tok.get("refresh_token"):
        kod, _, govde = istek(ist.get("token_uri", "https://oauth2.googleapis.com/token"), urllib.parse.urlencode({
            "refresh_token": tok["refresh_token"], "client_id": ist["client_id"],
            "client_secret": ist.get("client_secret", ""), "grant_type": "refresh_token",
        }).encode(), {"Content-Type": "application/x-www-form-urlencoded"})
        if kod == 200:
            yeni = json.loads(govde)
            tok.update(yeni)
            tok["bitis"] = time.time() + yeni.get("expires_in", 3600) - 60
            yol.write_text(json.dumps(tok, indent=2), encoding="utf-8")
            return tok["access_token"]
        print(f"Token yenilenemedi ({kod}), yeniden giriş gerekiyor.", file=sys.stderr)
    if not etkilesimli:
        hata("YouTube oturumu yok: python tools/yayinla.py --baglan youtube")
    return yt_baglan(ist)["access_token"]


def youtube_yukle(slug: str, paket: dict) -> dict:
    ist = yt_istemci()
    erisim = yt_erisim(ist)
    video = hikaye_dir(slug) / paket["video"]
    if not video.exists():
        hata(f"Video yok: {video}")
    meta = {
        "snippet": {
            "title": paket["baslik"][:100],
            "description": paket.get("aciklama", "")[:5000],
            "tags": paket.get("etiketler", []),
            "categoryId": str(ayar("YOUTUBE_KATEGORI_ID", "23")),
            "defaultLanguage": "tr",
            "defaultAudioLanguage": "tr",
        },
        "status": {
            "privacyStatus": paket.get("gizlilik") or ayar("YOUTUBE_GIZLILIK", "private"),
            "selfDeclaredMadeForKids": False,
        },
    }
    boyut = video.stat().st_size
    kod, bas, govde = istek(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        json.dumps(meta).encode(),
        {"Authorization": f"Bearer {erisim}", "Content-Type": "application/json; charset=UTF-8",
         "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(boyut)},
        "POST",
    )
    konum = {k.lower(): v for k, v in bas.items()}.get("location")
    if kod != 200 or not konum:
        hata(f"YouTube yükleme başlatılamadı ({kod}): {govde[:500].decode(errors='replace')}")
    print(f"Yükleniyor: {video.name} ({boyut / 1e6:.1f} MB)", flush=True)
    veri = video.read_bytes()
    for deneme in range(4):
        kod, _, govde = istek(konum, veri, {"Content-Type": "video/mp4", "Content-Length": str(boyut)}, "PUT", 900)
        if kod in (200, 201):
            break
        if kod < 500:
            hata(f"YouTube yüklemeyi reddetti ({kod}): {govde[:500].decode(errors='replace')}")
        time.sleep(2 ** deneme * 3)
    else:
        hata(f"YouTube sunucu hatası ({kod}), sonra tekrar dene.")
    vid = json.loads(govde)["id"]
    print(f"Yüklendi: https://youtube.com/shorts/{vid}")

    kapak = hikaye_dir(slug) / paket.get("kapak", "") if paket.get("kapak") else None
    if kapak and kapak.exists():
        kod, _, govde = istek(
            f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}",
            kapak.read_bytes(), {"Authorization": f"Bearer {erisim}", "Content-Type": "image/png"}, "POST",
        )
        print("Kapak ayarlandı." if kod == 200 else
              f"Kapak ayarlanamadı ({kod}); özel kapak için kanalın telefonla doğrulanmış olması gerekir.")
    return {"id": vid, "url": f"https://youtube.com/shorts/{vid}", "gizlilik": meta["status"]["privacyStatus"]}


# ---------------------------------------------------------------- Instagram
IG_API = "https://graph.facebook.com/v23.0"


def ig_istek(yol: str, yontem: str = "GET", **p) -> dict:
    p["access_token"] = ayar("INSTAGRAM_ACCESS_TOKEN")
    for k, v in list(p.items()):
        if isinstance(v, (dict, list)):
            p[k] = json.dumps(v)
    q = urllib.parse.urlencode(p)
    if yontem == "GET":
        kod, _, govde = istek(f"{IG_API}/{yol}?{q}")
    else:
        kod, _, govde = istek(f"{IG_API}/{yol}", q.encode(), {"Content-Type": "application/x-www-form-urlencoded"}, "POST")
    try:
        d = json.loads(govde)
    except ValueError:
        d = {"error": {"message": govde[:300].decode(errors="replace")}}
    if kod != 200 and "error" not in d:
        d["error"] = {"message": f"HTTP {kod}"}
    return d


def ig_hata_metni(d: dict) -> str:
    e = d.get("error") or {}
    return f"{e.get('message', '?')} (kod {e.get('code', '?')}/{e.get('error_subcode', '-')})"


def kapakli_video(video: Path, kapak: Path) -> Path:
    """Tasarlanan kapağı videonun EN BAŞINA tek kare olarak ekler (Reels kapağı = 0. ms).
    Ses aynı süre kaydırılır; izleyici fark etmez (1/30 sn). Çıktı hikayenin _gecici klasörüne."""
    from ortak import FFMPEG
    import subprocess

    cikti = video.parent.parent / "_gecici" / f"{video.stem}_kapakli.mp4"
    if cikti.exists() and cikti.stat().st_mtime > max(video.stat().st_mtime, kapak.stat().st_mtime):
        return cikti
    cikti.parent.mkdir(parents=True, exist_ok=True)
    kare = 1 / 30
    r = subprocess.run([
        str(FFMPEG), "-y", "-v", "error",
        "-loop", "1", "-framerate", "30", "-t", f"{kare:.5f}", "-i", str(kapak),
        "-i", str(video),
        "-filter_complex",
        "[0:v]scale=1080:1920,format=yuv420p[k];"
        "[1:v]scale=1080:1920,format=yuv420p[v];"
        "[k][v]concat=n=2:v=1:a=0[ov];"
        f"[1:a]adelay=delays={round(kare * 1000)}:all=1[oa]",
        "-map", "[ov]", "-map", "[oa]",
        "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart",
        str(cikti),
    ], capture_output=True, text=True)
    if r.returncode != 0 or not cikti.exists():
        hata(f"Kapaklı video üretilemedi: {r.stderr[-800:]}")
    return cikti


def instagram_yukle(slug: str, paket: dict, kuru: bool = False) -> dict:
    """Reels yükler (herkese açık; INSTAGRAM_DENEME_REELS=1 ise deneme Reels'i).
    kuru=True: yükler, işlenmesini bekler, YAYINLAMAZ."""
    uid = ayar("INSTAGRAM_USER_ID")
    if not (ayar("INSTAGRAM_ACCESS_TOKEN") and uid):
        hata(KURULUM["instagram"], 2)
    video = hikaye_dir(slug) / paket["video"]
    if not video.exists():
        hata(f"Video yok: {video}")
    kapak = hikaye_dir(slug) / paket["kapak"] if paket.get("kapak") else None
    kapak_karesi = ayar("INSTAGRAM_KAPAK_KARESI", "1") != "0" and kapak is not None and kapak.exists()
    if kapak_karesi:
        print("Kapak videonun ilk karesine ekleniyor...", flush=True)
        video = kapakli_video(video, kapak)
    deneme = ayar("INSTAGRAM_DENEME_REELS", "0") == "1"

    alanlar = {
        "media_type": "REELS", "upload_type": "resumable",
        "caption": paket.get("aciklama", "")[:2200], "share_to_feed": "true",
    }
    if kapak_karesi:
        alanlar["thumb_offset"] = "0"
    elif paket.get("kapakSaniye") is not None:
        alanlar["thumb_offset"] = str(int(float(paket["kapakSaniye"]) * 1000))
    if deneme:
        alanlar["trial_params"] = {"graduation_strategy": "MANUAL"}
    d = ig_istek(f"{uid}/media", "POST", **alanlar)
    if "error" in d and deneme:
        print(f"Deneme Reels'i kabul edilmedi: {ig_hata_metni(d)}", file=sys.stderr)
        hata("Deneme (takipçilere gösterilmeyen) Reels bu hesapta açık değil. Normal Reels olarak paylaşmak için "
             ".env'e INSTAGRAM_DENEME_REELS=0 yaz ve tekrar dene.", 3)
    if "error" in d:
        hata(f"Instagram kapsayıcı oluşturulamadı: {ig_hata_metni(d)}")
    kap_id, yukleme = d["id"], d.get("uri") or f"https://rupload.facebook.com/ig-api-upload/v23.0/{d['id']}"

    boyut = video.stat().st_size
    print(f"Yükleniyor: {video.name} ({boyut / 1e6:.1f} MB)", flush=True)
    veri = video.read_bytes()
    for deneme_no in range(3):  # rupload ara sıra geçici "ProcessingFailedError" verir
        kod, _, govde = istek(yukleme, veri, {
            "Authorization": f"OAuth {ayar('INSTAGRAM_ACCESS_TOKEN')}", "offset": "0", "file_size": str(boyut),
        }, "POST", 900)
        if kod == 200:
            break
        print(f"Yükleme denemesi {deneme_no + 1} başarısız ({kod}), tekrar deneniyor...", file=sys.stderr, flush=True)
        time.sleep(5 * (deneme_no + 1))
    if kod != 200:
        hata(f"Instagram video yüklemesi başarısız ({kod}): {govde[:400].decode(errors='replace')}")

    print("Instagram videoyu işliyor...", flush=True)
    for _ in range(120):
        s = ig_istek(kap_id, fields="status_code,status")
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED") or "error" in s:
            hata(f"Instagram videoyu işleyemedi: {s.get('status') or ig_hata_metni(s)}")
        time.sleep(5)
    else:
        hata("Instagram işleme 10 dakikada bitmedi; kapsayıcı 24 saat geçerli, sonra tekrar dene.")
    if kuru:
        print(f"KURU DENEME: video yüklendi ve işlendi (kapsayıcı {kap_id}), YAYINLANMADI.")
        return {}

    d = ig_istek(f"{uid}/media_publish", "POST", creation_id=kap_id)
    if "error" in d:
        hata(f"Instagram yayınlamadı: {ig_hata_metni(d)}")
    mid = d["id"]
    bilgi = ig_istek(mid, fields="permalink")
    url = bilgi.get("permalink", f"https://www.instagram.com/{ayar('INSTAGRAM_KULLANICI', 'sonunuizletr')}/")
    print(f"Yayınlandı: {url}" + (" (deneme Reels'i: takipçilere gösterilmez)" if deneme else ""))
    if paket.get("ilkYorum"):
        y = ig_istek(f"{mid}/comments", "POST", message=paket["ilkYorum"])
        print("İlk yorum eklendi." if "id" in y else f"İlk yorum eklenemedi: {ig_hata_metni(y)}")
    return {"id": mid, "url": url, "gizlilik": "deneme" if deneme else "public"}


# ---------------------------------------------------------------- TikTok
TT_API = "https://open.tiktokapis.com/v2"
TT_KAPSAM = "user.info.basic,video.publish,video.upload"


def tt_yonlendirme() -> str:
    return ayar("TIKTOK_REDIRECT_URI", "http://127.0.0.1:8765/callback")


def tt_token_yolu() -> Path:
    return KOK / ayar("TIKTOK_TOKEN_FILE", "gizli/tiktok_token.json")


def tt_token_kaydet(tok: dict) -> dict:
    tok["bitis"] = time.time() + int(tok.get("expires_in", 86400)) - 120
    if tok.get("refresh_expires_in"):
        tok["yenileme_bitis"] = time.time() + int(tok["refresh_expires_in"]) - 3600
    yol = tt_token_yolu()
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(json.dumps(tok, indent=2), encoding="utf-8")
    return tok


def tt_token_iste(**alan) -> dict:
    alan.update(client_key=ayar("TIKTOK_CLIENT_KEY"), client_secret=ayar("TIKTOK_CLIENT_SECRET"))
    kod, _, govde = istek(f"{TT_API}/oauth/token/", urllib.parse.urlencode(alan).encode(),
                          {"Content-Type": "application/x-www-form-urlencoded", "Cache-Control": "no-cache"})
    try:
        d = json.loads(govde)
    except ValueError:
        d = {}
    if kod != 200 or "access_token" not in d:
        hata(f"TikTok token alınamadı ({kod}): {d.get('error', '')} {d.get('error_description', govde[:300])}")
    return d


def tt_baglan() -> dict:
    """Tarayıcıda TikTok girişi (kullanıcı kendisi yapar). Desktop PKCE: code_challenge = SHA256 hex."""
    if not (ayar("TIKTOK_CLIENT_KEY") and ayar("TIKTOK_CLIENT_SECRET")):
        hata(KURULUM["tiktok"], 2)
    yon = tt_yonlendirme()
    u = urllib.parse.urlparse(yon)
    dogrulayici = secrets.token_urlsafe(48)
    durum = secrets.token_urlsafe(16)
    url = "https://www.tiktok.com/v2/auth/authorize/?" + urllib.parse.urlencode({
        "client_key": ayar("TIKTOK_CLIENT_KEY"), "scope": TT_KAPSAM, "response_type": "code",
        "redirect_uri": yon, "state": durum,
        "code_challenge": hashlib.sha256(dogrulayici.encode()).hexdigest(), "code_challenge_method": "S256",
    })
    sonuc: dict = {}

    class Isleyici(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if "code" in q or "error" in q:
                sonuc.update({k: v[0] for k, v in q.items()})
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write("<h2>TikTok bağlantısı tamam, bu sekmeyi kapatabilirsin.</h2>".encode())

        def log_message(self, *a):
            pass

    sunucu = http.server.HTTPServer((u.hostname, u.port or 80), Isleyici)
    sunucu.timeout = 5
    print("Tarayıcıda TikTok girişi açılıyor. Açılmazsa bu adresi aç:\n" + url, flush=True)
    webbrowser.open(url)
    bitis = time.time() + 300
    while not sonuc and time.time() < bitis:
        sunucu.handle_request()
    sunucu.server_close()
    if not sonuc:
        hata("5 dakika içinde TikTok girişi tamamlanmadı.")
    if "error" in sonuc or sonuc.get("state") != durum:
        hata(f"TikTok girişi reddedildi: {sonuc.get('error_description') or sonuc.get('error', 'state uyuşmadı')}")
    tok = tt_token_kaydet(tt_token_iste(code=sonuc["code"], grant_type="authorization_code",
                                        redirect_uri=yon, code_verifier=dogrulayici))
    print(f"TikTok bağlandı (izinler: {tok.get('scope')}) → {tt_token_yolu().relative_to(KOK)}")
    return tok


def tt_erisim() -> str:
    yol = tt_token_yolu()
    tok = json.loads(yol.read_text(encoding="utf-8")) if yol.exists() else None
    if not tok:
        hata("TikTok bağlı değil: python tools/yayinla.py --baglan tiktok", 2)
    if tok.get("bitis", 0) > time.time():
        return tok["access_token"]
    if tok.get("yenileme_bitis", time.time() + 1) <= time.time():
        hata("TikTok oturumunun süresi doldu: python tools/yayinla.py --baglan tiktok", 2)
    yeni = tt_token_iste(grant_type="refresh_token", refresh_token=tok["refresh_token"])
    return tt_token_kaydet({**tok, **yeni})["access_token"]


def tt_post(yol: str, govde: dict, erisim: str) -> dict:
    kod, _, g = istek(f"{TT_API}/{yol}", json.dumps(govde).encode(),
                      {"Authorization": f"Bearer {erisim}", "Content-Type": "application/json; charset=UTF-8"}, "POST")
    try:
        d = json.loads(g)
    except ValueError:
        d = {"error": {"code": f"http_{kod}", "message": g[:300].decode(errors="replace")}}
    hata_ = d.get("error") or {}
    if kod != 200 or (hata_.get("code") not in (None, "ok")):
        d["_hata"] = f"{hata_.get('code')}: {hata_.get('message')} ({kod})"
    return d


def tt_yaratici(erisim: str) -> dict:
    d = tt_post("post/publish/creator_info/query/", {}, erisim)
    if d.get("_hata"):
        hata(f"TikTok hesap bilgisi alınamadı: {d['_hata']}")
    return d["data"]


def tiktok_yukle(slug: str, paket: dict) -> dict:
    """Varsayılan (TIKTOK_MOD=dogrudan): doğrudan paylaşım, gizlilik TIKTOK_GIZLILIK (vars. SELF_ONLY).
    Denetlenmemiş uygulama doğrudan paylaşımı yalnızca GİZLİ (private) TikTok hesabına yapabilir.
    TIKTOK_MOD=taslak → video TikTok uygulamasına taslak gider (telefondan paylaşılır)."""
    erisim = tt_erisim()
    video = hikaye_dir(slug) / paket["video"]
    if not video.exists():
        hata(f"Video yok: {video}")
    kapak = hikaye_dir(slug) / paket["kapak"] if paket.get("kapak") else None
    kapak_karesi = ayar("TIKTOK_KAPAK_KARESI", "1") != "0" and kapak is not None and kapak.exists()
    if kapak_karesi:
        print("Kapak videonun ilk karesine ekleniyor...", flush=True)
        video = kapakli_video(video, kapak)
    boyut = video.stat().st_size
    # TikTok parça kuralı: parça 5-64 MB, adet = boyut // parça, kalan son parçaya eklenir (son parça ≤128 MB)
    parca = boyut if boyut <= 64 * 1024 * 1024 else 32 * 1024 * 1024
    adet = max(1, boyut // parca)
    kaynak = {"source": "FILE_UPLOAD", "video_size": boyut, "chunk_size": parca, "total_chunk_count": adet}
    taslak = ayar("TIKTOK_MOD", "dogrudan") == "taslak"

    if taslak:
        d = tt_post("post/publish/inbox/video/init/", {"source_info": kaynak}, erisim)
        gizlilik = "taslak"
    else:
        bilgi = tt_yaratici(erisim)
        secenek = bilgi.get("privacy_level_options") or []
        gizlilik = paket.get("gizlilik") if paket.get("gizlilik") in secenek else ayar("TIKTOK_GIZLILIK", "SELF_ONLY")
        if gizlilik not in secenek:
            hata(f"TikTok bu gizliliğe izin vermiyor: {gizlilik}. Seçenekler: {secenek}")
        post = {
            "title": paket.get("aciklama", "")[:2200], "privacy_level": gizlilik,
            "disable_comment": bool(bilgi.get("comment_disabled")), "disable_duet": bool(bilgi.get("duet_disabled")),
            "disable_stitch": bool(bilgi.get("stitch_disabled")),
            "video_cover_timestamp_ms": 0 if kapak_karesi else int(float(paket.get("kapakSaniye") or 0) * 1000),
        }
        d = tt_post("post/publish/video/init/", {"post_info": post, "source_info": kaynak}, erisim)
    if d.get("_hata"):
        ek = (" | Denetlenmemiş uygulama yalnızca gizli hesaba doğrudan paylaşabilir; TIKTOK_MOD=taslak kullan "
              "ya da TikTok hesabını gizliye al.") if "unaudited" in d["_hata"] else ""
        hata(f"TikTok yükleme başlatılamadı: {d['_hata']}{ek}")
    yayin_id, adres = d["data"]["publish_id"], d["data"]["upload_url"]

    print(f"Yükleniyor: {video.name} ({boyut / 1e6:.1f} MB, {adet} parça)", flush=True)
    veri = video.read_bytes()
    for i in range(adet):
        bas = i * parca
        bit = boyut - 1 if i == adet - 1 else bas + parca - 1
        kod, _, g = istek(adres, veri[bas:bit + 1], {
            "Content-Type": "video/mp4", "Content-Length": str(bit - bas + 1),
            "Content-Range": f"bytes {bas}-{bit}/{boyut}",
        }, "PUT", 900)
        if kod not in (200, 201, 206):
            hata(f"TikTok video yüklemesi başarısız (parça {i + 1}/{adet}, {kod}): {g[:300].decode(errors='replace')}")

    print("TikTok videoyu işliyor...", flush=True)
    for _ in range(120):
        s = tt_post("post/publish/status/fetch/", {"publish_id": yayin_id}, erisim)
        if s.get("_hata"):
            hata(f"TikTok durum alınamadı: {s['_hata']}")
        st = s["data"].get("status")
        if st in ("PUBLISH_COMPLETE", "SEND_TO_USER_INBOX"):
            break
        if st == "FAILED":
            hata(f"TikTok yayını başarısız: {s['data'].get('fail_reason')}")
        time.sleep(5)
    else:
        hata(f"TikTok işleme 10 dakikada bitmedi (publish_id {yayin_id}); uygulamadan kontrol et.")
    kullanici = ayar("TIKTOK_KULLANICI", "sonunuizletr")
    ids = s["data"].get("publicaly_available_post_id") or []
    url = f"https://www.tiktok.com/@{kullanici}/video/{ids[0]}" if ids else f"https://www.tiktok.com/@{kullanici}"
    print("Taslak TikTok uygulamasına gönderildi; bildirime dokunup paylaş." if st == "SEND_TO_USER_INBOX"
          else f"Yayınlandı ({gizlilik}): {url}")
    return {"id": ids[0] if ids else yayin_id, "url": url, "gizlilik": gizlilik}


# ---------------------------------------------------------------- Diğer platformlar
KURULUM = {
    "instagram": (
        "Instagram bağlı değil. .env içine INSTAGRAM_ACCESS_TOKEN (Meta uygulaması → Instagram API →\n"
        "  Unified login → Generate token) ve INSTAGRAM_USER_ID yaz."
    ),
    "tiktok": (
        "TikTok bağlı değil. developers.tiktok.com uygulamasının (Sandbox) Client key/secret'ını .env'e\n"
        "  TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET olarak yaz, sonra: python tools/yayinla.py --baglan tiktok"
    ),
}


def main():
    for akis in (sys.stdout, sys.stderr):
        akis.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    kuru = "--kuru" in args
    args = [a for a in args if a != "--kuru"]
    if len(args) == 2 and args[0] == "--baglan":
        if args[1] == "youtube":
            yt_baglan(yt_istemci())
        elif args[1] == "tiktok":
            tt_baglan()
        else:
            hata(KURULUM.get(args[1], f"Bilinmeyen platform: {args[1]}"), 2)
        return
    if args == ["--bilgi", "tiktok"]:
        b = tt_yaratici(tt_erisim())
        print(json.dumps({k: b.get(k) for k in ("creator_username", "creator_nickname", "privacy_level_options",
                                                 "max_video_post_duration_sec")}, ensure_ascii=False))
        return
    if len(args) != 2:
        hata(__doc__)
    slug, platform = args
    if platform not in ("youtube", "instagram", "tiktok"):
        hata(f"Bilinmeyen platform: {platform}")
    paket_yolu = hikaye_dir(slug) / "yayin" / platform / "paket.json"
    if not paket_yolu.exists():
        hata(f"Yayın paketi yok: {paket_yolu}. Önce sosyal medya ekibini çalıştır.")
    paket = oku_json(paket_yolu)
    if paket.get("yayin"):
        hata(f"Bu paket zaten yayınlandı: {paket['yayin'].get('url')}")
    if platform == "instagram":
        sonuc = instagram_yukle(slug, paket, kuru)
        if kuru:
            return
    elif platform == "youtube":
        if kuru:
            hata("--kuru yalnızca instagram için.")
        sonuc = youtube_yukle(slug, paket)
    else:
        if kuru:
            hata("--kuru yalnızca instagram için.")
        sonuc = tiktok_yukle(slug, paket)
    paket["yayin"] = {**sonuc, "zaman": datetime.now().isoformat(timespec="seconds")}
    paket["durum"] = "taslakta" if sonuc.get("gizlilik") == "taslak" else "yayinlandi"
    yaz_json(paket_yolu, paket)
    print("paket.json güncellendi.")


if __name__ == "__main__":
    main()
