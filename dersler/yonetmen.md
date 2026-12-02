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
- **Ölçü:** `olcek: 0.65` ile yatan karakter ekran genişliğinin ~%60'ını kaplar. `x` = vücudun ortası, kafa x'in ~0.15 solunda (`yon: sol` ise sağında). `y` = yatağın yüzey çizgisi.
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

## D6 — Anlamsız ekran yazısı koyma (2026-12-02, hikaye: test-dolap) (güncellendi: 2026-12-02)
- **Sorun:** Videonun sonunda üstte "dedemin sırrı" etiketi, ardından en sonda tepede "ilk kez" yazısı çıktı; ikisi de hiçbir bilgi katmadı, kötü göründü ve gereksiz dikkat dağıttı.
- **Ek kural (güncellendi):** Videonun son 3 saniyesinde, senaryonun punchline'ını zaten söyleyen bir repliğin üstüne ek yazı koyma; senaryoda (`01_senaryo.md`) yazılı olmayan ekran yazısı uydurma. Bir videoda en fazla 1 `baslik` ve 1 `patlama` olsun; her yazının "bu olmasa izleyici bir şey kaybeder mi?" sorusuna evet cevabı olmalı.
- **Kural:** Ekran yazısı (`yazilar`) sadece altyazının veremediği bir şey katıyorsa kullanılır: açılışta merak uyandıran hook (`baslik`) veya punchline'ı patlatan vurgu (`patlama`). Altyazıyla zaten söylenen şeyi tekrar eden ya da hikayeyi özetleyen etiket koyma. `etiket` stilini sadece kullanıcı bir seri/konu etiketi isterse kullan. Şüphedeysen yazı koyma.
