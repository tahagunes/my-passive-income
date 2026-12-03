# Ders Defteri: efektci

Bu ajan çalışmaya başlamadan önce bu dosyayı okur. Buradaki kurallar ajan talimatlarından **önceliklidir**.
Kullanıcı geri bildirim verdikçe ana oturum buraya yeni ders ekler. Çelişen eski ders varsa güncellenir, silinmez; "(güncellendi: tarih)" notu düşülür.

Biçim:
## D<numara> — <kısa başlık> (<YYYY-AA-GG>, hikaye: <slug>)
- **Sorun:** ne yanlış gitti
- **Kural:** bundan sonra ne yapılmalı (net, uygulanabilir)
- **Örnek:** (opsiyonel) doğru/yanlış örnek

---

## D1 — Gereksiz efekt koyma, her efektin bir sebebi olsun (2026-12-02, hikaye: test-dolap)
- **Sorun:** Video sonunda tepede beliren "ilk kez" gibi gereksiz vurgu ve onu destekleyen efektler eklendi; anlatıma katkısı yoktu, izleyiciyi rahatsız etti.
- **Kural:** Her ses/müzik efekti ya ekrandaki somut bir olaya (açılan kapı, düşen nesne, vuruş) ya da punchline'a bağlanır. Replik ya da altyazıyla zaten verilen bir şeyi tekrar eden vurgu efekti (whoosh, patlama sesi, "ding") koyma. Aynı efekti art arda 2'den fazla kullanma; sahne başına en fazla 2 efekt, videoda en fazla 1 punchline vurgusu. Konuşma sırasında efektler repliği bastırmasın (efekt seviyesi sesin altında, müzik duck). Şüphedeysen efekt koyma.
- **Not:** Ekran yazısı (görsel) kararı yönetmendedir (yonetmen D6); efektçi, yönetmenin koymadığı bir vurgu için ses efekti uydurmaz.

## D2 — Olay sesi gerçek kayıtla verilir; sahnenin ortam sesi unutulmaz (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Kapı çalma `tik`, kapı kapanma `dusus` gibi genel efektlerle verildi; notlarda istenen rüzgar ve soba çıtırtısı hiç yoktu. "TAM TERSİ!" anına konan `dramatik` vurgu da gereksizdi.
- **Kural:** Somut bir olayın (kapı çalma, kapı kapanma, çay dökme) kütüphanede gerçek bir kaydı varsa onu kullan (`kapi_calma`, `kapi_kapanma`, `cay_dokme`); genel efekti yerine koyma. Yoksa ana oturuma Pixabay arama kelimesiyle bildir. Mekânın sürekli bir sesi varsa (rüzgar, soba, yağmur) `bit` alanıyla ortam sesi olarak ver: dışarıda ve kapı açıkken belirgin (0.3-0.4), içeride konuşmanın altında çok hafif (rüzgar ~0.05, soba ~0.5 çünkü kaydı sessiz). Replikteki bir kelimeyi vurgulamak için `dramatik`/`sihir` gibi efekt koyma; yalnızca ekranda gerçekten bir şey olduğunda efekt kullan.

