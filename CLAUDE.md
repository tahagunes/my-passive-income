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
| — | **Kullanıcı sesini kaydeder** → `02_ses/kayit.wav` (veya "test sesiyle devam") | | |
| 3 | `hizalayici` | kayıt + senaryo | 02_ses/ses.wav, 03_zamanlama.json, 03_agiz.json |
| 4 | `yonetmen` | zamanlama + karakterler + notlar | 05_storyboard.json |
| 5 | `efektci` | storyboard + kütüphane | 06_efektler.json |
| 6 | `montajci` | hepsi | 07_bolum.json, cikti/<slug>.mp4 |

Adım 2 senaryo onayından hemen sonra, kullanıcı kayıt yaparken çalışabilir.

## Komutlar (kullanıcının söyleyebileceği şeyler)
- **"yeni hikaye: <konu>"** → kısa ASCII slug seç (ör. `dedenin-dolabi`), `python tools/yeni_hikaye.py <slug> "<konu>"`, sonra `senarist`i çağır. Senaryoyu kullanıcıya göster, onay iste.
- **"senaryo tamam"** → `karakter-tasarimci`yı çağır, kullanıcıya `01_senaryo.md`'yi okuyup `02_ses/kayit.wav` (veya mp3/m4a) olarak kaydetmesini söyle.
- **"kayıt hazır"** / **"test sesiyle devam"** → hizalayici → yonetmen → efektci → montajci (sırayla; her biri öncekinin çıktısına bağlı).
- **"ders: <ajan>: <geri bildirim>"** veya kullanıcı herhangi bir aşamadaki hatayı söylediğinde → aşağıdaki "Ders kaydı" kuralı.
- **"<aşama> tekrar"** → ilgili ajanı geri bildirimle tekrar çalıştır, sonra ona bağlı sonraki aşamaları da yenile.

## Ders kaydı (öğrenen ekip)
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

## Yol haritası
- [x] Faz 1: Altyapı, motor, ajanlar, ders defterleri
- [ ] Faz 2: Gerçek hikayelerle test, motoru derslere göre geliştirme (yeni poz/arka plan/geçiş)
- [ ] Faz 3: Dashboard (izometrik ofis görünümü, `durum/ekip.json`'dan beslenir)
