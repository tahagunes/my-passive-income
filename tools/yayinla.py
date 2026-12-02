"""Hazır yayın paketini platforma yükler (tek tuş yayın).

Kullanım:
  python tools/yayinla.py <slug> youtube      # paketi YouTube'a yükler
  python tools/yayinla.py --baglan youtube    # yalnızca hesap bağlantısı (OAuth) yapar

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


# ---------------------------------------------------------------- Diğer platformlar
KURULUM = {
    "instagram": (
        "Instagram otomatik yayın henüz bağlı değil. Gerekenler:\n"
        "  - Profesyonel (İşletme/İçerik Üreticisi) Instagram hesabı + bağlı Facebook Sayfası\n"
        "  - developers.facebook.com'da uygulama, 'instagram_content_publish' izni\n"
        "  - .env: INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_USER_ID ve videonun herkese açık URL'si için HERKESE_ACIK_DEPO_URL\n"
        "Şimdilik: panelden açıklamayı kopyala, videoyu indir, Instagram'a elle yükle."
    ),
    "tiktok": (
        "TikTok otomatik yayın henüz bağlı değil. Gerekenler:\n"
        "  - developers.tiktok.com'da uygulama + Content Posting API (denetlenmemiş uygulama yalnızca 'sadece ben' paylaşabilir)\n"
        "  - .env: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_ACCESS_TOKEN, TIKTOK_REFRESH_TOKEN\n"
        "Şimdilik: panelden açıklamayı kopyala, videoyu indir, TikTok'a elle yükle."
    ),
}


def main():
    for akis in (sys.stdout, sys.stderr):
        akis.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "--baglan":
        if args[1] != "youtube":
            hata(KURULUM.get(args[1], f"Bilinmeyen platform: {args[1]}"), 2)
        yt_baglan(yt_istemci())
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
    if platform != "youtube":
        hata(KURULUM[platform], 2)
    sonuc = youtube_yukle(slug, paket)
    paket["yayin"] = {**sonuc, "zaman": datetime.now().isoformat(timespec="seconds")}
    paket["durum"] = "yayinlandi"
    yaz_json(paket_yolu, paket)
    print("paket.json güncellendi.")


if __name__ == "__main__":
    main()
