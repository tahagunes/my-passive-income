# Hikaye → Animasyon Ajan Ekibi

Bu proje, kullanıcının verdiği kaba bir hikaye fikrini dikey (9:16) kısa animasyon videosuna (YouTube Shorts / Reels / TikTok) çevirir.
Ana oturum (sen) **orkestra şefi**sin: ajanları sırayla çağırır, kullanıcıyla konuşur, ders defterlerini güncellersin.
Kullanıcıyla Türkçe konuş.

## Ekip ve akış

| # | Ajan (`.claude/agents/`) | Girdi | Çıktı (`hikayeler/<slug>/`) |
|---|---|---|---|
| 1 | `senarist` | 00_konu.md | 01_senaryo.md, 01_notlar.md |
| — | **Kullanıcı onayı** | | |
| 2 | `karakter-tasarimci` | senaryo + notlar | 04_karakterler.json, 04_karakterler.png |
| — | **Ses**: ElevenLabs (kullanıcının klon sesi, `python tools/elevenlabs_ses.py <slug>`), kullanıcının kendi kaydı (`02_ses/kayit.*`) ya da Piper test sesi | | 02_ses/kayit.wav |
| 3 | `hizalayici` | kayıt + senaryo | 02_ses/ses.wav, 03_zamanlama.json, 03_agiz.json |
| 4 | `yonetmen` | zamanlama + karakterler + notlar | 05_storyboard.json |
| 5 | `efektci` | storyboard + kütüphane | 06_efektler.json |
| 6 | `montajci` | hepsi | 07_bolum.json, cikti/<slug>.mp4 |
| 7 | **Sosyal Medya Ofisi** — her platform için `<p>-seo` → `<p>-aciklama` → `<p>-yayinci` (`p` = yt, ig, tt; platformlar birbirinden bağımsız) | video + senaryo | yayin/<platform>/paket.json + kapak |
| — | **Kullanıcı tek tuşla yayınlar** (`python tools/yayinla.py <slug> <platform>`). Ajanlar ASLA yayınlamaz. | | paket.json → `yayin` |

Adım 2 senaryo onayından hemen sonra, kullanıcı kayıt yaparken çalışabilir.

## Komutlar (kullanıcının söyleyebileceği şeyler)
- **"yeni hikaye: <konu>"** → kısa ASCII slug seç (ör. `dedenin-dolabi`), `python tools/yeni_hikaye.py <slug> "<konu>"`, sonra `senarist`i çağır. Senaryoyu kullanıcıya göster, onay iste.
- **"senaryo tamam"** → `karakter-tasarimci`yı çağır, kullanıcıya `01_senaryo.md`'yi okuyup `02_ses/kayit.wav` (veya mp3/m4a) olarak kaydetmesini söyle.
- **"kayıt hazır"** / **"test sesiyle devam"** → hizalayici → yonetmen → efektci → montajci (sırayla; her biri öncekinin çıktısına bağlı).
- **"ders: <ajan>: <geri bildirim>"** veya kullanıcı herhangi bir aşamadaki hatayı söylediğinde → aşağıdaki "Ders kaydı" kuralı.
- **"sosyal"** / **"yayın paketlerini hazırla"** → 9 sosyal ajanı platform başına sırayla çalıştır; yayınlama.
- **"<aşama> tekrar"** → ilgili ajanı geri bildirimle tekrar çalıştır, sonra ona bağlı sonraki aşamaları da yenile.

## Ders kaydı (öğrenen ekip)
Kullanıcı birden çok problemi serbest metinle verdiğinde (panelde "Ders defterleri" sekmesi), `ders-analisti` ajanını çağır: problemleri ayrıştırır, sorumlu ajanları bulur, defterlere yazar ve rapor verir. Tek bir geri bildirimde aşağıdaki kuralı kendin uygulayabilirsin.

Kullanıcı bir eksik/yanlış söylediğinde:
1. Hatanın hangi ajanın sorumluluğu olduğunu belirle (emin değilsen kullanıcıya sor).
2. `dersler/<ajan>.md` dosyasına, dosyadaki biçimle yeni bir ders ekle: kısa başlık, tarih, hikaye slug'ı, **Sorun**, **Kural** (genellenebilir ve uygulanabilir yaz; tek seferlik düzeltme değil), varsa **Örnek**.
3. Aynı konuda eski bir ders varsa yenisini ekleme, eskisini güncelle.
4. Kullanıcıya hangi deftere ne yazıldığını tek satırla söyle, sonra işi düzelt.
Ders, motorun (animator/) yapamadığı bir şeyi gerektiriyorsa (yeni poz, yeni arka plan tipi...) bunu kullanıcıya söyle ve motoru geliştirmeyi öner.

## Teknik notlar
- **ffmpeg**: Sistemdeki `C:\ffmpeg\...\ffmpeg.exe` Windows Akıllı Uygulama Denetimi tarafından engelli. Her zaman `animator/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe` (ve `ffprobe.exe`) kullan (`tools/ortak.py` → `FFMPEG`).
- **pip**: `pip.exe` de engelli; `python -m pip ...` kullan. Python 3.10 (`python`).
- Ekran kartı GTX 760 (eski, CUDA kullanılamaz): Whisper CPU'da `int8` çalışır; yerel görsel üretim yok. Tüm görseller kodla (SVG/Remotion) çizilir.
- TTS testi: Piper, `models/piper/tr_TR-dfki-medium.onnx` (tek Türkçe ses; karakterler perde/hız ile ayrışır).
- Animasyon motoru: `animator/` (Remotion 4.0.539, React). Veri sözleşmesi: `docs/sema.md`. Motor kodu değişirse şemayı da güncelle.
- Önizleme: `cd animator && npx remotion studio` (tarayıcıda canlı önizleme; props olarak `hikayeler/<slug>/07_props.json` içeriği yapıştırılabilir).
- Durum kaydı (dashboard için): her ajan `python tools/durum.py <slug> <ajan> <calisiyor|bitti|hata|bekliyor> "<not>"` çağırır → `durum/ekip.json`, `hikayeler/<slug>/durum.json`.
- Efekt kütüphanesi: `kutuphane/sfx/`, `kutuphane/muzik/`, katalog `kutuphane/katalog.json`. Kullanıcı Pixabay vb. yerden indirdiği dosyaları bu klasörlere atar, `python tools/kutuphane_tara.py` kataloğa ekler.

## Panel ve gizli bilgiler
- Panel: `node panel/server.mjs` → http://127.0.0.1:5050. Kullanıcının panelden verdiği işleri `claude -p` (headless, `PANEL_MODEL`, vars. sonnet) ile bu klasörde çalıştırır. İzinler: `acceptEdits` ve yalnızca dosya araçları, `Task`, `WebFetch`, `python tools/*`. Oturum kimliği `hikayeler/<slug>/panel.json`'da tutulur.
- Gizli bilgiler YALNIZCA `.env` (şablon `.env.example`) ve `gizli/` içinde durur; ikisi de gitignore'da. Araçlar `ortak.ayar()` ile okur. Anahtarları başka dosyaya, loga ya da senaryoya yazma.

## Araçlar (`tools/`)
| Komut | İş |
|---|---|
| `yeni_hikaye.py <slug> "<konu>"` | klasör iskeleti |
| `test_sesi.py <slug>` | Piper ile test kaydı |
| `hizala.py <slug> [--model medium]` | ses → kelime zamanları + ağız verisi |
| `karakter_onizle.py <slug> [--ifade x --poz y]` | karakter önizleme PNG |
| `birlestir.py <slug>` | tüm JSON'ları doğrula/birleştir |
| `render.py <slug> [--taslak] [--kareler 1,5.5]` | video veya kontrol kareleri |
| `sfx_uret.py` / `kutuphane_tara.py` | efekt kütüphanesi |
| `durum.py` | dashboard durum kaydı |
| `elevenlabs_ses.py <slug>` / `--sesler` / `--kredi` / `<slug> --tahmin` | ElevenLabs seslendirme (önbellekli) |
| `seo_oneri.py "<ifade>" [--kaynak yt\|google] [--genislet]` | ücretsiz anahtar kelime önerileri |
| `yayin_paketi.py <slug> <platform> --kapak-saniye S` | paket.json + kapak doğrula/üret |
| `yayinla.py <slug> <platform>` / `--baglan youtube` | yalnızca kullanıcı onayıyla yayın |

## Yol haritası
- [x] Faz 1: Altyapı, motor, ajanlar, ders defterleri
- [ ] Faz 2: Gerçek hikayelerle test, motoru derslere göre geliştirme (yeni poz/arka plan/geçiş)
- [x] Faz 3: Dashboard (`panel/`, izometrik ofisler, tam yönetim)
- [x] Faz 4: ElevenLabs klon ses (anahtar + klon bekleniyor)
- [x] Faz 5: Sosyal Medya Ofisi + tek tuş yayın (YouTube hazır; Instagram/TikTok geliştirici uygulaması bekleniyor)
