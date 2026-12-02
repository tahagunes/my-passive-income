# my-passive-income — Hikaye → Animasyon Ajan Ekibi

Kaba bir hikaye fikrini dikey (9:16) kısa animasyon videosuna (YouTube Shorts / Reels / TikTok) çeviren Claude Code ajan ekibi.

**Akış:** senarist → (sen sesini kaydedersin) → karakter-tasarimci → hizalayici → yonetmen → efektci → montajci → `mp4`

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

Gereken: Python 3.10+, Node.js 20+. Tüm araçlar ücretsizdir (Remotion, faster-whisper, Chatterbox, Piper TTS).

## Panel (önerilen)

```powershell
node panel/server.mjs
```

Tarayıcıda http://127.0.0.1:5050 aç. İzometrik **Prodüksiyon** ve **Sosyal Medya** ofislerinde ajanların anlık durumunu ve günlük token kullanımını izlersin. Buradan hikaye başlatır, senaryoyu onaylar/düzelttirirsin. Ses için ElevenLabs, kendi kaydın ya da Piper seçersin. Videoyu üretir, geri bildirim verirsin (ders defterine yazılır), yayın paketlerini hazırlatıp **tek tuşla** yayınlarsın.

Gizli bilgiler: `.env.example` dosyasını `.env` olarak kopyala ve doldur. OAuth dosyaları `gizli/` klasörüne gider. İkisi de git'e gönderilmez.

## Kullanım (Claude Code sohbeti)

Claude Code'u bu klasörde aç ve yaz:

- `yeni hikaye: <konu>` → senaryo gelir, onaylarsın
- senaryoyu okuyup `hikayeler/<slug>/02_ses/kayit.wav` olarak kaydet → `kayıt hazır` (veya `test sesiyle devam`)
- hata görürsen: `ders: <ajan>: <geri bildirim>`

Video: `hikayeler/<slug>/cikti/<slug>.mp4`
