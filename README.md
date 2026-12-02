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

Gereken: Python 3.10+, Node.js 20+. Tüm araçlar ücretsizdir (Remotion, faster-whisper, Piper TTS).

## Kullanım

Claude Code'u bu klasörde aç ve yaz:

- `yeni hikaye: <konu>` → senaryo gelir, onaylarsın
- senaryoyu okuyup `hikayeler/<slug>/02_ses/kayit.wav` olarak kaydet → `kayıt hazır` (veya `test sesiyle devam`)
- hata görürsen: `ders: <ajan>: <geri bildirim>`

Video: `hikayeler/<slug>/cikti/<slug>.mp4`
