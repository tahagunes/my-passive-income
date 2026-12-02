# my-passive-income — Hikaye → Animasyon Ajan Ekibi

Kaba bir hikaye fikrini dikey (9:16) kısa animasyon videosuna (YouTube Shorts / Reels / TikTok) çeviren Claude Code ajan ekibi.

**Akış:** senarist → karakter-tasarimci → ses (Chatterbox klon ses) → hizalayici → yonetmen → efektci → montajci → `mp4` → Sosyal Medya Ofisi (SEO, açıklama, kapak, yayın paketi) → tek tuş yayın

Kanal: **Sonunu İzle** (YouTube @sonunuizle, Instagram/TikTok @sonunuizletr).

Her ajanın bir ders defteri (`dersler/`) var; geri bildirimler buraya yazılır ve ajanlar her çalışmada bunu okur.
Ayrıntılar: [CLAUDE.md](CLAUDE.md) · veri sözleşmesi: [docs/sema.md](docs/sema.md)

## Kurulum (Windows)

```powershell
python -m pip install -r requirements.txt
cd animator; npm install; cd ..
mkdir models\piper; cd models\piper; python -m piper.download_voices tr_TR-dfki-medium; cd ..\..
python tools/sfx_uret.py
```

Klon ses için Chatterbox (ücretsiz, yerel, ayrı sanal ortam):

```powershell
python -m venv models/chatterbox-venv
models\chatterbox-venv\Scripts\python.exe -m pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
models\chatterbox-venv\Scripts\python.exe -m pip install chatterbox-tts
python tools/chatterbox_ses.py --referans kendi_kaydin.m4a --bas 9.3 --bit 19.2
```

Referans 6-12 sn, tek kişi, temiz ve cümle sınırında kesilmiş olmalı; `gizli/` altına yazılır (git'e gitmez).

Gereken: Python 3.10+, Node.js 20+. Temel araçlar ücretsizdir (Remotion, faster-whisper, Chatterbox, Piper TTS); ElevenLabs isteğe bağlı ve ücretlidir.

## Panel (önerilen)

```powershell
node panel/server.mjs
```

Tarayıcıda http://127.0.0.1:5050 aç. İzometrik **Prodüksiyon** ve **Sosyal Medya** ofislerinde ajanların anlık durumunu ve günlük token kullanımını izlersin. Buradan hikaye başlatır, senaryoyu onaylar/düzelttirirsin. Ses varsayılan olarak Chatterbox klon sesiyle üretilir; istersen kendi kaydını, ElevenLabs'i ya da Piper test sesini seçersin. Videoyu üretir, geri bildirim verirsin (ders defterine yazılır), yayın paketlerini hazırlatıp **tek tuşla** yayınlarsın (YouTube gizli yükler; Instagram'da gizli paylaşım yoktur; TikTok uygulaması denetimsiz olduğu için yalnızca gizli hesaba "Sadece ben" paylaşır).

Gizli bilgiler: `.env.example` dosyasını `.env` olarak kopyala ve doldur. OAuth dosyaları `gizli/` klasörüne gider. İkisi de git'e gönderilmez.

## Kullanım (Claude Code sohbeti)

Claude Code'u bu klasörde aç; komutlar (`yeni hikaye: <konu>`, `senaryo tamam`, `ders: <ajan>: <geri bildirim>` …) [CLAUDE.md](CLAUDE.md) içinde.

Video: `hikayeler/<slug>/cikti/<slug>.mp4`
