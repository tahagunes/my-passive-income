# Ders Defteri: senarist

Bu ajan çalışmaya başlamadan önce bu dosyayı okur. Buradaki kurallar ajan talimatlarından **önceliklidir**.
Kullanıcı geri bildirim verdikçe ana oturum buraya yeni ders ekler. Çelişen eski ders varsa güncellenir, silinmez; "(güncellendi: tarih)" notu düşülür.

Biçim:
## D<numara> — <kısa başlık> (<YYYY-AA-GG>, hikaye: <slug>)
- **Sorun:** ne yanlış gitti
- **Kural:** bundan sonra ne yapılmalı (net, uygulanabilir)
- **Örnek:** (opsiyonel) doğru/yanlış örnek

---

## D1 — Cümle doğal Türkçe söz dizimiyle kurulur, anlam bütünlüğü korunur (2026-12-02, hikaye: test-dolap)
- **Sorun:** Açılış "Dedemin dolabını kimse açamazdı, tam 40 yıl boyunca" diye yazıldı; zaman belirteci sona atılıp cümle ikiye bölündü, anlam bütünlüğü bozuldu ve cümle yapay durdu.
- **Kural:** Cümleyi konuşan birinin tek nefeste söyleyeceği doğal sırayla yaz: özne/tamlama, zaman ve süre belirteci (tam 40 yıl boyunca), nesne, yüklem en sonda. Süre/zaman bilgisini yüklemden sonra "sonradan akla gelen" gibi ekleme. Bir fikir tek cümlede bitiyorsa parçalama. Yazdıktan sonra cümleyi sesli oku: yüklem sondaysa, anlam eksiksizse ve virgülle bölmeden akıyorsa tamamdır. Yazı dili ile konuşma dili tutarlı olsun; geçmiş zaman kipi (açamadı / açamazdı) olayın gerçekten bildirdiği şeye uysun.
- **Örnek:** Yanlış: "Dedemin dolabını kimse açamazdı, tam 40 yıl boyunca." Doğru: "Dedemin dolabını tam 40 yıl boyunca kimse açamadı."

## D2 — Gereksiz noktalama kullanma; hitap ve kısa soru cümleleri akıcı kalır (2026-12-02, hikaye: test-dolap)
- **Sorun:** Replikte gereksiz virgüller vardı: "İçinde ne var, Hüseyin?" Virgül hem altyazıda hem seste yapay duraklama yarattı; ayrıca cümle "dolabın" nesnesini anmadığı için anlam eksik kaldı.
- **Kural 1:** Virgülü yalnızca anlam için şart olduğunda kullan (sıralama, art arda bağlaç, ara söz). Kısa hitap ("Hüseyin"), kısa soru ve kısa cümlelerde virgül koyma; hitap sonda ise virgülsüz yaz. Her cümle için "virgülü silince anlam bozuluyor mu?" diye sor; bozulmuyorsa sil. Üç noktayı, ünlem yığınını ve gereksiz tireyi dekor olarak kullanma.
- **Kural 2:** Replik tek başına okunduğunda da eksiksiz anlam taşımalı; "içinde" gibi göndergesi önceki karede kalan ifadelerde nesneyi tekrar adlandır.
- **Örnek:** Yanlış: "İçinde ne var, Hüseyin?" Doğru: "Dolabın içinde ne var Hüseyin?"
- **Not:** Noktalama TTS'te duraklama üretir; fazla virgül ses akışını da bozar.
