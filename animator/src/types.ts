// Tüm JSON şemaları. Anahtarlar ASCII-Türkçe (ajanlar ve kullanıcı okuyabilsin diye).

export type Renk = string;

export type SacStil = 'kel' | 'kisa' | 'diken' | 'kivircik' | 'uzun' | 'topuz' | 'yan' | 'kel_yan';
export type SapkaTip = 'yok' | 'fotr' | 'tac' | 'kep' | 'asci' | 'basortusu' | 'fes' | 'bere' | 'takke';
export type KiyafetTip = 'tisort' | 'ceket' | 'kapusonlu' | 'cuppe' | 'onluk' | 'hirka' | 'elbise';
export type Ifade = 'normal' | 'mutlu' | 'uzgun' | 'kizgin' | 'saskin' | 'uykulu' | 'supheli' | 'korkmus';
export type Poz = 'normal' | 'el_salla' | 'kollar_havada' | 'isaret' | 'bel' | 'dusun' | 'tut' | 'omuz_silk' | 'eller_yuzde';
export type EldeNesne = 'yok' | 'buyutec' | 'telefon' | 'fincan' | 'kitap' | 'tabak';

export interface Karakter {
  ad: string;
  gorunmez?: boolean; // anlatıcı gibi sadece sesi olanlar
  ten: Renk;
  kafa?: 'yuvarlak' | 'oval' | 'kare';
  sac?: {stil: SacStil; renk: Renk};
  goz?: 'nokta' | 'buyuk';
  kas?: 'kalin' | 'ince' | 'yok';
  burun?: 'yuvarlak' | 'buyuk' | 'kucuk';
  biyik?: 'yok' | 'biyik' | 'burma';
  sakal?: 'yok' | 'sakal' | 'keci';
  sakalRenk?: Renk;
  gozluk?: 'yok' | 'yuvarlak' | 'kare' | 'gunes';
  allik?: boolean;
  sapka?: {tip: SapkaTip; renk: Renk};
  kiyafet?: {tip: KiyafetTip; renk: Renk; renk2?: Renk; kravat?: Renk};
  pantolon?: Renk;
  ayakkabi?: Renk;
  vucut?: 'normal' | 'sisman' | 'zayif' | 'cocuk';
  ses?: {perde?: number; hiz?: number};
  ekSvg?: string; // 500x1000 karakter koordinatlarında ek çizim (en üste)
}

export interface Zamanli<T> {
  t: number;
  [k: string]: T | number;
}

export interface Oyuncu {
  id: string;
  x: number; // 0..1 yatay
  y?: number; // 0..1 ayak hizası (varsayılan 0.9)
  olcek?: number;
  yon?: 'sag' | 'sol';
  durus?: 'ayakta' | 'yatik'; // yatik: yatakta/kanepede uzanmış; y = sırtın yaslandığı yüzey çizgisi
  poz?: Poz;
  ifade?: Ifade;
  elde?: EldeNesne;
  giris?: 'yok' | 'sol' | 'sag' | 'alt';
  cikis?: {t: number; yon: 'sol' | 'sag' | 'alt'};
  pozlar?: {t: number; poz: Poz}[];
  ifadeler?: {t: number; ifade: Ifade}[];
  eldeler?: {t: number; elde: EldeNesne}[];
  hareketler?: {t: number; x: number; y?: number; sure?: number}[];
  aksiyonlar?: {t: number; tip: 'zipla' | 'titre' | 'don' | 'buyu' | 'egil' | 'dus'; sure?: number}[];
}

export interface Arkaplan {
  tip: 'oda' | 'mutfak' | 'disari' | 'gece_sehir' | 'ofis' | 'duz';
  renkler?: Record<string, Renk>;
  ogeler?: string[];
  ozelSvg?: string; // 1080x1920 viewBox; verilirse tip yerine bu çizilir (tip'in üstüne eklenmez)
}

export interface Nesne {
  svg: string; // kendi viewBox'ı olan tam <svg> etiketi
  x: number; // merkez 0..1
  y: number; // merkez 0..1
  g: number; // genişlik, ekran genişliğinin oranı
  bas?: number;
  bit?: number;
  animasyon?: 'yok' | 'pop' | 'salla' | 'don' | 'yuz';
  katman?: 'arka' | 'on'; // arka: karakterlerin arkasında (yatak, masa, dolap); varsayılan on
  derinlik?: number; // ön nesnenin çizim sırası: bu y'den küçük ayak y'li karakterlerin önünde, büyüklerin arkasında kalır
  bagli?: string; // oyuncu id: verilirse x/y o karakterin kafa merkezine göre kaydırmadır
}

export interface Sahne {
  id: string;
  bas: number;
  bit: number;
  arkaplan: Arkaplan;
  kamera?: {
    zoom?: [number, number];
    odakX?: [number, number];
    odakY?: [number, number];
    sarsinti?: {t: number; sure?: number; guc?: number}[];
  };
  gecis?: 'kesme' | 'solma' | 'zoom';
  oyuncular: Oyuncu[];
  nesneler?: Nesne[];
}

export interface Yazi {
  metin: string;
  bas: number;
  bit: number;
  stil: 'etiket' | 'baslik' | 'patlama';
  renk?: Renk;
  x?: number; // sadece patlama: merkez (varsayılan 0.5)
  y?: number; // sadece patlama: merkez (varsayılan 0.2 — kafaların üstü)
  olcek?: number; // sadece patlama: boyut (varsayılan 0.7)
}

export interface Kelime {
  k: string;
  bas: number;
  bit: number;
}

export interface Satir {
  konusan: string;
  metin: string;
  bas: number;
  bit: number;
  kelimeler: Kelime[];
}

export interface Efekt {
  dosya: string; // public/ altına göre yol
  t: number;
  ses?: number;
  bit?: number; // verilirse ses t..bit arası döngüyle çalar (ortam sesi: rüzgar, soba)
}

export interface Bolum {
  slug: string;
  fps: number;
  genislik: number;
  yukseklik: number;
  sure: number;
  sesDosyasi: string;
  muzik?: {dosya: string; ses?: number} | null;
  karakterler: Record<string, Karakter>;
  sahneler: Sahne[];
  yazilar?: Yazi[];
  satirlar: Satir[];
  agiz: string; // kare başına '0'/'1'
  efektler: Efekt[];
  altyazi?: {y?: number; boyut?: number; vurgu?: Renk; kapali?: boolean};
}
