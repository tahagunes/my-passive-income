# JSON Şemaları (animasyon motoru sözleşmesi)

Animasyon motoru (`animator/`, Remotion) bu dosyalardaki **veriyi** çizer. Ajanlar kod yazmaz, bu şemaya uygun JSON üretir.
Tüm süreler **saniye** ve **videonun başından itibaren mutlak** zamandır. Video 1080x1920 (dikey), 30 fps.
Koordinatlar 0..1 arası oranlardır: `x` = soldan sağa, `y` = yukarıdan aşağı (karakterlerde `y` ayak hizasıdır).

---

## 01_okunus.json  (senarist yazar, isteğe bağlı)
Senaryodaki marka/yabancı adların Türkçe okunuşu. Senaryo ve altyazıda yazılı hali kalır; seslendirmeye okunuş gider.
Genel sözlük `kutuphane/okunus.json` (aynı biçim); hikayedeki girdi genelden önceliklidir. Büyük/küçük harf duyarsız, çok kelimeli ad olabilir, ek alırsa (`Nike'ın`) ek korunur.
```json
{ "Nike": "nayk", "Burger King": "börgır king" }
```
Rakamlar (`147`, `1.500`, `3,5`, `%50`, `14:30`) sözlüğe gerek olmadan yazıyla okunur. Kontrol: `python tools/okunus.py <slug>`.

## 04_karakterler.json  (karakter-tasarimci yazar)

```json
{
  "karakterler": {
    "anlatici": {"ad": "Anlatıcı", "gorunmez": true, "ten": "#000", "ses": {"perde": 1.0, "hiz": 1.0}},
    "cemil": {
      "ad": "Dedektif Cemil",
      "ten": "#f0b98d",
      "kafa": "yuvarlak",
      "sac": {"stil": "kisa", "renk": "#3b2a20"},
      "goz": "nokta",
      "kas": "kalin",
      "burun": "buyuk",
      "biyik": "burma",
      "sakal": "yok",
      "gozluk": "yok",
      "allik": true,
      "sapka": {"tip": "fotr", "renk": "#7a4e2d"},
      "kiyafet": {"tip": "ceket", "renk": "#2f8f83", "renk2": "#f4e9d8", "kravat": "#c0392b"},
      "pantolon": "#2d3142",
      "ayakkabi": "#3b2a20",
      "vucut": "normal",
      "ses": {"perde": 0.92, "hiz": 1.0},
      "ekSvg": ""
    }
  }
}
```

| Alan | Seçenekler |
|---|---|
| `kafa` | yuvarlak, oval, kare |
| `sac.stil` | kel, kisa, diken, kivircik, uzun, topuz, yan, kel_yan |
| `goz` | nokta (küçük siyah), buyuk (beyazlı) |
| `kas` | kalin, ince, yok |
| `burun` | yuvarlak, buyuk, kucuk |
| `biyik` | yok, biyik, burma |
| `sakal` | yok, sakal, keci  (`sakalRenk` ayrıca verilebilir) |
| `gozluk` | yok, yuvarlak, kare, gunes |
| `allik` | true/false (pembe yanak) |
| `sapka.tip` | yok, fotr, tac, kep, asci, basortusu, fes, bere, takke |
| `kiyafet.tip` | tisort, ceket, kapusonlu, cuppe, onluk, hirka, elbise (`renk2` = iç/şerit rengi, `kravat` sadece ceket) |
| `vucut` | normal, sisman, zayif, cocuk (cocuk otomatik %80 boyut) |
| `ses.perde` | test sesinde perde: 0.8 (kalın) … 1.25 (ince/çocuk). Sadece Piper test sesi için. |
| `ses.hiz` | 0.85 … 1.2 |
| `chatterbox` | (ops., varsayılan seslendirme) Chatterbox ayarı: `exaggeration` 0.25–1.0 (vars. 0.5; yüksek = daha duygulu/abartılı), `cfg_weight` 0.2–0.7 (vars. 0.5; düşük = daha yavaş ve vurgulu), `temperature` 0.5–1.0 (vars. 0.8), `hiz` 0.8–1.2 (vars. 1.0, sonradan uygulanır). Klon referansı `.env` → `CHATTERBOX_REF` (vars. `gizli/chatterbox_ref.wav`). |
| `elevenlabs` | (ops.) ElevenLabs ses ayarı: `stability` 0–1 (düşük = daha duygulu/değişken), `similarity_boost` 0–1 (vars. 0.8), `style` 0–1 (abartı), `speed` 0.7–1.2. Ses kimliği `.env` → `ELEVENLABS_VOICE_ID`; karakterler aynı klon sesi bu ayarlarla ayrışır. |
| `ekSvg` | Opsiyonel ek çizim (SVG içeriği, `<svg>` etiketi olmadan). Karakter koordinatları: genişlik 500, yükseklik 1000, kafa merkezi (250,260) yarıçap 165, gövde y=440..770, ayak y≈1000. Örn. yara bandı, kolye, papyon. |

- **Anlatıcı** (ekranda görünmeyen ses) mutlaka `"gorunmez": true` ile tanımlanır.
- Senaryodaki her `konusan` id'si burada olmalı. id'ler küçük harf ASCII (`cemil`, `nine`, `anlatici`).

---

## 05_storyboard.json  (yonetmen yazar)

```json
{
  "altyazi": {"y": 0.70, "boyut": 92, "vurgu": "#FFD60A"},
  "yazilar": [
    {"metin": "utanç arşivi", "bas": 0, "bit": 3, "stil": "etiket"},
    {"metin": "BÜYÜK SÜRPRİZ!", "bas": 12.4, "bit": 13.6, "stil": "patlama"}
  ],
  "sahneler": [
    {
      "id": "s1", "bas": 0.0, "bit": 4.8,
      "gecis": "kesme",
      "arkaplan": {"tip": "mutfak", "renkler": {"duvar": "#f1e3c8"}, "ogeler": []},
      "kamera": {"zoom": [1.0, 1.15], "odakX": [0.5, 0.6], "odakY": [0.55, 0.6], "sarsinti": [{"t": 3.2, "sure": 0.4, "guc": 14}]},
      "oyuncular": [
        {"id": "cemil", "x": 0.7, "y": 0.9, "olcek": 1.0, "yon": "sag",
         "poz": "tut", "ifade": "supheli", "elde": "buyutec", "giris": "sag",
         "pozlar": [{"t": 2.1, "poz": "kollar_havada"}],
         "ifadeler": [{"t": 2.1, "ifade": "saskin"}],
         "eldeler": [{"t": 2.1, "elde": "yok"}],
         "hareketler": [{"t": 3.0, "x": 0.45, "sure": 0.6}],
         "aksiyonlar": [{"t": 3.5, "tip": "zipla"}],
         "cikis": {"t": 4.3, "yon": "sag"}}
      ],
      "nesneler": [
        {"svg": "<svg viewBox='0 0 100 100'><circle cx='50' cy='50' r='40' fill='#e63946' stroke='#2a2320' stroke-width='6'/></svg>",
         "x": 0.5, "y": 0.3, "g": 0.15, "bas": 2.0, "bit": 4.0, "animasyon": "pop"}
      ]
    }
  ]
}
```

### Sahne
| Alan | Açıklama |
|---|---|
| `bas`/`bit` | Sahneler **boşluksuz ardışık** olmalı: s1.bit == s2.bas. İlk 0'dan başlar, son sahne ses süresinde biter. |
| `gecis` | kesme (varsayılan), solma, zoom (vurucu anlar için) |
| `arkaplan.tip` | oda, mutfak, disari, gece_sehir, ofis, duz |
| `arkaplan.renkler` | oda: duvar, zemin, vurgu · mutfak: duvar, dolap, zemin · disari: gok1, gok2, zemin, ev · gece_sehir: gok1, bina, zemin · ofis: duvar, zemin, ekran · duz: renk1, renk2 |
| `arkaplan.ogeler` | oda: pencere, tablo, kapi, saat, raf, lamba, kanepe, bitki, hali, gece · disari: gunes, bulut, agac, ev, yol, aksam · duz: isinlar |
| `arkaplan.ozelSvg` | Hiçbir tip uymuyorsa tam sahne SVG'si (viewBox 0 0 1080 1920, zemin çizgisi y≈1300). Verilirse `tip` yerine çizilir. |
| `kamera.zoom` | [başlangıç, bitiş]. 1 = tüm sahne. 1.3–1.6 = yakın çekim (yüzler). Sahne boyunca yumuşak geçer. |
| `kamera.odakX/odakY` | Kameranın baktığı nokta [başlangıç, bitiş]. Yakın çekimde konuşan karakterin kafası ≈ y 0.45–0.5. |
| `kamera.sarsinti` | Darbe/şok anı için ekran sarsıntısı. |
| `nesneler` | Sahneye özel SVG çizimler (pasta, para, telefon ekranı, ünlem…). `g` = genişlik oranı. animasyon: yok, pop, salla, don, yuz |
| `nesneler[].katman` | on (varsayılan, karakterlerin önünde: yorgan, efekt, simge) / arka (karakterlerin arkasında: yatak, masa, dolap, kanepe) |
| `nesneler[].derinlik` | Ön nesnenin çizim sırası (karakterlerin ayak `y`'siyle karşılaştırılır). Belirli bir karakteri örten nesne (yorgan, masa önü) için o karakterin y'sinden biraz büyük ver (ör. 0.621); daha öndeki karakterler onu örter. Verilmezse en öne çizilir. |
| `nesneler[].bagli` | Bir karaktere ait efekt (Zzz, ünlem, soru işareti, kalp, ter damlası, öfke bulutu) **mutlaka** `"bagli": "<oyuncu id>"` ile verilir. O zaman `x`/`y` ekran koordinatı değil, karakterin **kafa merkezine göre kaydırmadır** (ör. kafanın sağ üstü: `x: 0.12, y: -0.12`). Karakter hareket edince nesne de onu izler. |

### Oyuncu
| Alan | Seçenekler |
|---|---|
| `x`, `y` | Ayak konumu. y varsayılan 0.9. Karakter ölçek 1'de ekranın ~%52'si boyunda. Yan yana iki karakter: x 0.3 ve 0.72. |
| `olcek` | 0.6 (uzakta) … 1.4 (yakın) |
| `durus` | ayakta (varsayılan) / yatik — yatakta/kanepede uzanmış (uyuma, hastalık). Yatıkken `x` = vücut ortası, `y` = sırtın yaslandığı yüzey çizgisi; kafa `yon: sag` ise solda, `sol` ise sağda. Önerilen `olcek` 0.6–0.7. Yatağı `katman: "arka"` nesne, yorganı ön nesne olarak çiz. |
| `yon` | sag (varsayılan) / sol (aynalanır) |
| `poz` | normal, el_salla, kollar_havada, isaret, bel, dusun, tut, omuz_silk, eller_yuzde |
| `ifade` | normal, mutlu, uzgun, kizgin, saskin, uykulu, supheli, korkmus |
| `elde` | yok, buyutec, telefon, fincan, kitap, tabak (sağ elde, en iyi `tut` pozuyla) |
| `giris` | yok, sol, sag, alt (sahne başında 0.5 sn'de kayarak gelir) |
| `aksiyonlar.tip` | zipla, titre, don, buyu, egil, dus. **dus**: karakter ayak ucundan sağa ~90° devrilir ve yerde kalır; boyu kadar yatay yer kaplar (x + ~0.5) ve kafa ekrandan taşabilir. Sadece düşme gag'i için, yanında yer bırakarak kullan; uyuma için kullanma. |
| `pozlar/ifadeler/eldeler/hareketler` | Zamanla değişim. `t` mutlak saniye. |

**Ağız**: Motor, konuşan karakterin ağzını sesin şiddetine göre otomatik açıp kapar (03_zamanlama.json'daki satırlar + 03_agiz.json). Yönetmen ağızla uğraşmaz; sadece konuşan karakterin sahnede görünür olmasını sağlar.

**Altyazı**: Otomatik, kelime kelime vurgulu, en fazla 3 kelimelik parçalar. `altyazi.y` ile dikey konum (0.72 önerilir; platform arayüzü alt %20'yi kapatır). `"kapali": true` ile kapatılır.

`yazilar.stil`: etiket (üstte beyaz hap şeklinde seri/konu etiketi — sadece kullanıcı isterse), baslik (üstte büyük sarı başlık/hook), patlama (çizgi roman patlaması, punchline için).
`patlama` ek alanları: `x` (varsayılan 0.5), `y` (varsayılan 0.2), `olcek` (varsayılan 0.7). Bunlar **ekran** koordinatıdır (kameradan etkilenmez). Yüzlerin önüne koyma.

**Altyazı bandı:** `altyazi.y` = 0.72 iken altyazı ekranın y ≈ 0.64–0.78 aralığını kaplar. Önemli nesneler ve yüzler ekranda bu bantta olmamalı. Dünya→ekran: ekran_y = (dünya_y − odakY) × zoom + 0.5 (x için aynısı odakX ile).

---

## 06_efektler.json  (efektci yazar)

```json
{
  "muzik": {"dosya": "muzik/neseli.mp3", "ses": 0.10},
  "efektler": [
    {"dosya": "sfx/pop.wav", "t": 0.2, "ses": 0.6},
    {"dosya": "sfx/dramatik.wav", "t": 12.4, "ses": 0.8}
  ]
}
```
Ortam sesi (rüzgar, soba çıtırtısı) için `bit` verilir: ses `t`–`bit` arasında döngüyle çalar ve `bit`'te kesilir (ör. `{"dosya": "sfx/soba_citirti.wav", "t": 8.45, "bit": 33.1, "ses": 0.4}`). `bit` yoksa tek sefer çalar.
`dosya` yolları `kutuphane/` klasörüne göredir; mevcut dosyalar `kutuphane/katalog.json`'da listelidir. `muzik` null olabilir.

---

## yayin/<platform>/kapak.json  (kapak-tasarimci yazar)
Kapak (küçük resim) tasarımı; `python tools/kapak.py <slug> <platform>` çizer → `kapak.png` (1080x1920) + `kapak_kontrol.png` (platform arayüzünün kapattığı alanlar kırmızı, Instagram 3:4 ızgara kesimi yeşil).
| Alan | Açıklama |
|---|---|
| `saniye` | Kapak karesi (videodaki saniye). Sonu/punchline'ı gösteren kare seçilmez. |
| `yakinlastir` | (ops.) `{"olcek": 1.0-1.4, "odak": [x, y]}` odak noktasına yakınlaşma |
| `yazi` | `{"satirlar": ["40 YIL", "KİMSE AÇAMADI"], "vurgu": [0], "konum": "ust"\|"orta"\|"alt"\|0-1 oran, "boyut": 1.0, "renk": "#FFFFFF", "vurguRenk": "#FFD60A", "serit": true}`; `vurgu` sarı yazılacak satır indeksleri, `serit` yazının arkasına yarı saydam koyu şerit |
| `isaretler` | (ops.) `daire {x,y,r}`, `ok {x1,y1,x2,y2}`, `soru {x,y,boyut}`, `unlem {x,y,boyut}`. Koordinatlar ORİJİNAL karenin oranıdır (0-1); yakınlaştırmaya araç kendisi çevirir |
| `karartma` | (ops.) 0-0.6 kenar karartma |

## 03_zamanlama.json  (hizalayici üretir — elle düzenlenmez)
`{"sure", "kaynak": "chatterbox|kayit|elevenlabs|test-tts", "eslesmeOrani", "satirlar": [{"konusan","metin","bas","bit","kelimeler":[{"k","bas","bit"}]}]}`
