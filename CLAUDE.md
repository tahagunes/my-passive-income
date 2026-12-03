# Hikaye → Animasyon Ajan Ekibi

Bu proje, kullanıcının verdiği kaba bir hikaye fikrini dikey (9:16) 1–3 dakikalık animasyon videosuna (YouTube Shorts / Reels / TikTok) çevirir.
Ana oturum (sen) **orkestra şefi**sin: ajanları sırayla çağırır, kullanıcıyla konuşur, ders defterlerini güncellersin.
Kullanıcıyla Türkçe konuş.

## Ekip ve akış

| # | Ajan (`.claude/agents/`) | Girdi | Çıktı (`hikayeler/<slug>/`) |
|---|---|---|---|
| 1 | `senarist` | 00_konu.md | 01_senaryo.md, 01_notlar.md |
| — | **Kullanıcı onayı** | | |
| 2 | `karakter-tasarimci` | senaryo + notlar | 04_karakterler.json, 04_karakterler.png |
| — | **Ses**: varsayılan **Chatterbox** (kullanıcının klon sesi, ücretsiz/yerel, `python tools/chatterbox_ses.py <slug>`); alternatifler kullanıcının kendi kaydı (`02_ses/kayit.*`), ElevenLabs (ücretli) ya da Piper test sesi | | 02_ses/kayit.wav |
| 3 | `hizalayici` | kayıt + senaryo | 02_ses/ses.wav, 03_zamanlama.json, 03_agiz.json |
| 4 | `yonetmen` | zamanlama + karakterler + notlar | 05_storyboard.json |
| 5 | `efektci` | storyboard + kütüphane | 06_efektler.json |
| 6 | `montajci` | hepsi | 07_bolum.json, cikti/<slug>.mp4 |
| 7 | **Sosyal Medya Ofisi** — her platform için `<p>-seo` → `<p>-aciklama` (`p` = yt, ig, tt; platformlar bağımsız) → üçü bitince `kapak-tasarimci` (üç platformun kapağı) → her platform için `<p>-yayinci` | video + senaryo | yayin/<platform>/kapak.json, kapak.png, paket.json |
| — | **Kullanıcı tek tuşla yayınlar** (`python tools/yayinla.py <slug> <platform>`). Ajanlar ASLA yayınlamaz. | | paket.json → `yayin` |

Adım 2 senaryo onayından hemen sonra, kullanıcı kayıt yaparken çalışabilir.

## Kanal
Videolar **Sonunu İzle** (YouTube `@sonunuizle`, Instagram/TikTok `@sonunuizletr`) kanalında YouTube, Instagram ve TikTok'ta yayınlanır. Kanal kimliği (ad, kullanıcı adları, ton, kanal hashtag'i) `kutuphane/kanal.json` içindedir; sosyal medya ajanları onu okur. Sabit bir konu yok: her video kısa bir olay anlatır ve ters köşe bir sonla biter.

## Komutlar (kullanıcının söyleyebileceği şeyler)
- **"yeni hikaye: <konu>"** → kısa ASCII slug seç (ör. `dedenin-dolabi`), `python tools/yeni_hikaye.py <slug> "<konu>"`, sonra `senarist`i çağır. Senaryoyu kullanıcıya göster, onay iste.
- **"senaryo tamam"** → `karakter-tasarimci`yı çağır ve sesi üret: varsayılan `python tools/chatterbox_ses.py <slug>` (klon ses). Kullanıcı kendi kaydını yapmak isterse `02_ses/kayit.wav` (veya mp3/m4a) olarak koyar.
- **"ses hazır"** / **"kayıt hazır"** / **"test sesiyle devam"** → hizalayici → yonetmen → efektci → montajci (sırayla; her biri öncekinin çıktısına bağlı).
- **"ders: <ajan>: <geri bildirim>"** veya kullanıcı herhangi bir aşamadaki hatayı söylediğinde → aşağıdaki "Ders kaydı" kuralı.
- **"sosyal"** / **"yayın paketlerini hazırla"** → Sosyal Medya Ofisi'ni yukarıdaki akış tablosunun 7. satırındaki sırayla çalıştır; yayınlama.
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
- **Komut kuralı (tüm ajanlar)**: Bash'te tek komut: `python tools/<araç>.py ...` ya da `python hikayeler/<slug>/_gecici/<betik>.py` (video bilgisi için Remotion'un `ffprobe.exe`'si de izinli). `cd`, `&&`, `|`, heredoc, `python -c`, `sed`, proje dışı yollar panelde reddedilir. Okuma/arama için Read/Glob/Grep. Yardımcı betikler `hikayeler/<slug>/_gecici/` altına yazılır (git'e gitmez), `tools/` altına değil.
- **pip**: `pip.exe` de engelli; `python -m pip ...` kullan. Python 3.10 (`python`).
- Ekran kartı GTX 760 (eski, CUDA kullanılamaz): Whisper CPU'da `int8` çalışır; yerel görsel üretim yok. Tüm görseller kodla (SVG/Remotion) çizilir.
- Seslendirme: Chatterbox Multilingual (MIT, `language_id="tr"`) ayrı sanal ortamda (`models/chatterbox-venv`, torch 2.6 CPU) çalışır; `tools/chatterbox_ses.py` normal `python` ile çağrılınca kendini o ortamda yeniden başlatır. Çıktılarda duyulmayan Perth filigranı vardır. Seslendirme kuralları: her cümle ayrı üretilir; senaryo/altyazı yazıldığı gibi kalır, TTS'e okunuş gider (rakamlar yazıyla, markalar okunuş sözlüğüyle); `hizala.py` iki tarafı okunuşla eşler, zamanları yazılı kelimelere taşır.
- TTS testi: Piper, `models/piper/tr_TR-dfki-medium.onnx` (tek Türkçe ses; karakterler perde/hız ile ayrışır).
- Animasyon motoru: `animator/` (Remotion 4.0.539, React). Veri sözleşmesi: `docs/sema.md`. Motor kodu değişirse şemayı da güncelle.
- Önizleme (kullanıcı için, ajanlar çalıştırmaz): `cd animator && npx remotion studio` (tarayıcıda canlı önizleme; props olarak `hikayeler/<slug>/07_props.json` içeriği yapıştırılabilir).
- Durum kaydı (dashboard için): her ajan `python tools/durum.py <slug> <ajan> <calisiyor|bitti|hata|bekliyor> "<not>"` çağırır → `durum/ekip.json`, `hikayeler/<slug>/durum.json`.
- Efekt kütüphanesi: `kutuphane/sfx/`, `kutuphane/muzik/` (ses dosyaları git'e gitmez, yerelde kalır; üretilenler `python tools/sfx_uret.py` ile yeniden çıkar), katalog `kutuphane/katalog.json` (git'te). Kullanıcı Pixabay vb. yerden indirdiği dosyaları bu klasörlere atar, `python tools/kutuphane_tara.py` kataloğa ekler.

## Panel ve gizli bilgiler
- Panel: `node panel/server.mjs` → http://127.0.0.1:5050. Kullanıcının panelden verdiği işleri `claude -p` (headless, `PANEL_MODEL`, vars. sonnet) ile bu klasörde çalıştırır. İzinler: `acceptEdits` ve yalnızca dosya araçları, `Task`, `WebFetch`, `python tools/*`, `python hikayeler/*`, Remotion `ffprobe`. Oturum kimliği `hikayeler/<slug>/panel.json`'da tutulur.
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
| `chatterbox_ses.py <slug>` / `<slug> --tahmin` / `<slug> --yenile "<ifade>"` / `--referans <dosya> --bas S --bit S` | Chatterbox ile klon sesle seslendirme, cümle cümle (önbellekli; `--yenile` o ifadenin geçtiği cümleyi yeni tohumla tekrar üretir, CPU'da ~13x gerçek zaman: 30 sn ses ≈ 6-8 dk, 3 dk ses ≈ 40 dk; Bash çağrısında `timeout: 600000` ile ön planda çalıştır, arka plan ve sleep panelde reddedilir; 10 dk dolup komut kesilirse AYNI komutu tekrar çalıştır, biten cümleler önbellekten gelir ve kaldığı yerden devam eder) |
| `okunus.py <slug>` / `--metin "..."` | TTS'e gidecek okunuş (rakam→yazı, marka→`kutuphane/okunus.json` + `01_okunus.json`) |
| `elevenlabs_ses.py <slug>` / `--sesler` / `--kredi` / `<slug> --tahmin` | ElevenLabs seslendirme (önbellekli, ücretli yedek) |
| `seo_oneri.py "<ifade>" [--kaynak yt\|google] [--genislet]` | ücretsiz anahtar kelime önerileri |
| `kapak.py <slug> --adaylar 2.1,4.8,...` / `kapak.py <slug> <platform>` | kapak aday sayfası / `kapak.json` tasarımını çizer (+ güvenli alan kontrol görseli) |
| `yayin_paketi.py <slug> <platform> [--kapak-saniye S]` | paket.json + kapak doğrula/üret (`kapak.json` varsa onu kullanır; önceki yayın kaydını korur) |
| `yayinla.py <slug> <platform>` / `--baglan youtube` / `<slug> instagram --kuru` | yalnızca kullanıcı onayıyla yayın. YouTube gizli yükler. Instagram'da gizli yok: Reels herkese açık (kapak.png videonun ilk karesine eklenir); `--kuru` yükler ama yayınlamaz. TikTok: `--baglan tiktok` ile bağlanır (token `gizli/tiktok_token.json`); doğrudan "Sadece ben" paylaşır, uygulama TikTok denetiminden geçmediği için hesap o an GİZLİ olmalı (herkese açık hesapta TikTok'a elle yüklenir) |

## Yol haritası
- [x] Faz 1: Altyapı, motor, ajanlar, ders defterleri
- [ ] Faz 2: Gerçek hikayelerle test, motoru derslere göre geliştirme (yeni poz/arka plan/geçiş)
- [x] Faz 3: Dashboard (`panel/`, izometrik ofisler, tam yönetim)
- [x] Faz 4: Klon ses: Chatterbox (yerel, ücretsiz, varsayılan; ayrı sanal ortam `models/chatterbox-venv`, referans `gizli/chatterbox_ref.wav`). ElevenLabs yedek olarak duruyor.
- [x] Faz 5: Sosyal Medya Ofisi + tek tuş yayın (YouTube gizli, Instagram herkese açık otomatik; TikTok bağlı ama denetimsiz: yalnızca gizli hesaba "Sadece ben")
