# Ders Defteri: yonetmen

Bu ajan çalışmaya başlamadan önce bu dosyayı okur. Buradaki kurallar ajan talimatlarından **önceliklidir**.
Kullanıcı geri bildirim verdikçe ana oturum buraya yeni ders ekler. Çelişen eski ders varsa güncellenir, silinmez; "(güncellendi: tarih)" notu düşülür.

Biçim:
## D<numara> — <kısa başlık> (<YYYY-AA-GG>, hikaye: <slug>)
- **Sorun:** ne yanlış gitti
- **Kural:** bundan sonra ne yapılmalı (net, uygulanabilir)
- **Örnek:** (opsiyonel) doğru/yanlış örnek

---

## D1 — Karakter kadrajdan çıkmasın, karaktere ait efekt karaktere bağlansın (2026-12-02, hikaye: test-dolap)
- **Sorun:** Uyuyan dedeye `dus` aksiyonu verildi; karakter devrilip ekranın altından taştı, yüzü görünmedi. "Zzz" nesnesi sabit ekran koordinatıyla konduğu için dedenin üstünde değil, alakasız bir yerde kaldı.
- **Kural 1:** Her sahnede, her karakterin kafası ve gövdesi kamera kadrajı içinde kalmalı (zoom/odak dahil hesapla). `dus` aksiyonu karakteri ~90° yatırır ve boyu kadar yer kaplar; uyuma/dinlenme için KULLANMA. Uyuyan karakter için D2'ye bak. (güncellendi: 2026-12-02)
- **Kural 2:** Bir karaktere ait her efekt/simge (Zzz, ünlem, soru işareti, kalp, ter damlası, öfke bulutu, düşünce balonu) `"bagli": "<karakter id>"` ile verilir. `x`/`y` kafa merkezine göre kaydırmadır (kafanın sağ üstü ≈ `x: 0.12, y: -0.13`). Asla sabit ekran koordinatıyla konmaz.
- **Kural 3:** Kontrol karelerinde her karakterin yüzünün tam göründüğünü ve simgelerin doğru karakterin üstünde durduğunu tek tek doğrula.
- **Örnek:** `{"svg": "<svg ...>Zzz</svg>", "bagli": "dede", "x": 0.13, "y": -0.13, "g": 0.2, "animasyon": "yuz"}`

## D2 — Uyuyan karakter yatar, ayakta uyumaz (2026-12-02, hikaye: test-dolap)
- **Sorun:** Uyuyan dede ayakta, gözleri kapalı duruyordu; saçma göründü.
- **Kural:** Uyuyan, hasta yatan veya dinlenen karakter `"durus": "yatik"` ile bir yatak/kanepe üzerinde uzanır. Yatak `katman: "arka"` nesnesi olarak karakterin arkasına, yorgan varsayılan (ön) katmanda karakterin üstüne çizilir; kafa ve yüz yorganın dışında kalır. `ifade: uykulu` + karaktere bağlı Zzz. Kamera sabit tutulur (zoom 1.0); yatan karakterin kafası kadrajın kenarına 0.1'den fazla yaklaşmamalı.
- **Ölçü:** `olcek: 0.55` ile yatan karakter ekran genişliğinin ~%55'ini kaplar (D5 ile aynı). `x` = vücudun ortası, kafa x'in ~0.15 solunda (`yon: sol` ise sağında). `y` = yatağın yüzey çizgisi.
- **Örnek (test-dolap s3, güncellendi: 2026-12-02):** yatak `{"x":0.33,"y":0.633,"g":0.55,"katman":"arka"}` (yüzey y≈0.62, yatak x 0.055–0.605 arası) · dede `{"x":0.27,"y":0.62,"olcek":0.55,"durus":"yatik","ifade":"uykulu"}` · yorgan `{"x":0.403,"y":0.575,"g":0.38,"derinlik":0.621}` · Zzz `{"bagli":"dede","x":0.06,"y":-0.1}` · ayaktaki nine x 0.78–0.82 (yatağın dışında)

## D3 — Ekran yazıları yüzleri kapatmaz (2026-12-02, hikaye: test-dolap)
- **Sorun:** "147 KUMANDA!" patlama yazısı ekranın ortasında, ninenin yüzünün önüne geldi.
- **Kural:** `patlama` yazısı bir yüzün, konuşan karakterin veya olayın kendisinin (açılan dolap vb.) önüne gelmez. Varsayılanı üstte (`y: 0.2`, `olcek: 0.7`); karakterlerin kafaları yüksekte ise `y: 0.15–0.18` ve `olcek: 0.5–0.6` kullan. `x`'i, yazı ekrandan taşmayacak şekilde (yarı genişlik ≈ `olcek × 0.44`) karakterlerin olmadığı tarafa kaydır. Kontrol karesinde yazının hem yüzle çakışmadığını hem kenardan taşmadığını gör.

## D4 — Önemli nesneler altyazı bandında durmaz (2026-12-02, hikaye: test-dolap)
- **Sorun:** Dolaptan dökülen kumandalar yerde, altyazının arkasında kaldı; olayın kendisi görünmedi.
- **Kural:** Altyazı ekranın y ≈ 0.64–0.78 bandını kaplar (`altyazi.y` = 0.72 iken). Hikaye için önemli nesneler, karakter yüzleri ve aksiyonlar bu bandın **ekrandaki** karşılığında olmamalı. Kamera zoom/odak dönüşümünü hesaba kat: ekran_y = (dünya_y − odakY) × zoom + 0.5. Yere düşen/dökülen nesneleri zemin çizgisinin (dünya y≈0.677) hemen üstüne yığ ve kamerayı yakınlaştırıp (zoom 1.15–1.25, odakY ≈ 0.6) sahneyi ekranda yukarı taşı.

## D5 — Sahne elemanları birbirinin üstüne binmez, yorgan gibi ön nesneler derinlikle verilir (2026-12-02, hikaye: test-dolap)
- **Sorun:** Uyku sahnesinde yatak, yatan dede ve yorgan ayakta duran ninenin üstüne geldi; yorgan ön katmanda olduğu için ninenin gövdesini kapattı.
- **Kural 1:** Her sahnede eleman yerleşimini yatay aralıklarla planla: her karakterin ve büyük nesnenin (yatak, dolap, masa) kapladığı x aralığını hesapla ve çakıştırma. Ayaktaki karakterin yarı genişliği ≈ 0.11 (normal) / 0.15 (sisman) × olcek. Yatak ve yatan karakter `olcek` 0.55 iken ekranın ~%55'ini kaplar; yanında ayakta biri olacaksa yatağı bir kenara (x ≤ 0.35) al.
- **Kural 2:** Belirli bir karakteri örten ön nesneye (yorgan, masa önü, çalı) mutlaka `derinlik` ver: örttüğü karakterin `y` değerinden biraz büyük (ör. dede y 0.62 → yorgan derinlik 0.621). Böylece sadece o karakterin önüne çizilir, daha öndeki karakterleri (y 0.9) kapatmaz. `derinlik` verilmeyen ön nesne her şeyin önüne çizilir; bunu sadece efekt/simgeler için kullan.

## D7 — Taşınan eşya karakterin elinde durur, havada asılı kalmaz; eşya türü rolüne uyar (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Deniz'in "sırt çantası" yanında bağımsız bir sahne nesnesi olarak çizildi; omzunun yanında havada duruyordu.
- **Kural:** Karakter bir eşya taşıyorsa (çanta, bavul, tabak, fincan) nesne karakterin elinin/omzunun ucuna `bagli` ile verilir ve karakterle birlikte hareket eder; hiçbir koşulda havada, boş alanda asılı durmaz. Sırt çantası ön görünümde okunmuyorsa elde taşınan eşya seç (dosya çantası, bavul, sırt çantası yerine el çantası). Senaryo eşyayı adlandırıyorsa ("sırt çantan") ve eşya değişirse (dosya çantası) repliğe uymayı kontrol et; uyuşmazsa notlara yaz, senariste bildir. Kontrol karesinde eşyanın elde durduğunu doğrula.
- **Örnek:** Deniz `bagli` dosya çantası: `{"svg": "<svg ...>çanta</svg>", "bagli": "deniz", "x": -0.08, "y": 0.22}` (elin yanı, ayak hizası).

## D8 — Mekân nesneleri gerçekçi ölçekte olur (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Soba karakterlere göre çok küçük çizildi; atölyenin ana sahne objesi gibi durmadı, karakterlerin kolu/gövdesi onu sık sık kapattı.
- **Kural:** Mekânın ana nesnesi (soba, tezgâh, masa, dolap) karakterin boyuna göre normal ölçüde çizilir: soba, ayakta karakterin gövde yüksekliğinin ~%60-80'i ve bir karakterin genişliğinin ~1,5 katı. Ana nesne, karakter yerleşiminden ayrı x aralığına konur (D5) ve karakterlerin gövdesi/kolu onu kapatmaz; gerekirse karakterleri kenara al. `g` (genişlik) değerlerini kontrol karesinde karakterle yan yana karşılaştır.

## D9 — Anlam taşıyan efekt/simge doğru kelimede, doğru yerde, doğru nesneye bağlı çıkar (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** "Yatırım düştü" grafiği replikten alakasız anda ve alakasız yerde (telefondan ayrı, boş alanda) belirdi.
- **Kural 1:** Replikteki bir kavramı göstermek için çıkan simge/grafik, o kavramın söylendiği kelimeden en fazla 0.3 sn önce başlar (`03_zamanlama.json` kelime zamanıyla hizala), konuşan ya da konuyla ilgili nesnenin (telefon, ekran, defter) üstünde/içinde durur ve karaktere `bagli` ise karakterle birlikte hareket eder. Karakter telefon tutuyorsa grafik telefon ekranında olur; boş havada asılı grafik koyma.
- **Kural 2:** Efekt, repliğin başka bir cümlesine denk gelmesin. Her simge için "izleyici bunu tam o sırada, o kelimeyle ilişkilendirir mi?" diye sor; evetse bırak, hayırsa kaldır.
- **Kural 3:** Kontrol karesini simgenin göründüğü saniyede çıkar ve repliğin o andaki kelimesiyle birlikte doğrula.

## D10 — Birbirine yakın tutulan nesneler üst üste binmez (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** Son sahnede iki karakterin elindeki ekmek ve fincan üst üste bindi.
- **Kural:** Aynı karede birden fazla elde taşınan/uzatılan nesne (fincan, tabak, ekmek) varsa her birinin x aralığını hesapla ve en az bir nesne genişliği kadar boşluk bırak. Karakterlerden biri nesne uzatıyorsa diğeri ona yaklaşmasın, ayrı konumlarda dursunlar; gerekirse nesneleri farklı yükseklikte (biri elde, biri masada) göster. Final karesi için ayrıca çıkan kontrol görselinde nesnelerin ayrık durduğunu doğrula.

## D6 — Anlamsız ekran yazısı koyma (2026-12-02, hikaye: test-dolap) (güncellendi: 2026-12-03)
- **Sorun:** Videonun sonunda üstte "dedemin sırrı" etiketi, ardından en sonda tepede "ilk kez" yazısı çıktı; ikisi de hiçbir bilgi katmadı, kötü göründü ve gereksiz dikkat dağıttı.
- **Kural:** Ekran yazısı (`yazilar`) sadece altyazının veremediği bir şey katıyorsa kullanılır: açılışta merak uyandıran hook (`baslik`) veya punchline'ı patlatan vurgu (`patlama`). Altyazıyla zaten söylenen şeyi tekrar eden ya da hikayeyi özetleyen etiket koyma. `etiket` stilini sadece kullanıcı bir seri/konu etiketi isterse kullan. Bir videoda en fazla 1 `baslik` ve 1 `patlama` olsun; senaryoda (`01_senaryo.md`) yazılı olmayan ekran yazısı uydurma; son 3 saniyede punchline'ı zaten söyleyen repliğin üstüne ek yazı koyma. Her yazı için sor: "bu olmasa izleyici bir şey kaybeder mi?" Şüphedeysen yazı koyma.
- **Ek (2026-12-03, hikaye: senaryo-yazin-hesabi-sure):** "Aslında tam tersi" repliğinin üstüne "TAM TERSİ!" patlaması kondu; kullanıcı gereksiz buldu. Replikte geçen kelimeyi `patlama` olarak tekrarlama: altyazı zaten gösteriyor. `patlama` yalnızca altyazıda olmayan bir şeyi (ses, sayı, tepki) vurgularken kullanılır; varsayılan olarak hiç `patlama` koyma.

## D11 — Arka plan düzeni gerçekçi olur: elemanlar birbiriyle orantılı, normal bir ev/atölye gibi hizalı (2026-12-03, hikaye: senaryo-yazin-hesabi-sure) (güncellendi: 2026-12-03)
- **Sorun:** Özel atölye arka planında alet panosu kapının hemen üstünde havada asılı gibi duruyordu, kapı da pencerenin tam altına yapışık çizilmişti.
- **Kural:** `ozelSvg` arka plan çizerken mekânı gerçek bir oda gibi yerleştir: kapı zeminden başlar ve yanında duvar boşluğu bırakır; pencere kapının üstünde/altında değil yanında, aralarında en az ~60 px duvar olur. Duvara asılan eşyalar (pano, raf, tablo) göz hizasında, kapı/pencere/soba borusundan ayrı boş bir duvar parçasına konur; kapının üstüne konmaz. Çizdikten sonra karakterler OLMADAN bir kontrol karesine bak ve "bu odada bu düzen mantıklı mı?" diye sor. 
- **Ek sorun (aynı gün):** İlk düzeltmeden sonra da kapı minicik (karakterden kısa), pencere kocaman ve çok yüksekte, alet panosu yine tavana yakın kaldı.
- **Ölçü kuralı (1080x1920 `ozelSvg`, duvar/zemin çizgisi y≈1300, ayaktaki karakter ≈900 px):**
  - Kapı karakterden biraz uzun: ~340 px genişlik, ~820 px yükseklik; altı duvar/zemin çizgisine oturur.
  - Pencere kapıdan küçük ve kapının yanında: üst kenarı kapının üst kenarıyla yaklaşık aynı hizada, denizliği bel hizasında (kapı yüksekliğinin ~yarısı); kapıyla arasında en az ~100 px duvar.
  - Duvar eşyaları (pano, raf, tablo) pencereyle aynı göz hizası bandında durur; tavana yakın ya da kapının üstünde olmaz.
  - Tüm elemanlar ortak çizgilere hizalanır: kapı üstü ≈ pencere üstü, eşyalar o bandın içinde, her şey aynı zemin çizgisine göre ölçülür.
- **Kontrol:** Karakterin yanında kapıya bak: "Bu karakter bu kapıdan eğilmeden geçer mi? Pencere bir insanın dışarı bakacağı yükseklikte mi?" Biri hayırsa ölçüleri düzelt.

## D12 — Nesneyi halka/çemberle işaretleme (2026-12-03, hikaye: senaryo-yazin-hesabi-sure)
- **Sorun:** "Bu soba, bu ekmek" denirken soba ve ekmeğin etrafında sarı kesikli halkalar çıktı; kullanıcı gereksiz buldu.
- **Kural:** Replikte adı geçen nesneyi göstermek için halka, çember, parıltı gibi işaretleyici koyma. Vurgu gerekiyorsa kamera ile yap (kısa kesme/yakınlaştırma ya da karakterin o nesneye bakması/dokunması). İşaretleyici yalnızca kullanıcı isterse kullanılır.

