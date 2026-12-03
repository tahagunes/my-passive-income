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

## D3 — Diyalog birbirine bağlanır: her replik öncekinin üzerine kurulur, konu sıçramaz (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Replikler birbirinden kopuk durdu. Karakterler birbirini dinlemiyor gibiydi; her biri kendi cümlesini söyledi, konu bir cümleden ötekine atladı (ör. atölye sıcaklığından odun hesabına, oradan yatırıma).
- **Kural:** Her replik, bir önceki repliğin söylediği şeye doğrudan karşılık vermeli ya da onun bir kelimesini/fikrini devralmalı (soruya cevap, söze itiraz, cümleyi tamamlama, "Ne yapmışsın?" → "...yaptım" gibi). Bir sahnede tek bir ana konu ilerler; yeni konuya geçmeden önce eldeki konu bir cevapla kapanmalı ve geçiş bir bağ cümlesiyle (neden/bu yüzden/peki) yapılmalı. Replikler arası konu atlaması, karşılıksız soru ve havada kalan cevap yasak. Yazdıktan sonra her replik çiftini kontrol et: ikinci replik, ilkini okumamış biri için anlamsız kalıyor mu? Kalıyorsa bağı kur. Kısa süre için replik sayısını azaltmak, bağı koparmanın gerekçesi olamaz; az ama kesintisiz konuş.
- **Örnek:** Yanlış: "Senin atölye hep sıcak." / "Ben yazın on saat çalıştım." Doğru: "Senin atölye hep sıcak." / "Sıcak çünkü yazın on saat çalışıp odununu hazırladım."

## D4 — Her replik gerçek hayatta söylenebilir, mantıklı ve bağlamı kendi içinde tam olmalı (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Tek tek replikler mantıksız/yapay kaldı: "Buralardan geçiyordum. Senin atölye hep sıcak." (atölye "hep sıcak" diye ziyaret gerekçesi olmaz, geçerken uğramakla bağı zayıf), "İstersen sana da bu kış hiç çalışmayacağın kadar pay ayırırım." (yapay, kimse böyle konuşmaz), "Sobanın yanında bir ay kalabilir miyim?" (insanlar böyle istemez; "yanında bir kişilik yer var mı" gibi doğal bir ricaydı), "Kalırsın ama kurabiyeleri saydım." (espri bir şeye bağlanmadığı için havada kaldı).
- **Kural 1 (gerçeklik testi):** Her replik için "gerçek bir insan bu durumda bunu bu kelimelerle söyler mi?" diye sor. Söylemezse günlük konuşmadaki kalıpla değiştir (ör. "yer var mı", "bir şey yapabilir miyim", "sana da ortak olayım"). Kitap dili, hesap-kitap dili ve slogan gibi cümleler (kadar pay ayırırım, kışı geçirecek miktar vb.) yasak; teklif/rica somut ve sade söylensin.
- **Kural 2 (gerekçe tutarlılığı):** Bir karakterin geliş/davranış gerekçesi cümleyle uyumlu olmalı. Gerekçe ile ipucu aynı cümlede çelişmesin; ipucu replikle değil durumla (mont, çanta, tutum) verilsin ya da gerekçe ipucuyla birlikte doğal çıksın.
- **Kural 3 (espri/kapanış bağlanır):** Kapanış esprisi, sahnede daha önce kurulmuş somut bir şeye (ör. kurabiyeler, ekmek) bağlanmalı; "saydım" gibi eksik kalan yüklem ya da sebep-sonuç boşluğu bırakma. Şaka iki yanını da cümle içinde taşımalı: ne için, neden. Gerekiyorsa kapanıştan önceki replikte kurulumu (kurabiyeyi anan cümleyi) önce yap, sonra espriyi onun üzerine kur.
- **Kural 4 (nedensiz detay yok, güncellendi: 2026-12-03):** Konuşmada nedensiz çıkan somut detay (sayı, miktar, nesne) kullanma. Bir karakter bir şeyi ancak konuşmanın o anki akışı ona götürüyorsa anar. "Kavanozda 12 kurabiye var" gibi kimsenin söylemeyeceği sayı vermeleri yasak; sayı espri malzemesi olacaksa bile önce doğal bir sebeple ortaya çıkmalı. Kapanış espirisi sayıya/sayıma değil, sahnedeki duruma ve karakter ilişkisine dayansın (ör. aynı masadaki çay, ekmek).
- **Kural 5 (anlaşılır hüküm cümlesi, güncellendi: 2026-12-03):** "Zaten kabul etmesen iyi ettin" gibi dolaylı, ters çevrilmiş, hangi şeyi kastettiği belirsiz cümleler kurma; izleyici ilk duyuşta anlamalı. Ters köşe sürprizi yapan cümle, neyin neden iyi olduğunu açıkça söylesin ("Ben de aynı şeye yatırım yaptım ve çoğunu kaybettim" gibi doğrudan itiraf). Sürpriz, cümlenin kendisinde değil olayın gerçeğindedir; cümle sade kalır.
- **Kural 6 (espri kendi içinde anlaşılır, güncellendi: 2026-12-03):** Kapanış espirisi sahnenin önceki akışını bilmeyen biri tek başına duysa da gülünç/anlaşılır olmalı. Esprinin ihtiyacı olan kurulumu (neden kurabiye, neden saymak) yapmıyorsan o esprisi kullanma; daha basit, doğal ve ilişkiye dayalı bir kapanış seç.
- **Kural 7 (zorlama laf oyunu yok, güncellendi: 2026-12-03):** Önceki repliklerdeki sözleri alıp zorla ters çeviren/birleştiren kapanış ("parayı çalıştırdın ya şimdi odunu sen taşı") mantık zinciri kurmaz; yapay durur. Kapanış, önceki cümlenin doğal mantıklı devamı olmalı: soru sorulduysa onun cevabı, rica edildiyse kabul/ret + sebebi, ters köşe yaşandıysa karakterin o duruma sıcak, sade tepkisi. Kapanışta kimseye iş yükleme, intikam/laf sokma gibi sahneden çıkmayan hamleler yapma. Kapanış tek başına okunduğunda "bu cevap bu soruya uyuyor mu?" testinden geçmeli; geçmiyorsa en yalın, insani cevabı yaz (ör. rica kabulü + sıcak bir ikram).

## D8 — Bağımsız iki yargıyı virgülle yapıştırma; her fiil kendi öznesine/nesnesine bağlanır (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** "Otur şöyle, çay hazır ekmeği de bölüşürüz." Cümlede iki bağımsız yargı virgülle yapıştırıldı ("çay hazır" bir durum, "ekmeği de bölüşürüz" bir eylem); "de" neyin yanında ekmeğin geldiğini bağlamıyor, duraklama TTS'te yapay.
- **Kural:** Bir cümle tek bir fikir taşısın. Hazır olan şeyi ve yapılacak eylemi ya iki kısa cümleye bölüp her birini tam kur ("Çay hazır. Gel ekmeği de bölüşelim.") ya da bağlaçla bağla ("Çay hazır, gel ekmeği de bölüşelim."). Virgülle bağımsız iki yargıyı yapıştırma; "de/da" kullanıyorsan neyin üstüne eklendiğini cümle içinde ver. Kapanış repliği, sahnedeki gerçek eylemlerle (çay koyma, ekmek bölme) çelişmemeli ve davet eden bir fiille (gel, otur, al) bitmeli.
- **Örnek:** Yanlış: "Otur şöyle, çay hazır ekmeği de bölüşürüz." Doğru: "Var tabii. Otur şöyle. Çay hazır, gel ekmeği de bölüşelim."

## D5 — Karakter motivasyonu ve ters köşe mantığı tutarlı olmalı: karakter kendi sözüyle çelişmez (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Deniz önce "zengin oldum, seni de ortak edeyim" dedi, reddedilince hemen "ben koydum ve paramın %80'ini kaybettim" dedi. Zengin biri neden ortak arar sonra battığını söyler? Ters köşe, karakterin kendi iddiasını bir anda çöpe atmasıyla yapıldı; mantık zinciri yok, sürpriz yapay.
- **Kural 1 (ters köşenin sebebi olmalı):** Ters köşe yaşatan itirafın önceden kurulmuş bir gerekçesi olsun: karakter ya bilerek gösteriş/yalan söylüyordur (utancından, gururundan) ya da bilgisini saklıyordur. Gerçeği söylemesi için sahnede bir tetikleyici bulunsun (karşısındakinin bir sorusu, bir ayrıntıya takılması, "başka şansım kalmadı" anı). İtiraf, tetikleyiciden hemen önce kurulan iddianın doğal çöküşü olsun.
- **Kural 2 (teklif iddiayla uyumlu):** Karakterin teklifi, söylediği duruma uymalı. Zengin biri "ortak edeyim" der; battığı bilinen biri ortak aramaz ya da gösteriş yapıyorsa teklifi hemen sonra kendi çöküşüyle çelişmemeli. Teklif ile itiraf arasında "bu ikisi aynı kişiden çıkar mı?" testini uygula. Çıkmıyorsa ya teklifi kaldır (gösteriş: "zengin oldum, kışın çalışmam gerekmedi") ya da itirafı teklife bağlayan bir mantık kur (ör. teklif bir kaçamak, Kemal'in cevabı gerçeği açığa çıkarır).
- **Kural 3 (tek hamlede iki rol yok):** Aynı karakter bir replikte hem hayırsever hem mağdur olmasın. Rolü tek tutarlı çizgi olarak ilerlet: önce övünen/gösterişli, sonra Kemal'in ince bir sorusuyla (sırt çantası, mont, buz gibi hava, "kışın nerede kalıyorsun?") gerçek açığa çıkan.
- **Kural 4 (kendi kendine kontrol):** Senaryoyu bitirince her karakter için kısa mantık özeti yaz: "X ne iddia ediyor, gerçekte ne, gerçeği neden/ne zaman söylüyor, söylemesi neyi tetikliyor?" Özet tutarlı değilse yeniden kur.
- **Kural 5 (iddia ile itiraf aynı zaman/durumda çelişmesin, güncellendi: 2026-12-03):** İtirafın gerçeği, iddianın söylediği şeyi o anki durum için ortadan kaldırıyorsa iddia "yalan/gösteriş" olarak açıkça işaretlenmeli ya da iddia zaman olarak ayrılmalı. "Bu kış çalışmam gerekmedi" diyen biri aynı sahnede "kalacak yerim yok" derse çelişir; izleyici "o zaman neden yer arıyor?" diye sorar. Çözüm: iddiayı geçmişe/yaza bağla ("Yazın çok kazandım") ve itirafı bunun sonucu olarak kur ("kışın hepsi gitti"); ya da itirafı iddianın doğal devamı yap. İddia ve itiraf aynı anın iki farklı gerçeği olamaz; zaman çizgisi net olsun (yazın ne oldu, kışın ne oldu).
- **Örnek:** Yanlış: "Yatırım yaptım ve zengin oldum. İstersen seni de ortak edeyim." / "Ben koydum ve paramın %80'ini kaybettim." Doğru: Deniz gösteriş yapar ("Yatırım yaptım, bu kış çalışmama gerek kalmadı."); Kemal "O zaman montun neden bu kadar eski, sırt çantan neden dolu?" diye ince bir soru sorar; Deniz mahcup itiraf eder.

- **Örnek (D4):** Yanlış: "Sobanın yanında bir ay kalabilir miyim?" Doğru: "Sobanın yanında bana da bir kişilik yer var mı?"

## D6 — Kullanıcının hazır senaryosu uyarlanır, yeniden yazılmaz; süre konudan alınır (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Kullanıcı ~2 dakikalık hazır bir senaryo verdi. Ajan eski "35–60 sn" kuralı yüzünden metni 40 saniyeye sıkıştırdı; sonu değiştirdi ve konuda olmayan olaylar ekledi (yatırımın batması, %80 kayıp, kirayı ödeyemeyip evden çıkma). Cümleler devrik ve zincirlendi ("Parayı benim yerime çalıştırdım ve kışı rahat geçiririm diye düşünmüştüm").
- **Kural 1:** Kanal formatı 1–3 dakikadır; konu dosyasında süre yazıyorsa ona uyulur. Süreyi tutturmak için hikaye kesilip yeniden kurulmaz.
- **Kural 2:** Hazır senaryoda olay örgüsü, karakterlerin söylediği ana fikirler ve son korunur. Konuda olmayan olay, sebep, sayı eklenmez. Değişiklik önerisi senaryoya değil `01_notlar.md` → "Öneriler"e yazılır.
- **Kural 3:** Önceki derslerdeki (D3–D5) sahneye özel örnekler bu hikayenin artık kullanılmayan sürümüne aittir; genel ilke olarak uygula, örnekleri yeni senaryoya taşıma.

## D7 — Sadakat, kullanıcının metnindeki yapay cümleleri korumak demek değildir (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Uyarlamada kullanıcının taslağındaki yapay cümleler olduğu gibi kaldı: "Senin atölyen hep sıcaktır" (ziyaret gerekçesi olarak saçma), "Yazın günde 10 saat çalışıp odun ve para biriktirdim" (gereksiz sayı), "Hatta senin için de pay ayırayım" (kimse böyle teklif etmez).
- **Kural:** Hazır senaryoda olay ve anlam korunur, cümle korunmaz. Taslaktaki her replik D4 gerçeklik testinden geçer; geçmeyeni aynı anlamla sade söyleyişe çevir ya da hikaye için şart değilse at. Hikayeye hizmet etmeyen sayı/ölçü (saat, miktar) yerine genel ifade kullan. Eşleşen bir imge varsa ona bağla (ör. Kemal "emeğimin meyvesini yiyorum" ↔ Deniz "meyvesini toplamaya başladım").
- **Örnek:** Yanlış: "Hatta senin için de pay ayırayım." Doğru: "İstersen sana da nasıl yaptığımı göstereyim. Seneye sen de kışı yorulmadan geçirirsin."
