// Video Üretim Ofisi — arayüz. Bağımlılık yok.
const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, ...cocuk) => {
  const e = tag.startsWith('svg:') ? document.createElementNS('http://www.w3.org/2000/svg', tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [o, f] of Object.entries(v)) e.addEventListener(o, f);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v);
  }
  for (const c of cocuk.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
};
const api = async (yol, govde) => {
  const r = await fetch(yol, govde === undefined ? {} : {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(govde)});
  const j = await r.json();
  if (!r.ok) throw new Error(j.hata || r.statusText);
  return j;
};
const fmtToken = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n || 0)).replace('.', ',');
const saat = (t) => new Date(t).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit', second: '2-digit'});

const D = {durum: null, hikayeler: [], secili: null, detay: null, ayarlar: {}, kredi: null, kayit: [], dersler: {}};

// ---------------- Ofis (izometrik SVG) ----------------
const S = 34;
const iso = (x, y, z = 0) => [(x - y) * 0.866 * S, (x + y) * 0.5 * S - z * S];
const nok = (...p) => p.map((q) => iso(...q).map((v) => v.toFixed(1)).join(',')).join(' ');
const ton = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(a >= 0 ? v + (255 - v) * a : v * (1 + a));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

// Tek büyük ofis binası (x: 0..22.3, y: 0..18). Arka-sol (x=0) ve arka-sağ (y=0) dış duvar.
const BINA = {w: 22.3, d: 19.6, koridor: [10.55, 14.05]};
const PW = 5.35, PD = 5.1; // prodüksiyon odası
const ODALAR = [
  {id: 'sef', baslik: 'ŞEF', renk: '#e9c46a', ajanlar: ['sef', 'ders-analisti']},
  {id: 'senarist', baslik: 'SENARYO', renk: '#e76f51', ajanlar: ['senarist']},
  {id: 'karakter', baslik: 'KARAKTER', renk: '#f4a261', ajanlar: ['karakter-tasarimci']},
  {id: 'ses', baslik: 'SES STÜDYOSU', renk: '#5fa8d3', ajanlar: ['ses']},
  {id: 'hizalayici', baslik: 'HİZALAMA', renk: '#90be6d', ajanlar: ['hizalayici']},
  {id: 'yonetmen', baslik: 'YÖNETMEN', renk: '#577590', ajanlar: ['yonetmen']},
  {id: 'efektci', baslik: 'EFEKT', renk: '#b5838d', ajanlar: ['efektci']},
  {id: 'montajci', baslik: 'MONTAJ', renk: '#6d597a', ajanlar: ['montajci']},
].map((o, i) => ({...o, x: 0.15 + (i % 4) * (PW + 0.2), y: 0.15 + Math.floor(i / 4) * (PD + 0.2), w: PW, d: PD}));
ODALAR.push(
  ...[
    {id: 'yt', baslik: 'YOUTUBE', renk: '#e63946', ajanlar: ['yt-seo', 'yt-aciklama', 'yt-yayinci']},
    {id: 'ig', baslik: 'INSTAGRAM', renk: '#c13584', ajanlar: ['ig-seo', 'ig-aciklama', 'ig-yayinci']},
    {id: 'tt', baslik: 'TIKTOK', renk: '#2b2d42', ajanlar: ['tt-seo', 'tt-aciklama', 'tt-yayinci']},
    {id: 'kapak', baslik: 'KAPAK TASARIM', renk: '#f4a300', ajanlar: ['kapak-tasarimci']},
  ].map((o, i) => ({...o, sosyal: true, x: 0.15 + i * (PW + 0.2), y: BINA.koridor[1], w: PW, d: 5.4}))
);
const AVATAR = {
  sef: {sac: '#3b2a20', sapka: 'tac', giysi: '#264653'},
  'ders-analisti': {sac: '#7a7a7a', sapka: 'gozluk', giysi: '#8d6a9f'},
  senarist: {sac: '#5a3825', sapka: 'bere', giysi: '#e76f51'},
  'karakter-tasarimci': {sac: '#2b2b2b', sapka: 'bere2', giysi: '#f4a261'},
  ses: {sac: '#8d5524', sapka: 'kulaklik', giysi: '#5fa8d3'},
  hizalayici: {sac: '#2b2b2b', sapka: 'gozluk', giysi: '#90be6d'},
  yonetmen: {sac: '#3b2a20', sapka: 'kep', giysi: '#577590'},
  efektci: {sac: '#c06030', sapka: 'kulaklik', giysi: '#b5838d'},
  montajci: {sac: '#2b2b2b', sapka: 'gozluk', giysi: '#6d597a'},
  'kapak-tasarimci': {sac: '#c06030', sapka: 'bere', giysi: '#f4a300'},
};
const avatarAyar = (id) => AVATAR[id] || {sac: ['#3b2a20', '#2b2b2b', '#8d5524'][id.length % 3], sapka: id.endsWith('seo') ? 'gozluk' : id.endsWith('yayinci') ? 'kulaklik' : 'yok', giysi: ODALAR.find((o) => o.ajanlar.includes(id))?.renk || '#888'};

function kutu(x, y, z, w, d, h, renk) {
  // izometrik kutu: üst, sol-ön (y yüzü), sağ-ön (x yüzü)
  return [
    el('svg:polygon', {points: nok([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]), fill: ton(renk, -0.15), stroke: '#2a2320', 'stroke-width': 1}),
    el('svg:polygon', {points: nok([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]), fill: ton(renk, -0.3), stroke: '#2a2320', 'stroke-width': 1}),
    el('svg:polygon', {points: nok([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]), fill: renk, stroke: '#2a2320', 'stroke-width': 1}),
  ];
}

function avatarCiz(id, durum, [px, py]) {
  const a = avatarAyar(id);
  const g = el('svg:g', {class: 'avatar'});
  const ten = '#f2c09a';
  g.append(
    el('svg:ellipse', {cx: 0, cy: 6, rx: 15, ry: 13, fill: a.giysi, stroke: '#2a2320', 'stroke-width': 1.5}),
    el('svg:circle', {cx: 0, cy: -14, r: 13, fill: ten, stroke: '#2a2320', 'stroke-width': 1.5}),
    el('svg:path', {d: 'M -13 -15 A 13 13 0 0 1 13 -15 Q 6 -21 0 -20 Q -6 -21 -13 -15 Z', fill: a.sac, stroke: '#2a2320', 'stroke-width': 1.2})
  );
  if (durum === 'uyuyor') g.append(el('svg:path', {d: 'M -8 -13 q 3 3 6 0 M 2 -13 q 3 3 6 0', fill: 'none', stroke: '#2a2320', 'stroke-width': 1.5}));
  else if (durum === 'hata') g.append(el('svg:path', {d: 'M -8 -16 l 5 5 m 0 -5 l -5 5 M 3 -16 l 5 5 m 0 -5 l -5 5', stroke: '#2a2320', 'stroke-width': 1.5}));
  else g.append(el('svg:circle', {cx: -5, cy: -13, r: 2, fill: '#2a2320'}), el('svg:circle', {cx: 5, cy: -13, r: 2, fill: '#2a2320'}));
  g.append(el('svg:circle', {cx: -8, cy: -8, r: 2.5, fill: '#ff8a8a', opacity: 0.6}), el('svg:circle', {cx: 8, cy: -8, r: 2.5, fill: '#ff8a8a', opacity: 0.6}));
  if (a.sapka === 'tac') g.append(el('svg:path', {d: 'M -9 -25 l -2 -9 l 6 5 l 5 -8 l 5 8 l 6 -5 l -2 9 Z', fill: '#f5c518', stroke: '#2a2320', 'stroke-width': 1.2}));
  if (a.sapka === 'bere' || a.sapka === 'bere2') g.append(el('svg:path', {d: 'M -12 -21 Q -10 -33 2 -31 Q 13 -29 12 -21 Z', fill: a.sapka === 'bere' ? '#c0392b' : '#3a86ff', stroke: '#2a2320', 'stroke-width': 1.2}));
  if (a.sapka === 'kep') g.append(el('svg:path', {d: 'M -12 -20 Q -11 -32 0 -32 Q 11 -32 12 -20 Z M 8 -21 L 22 -19 L 12 -17 Z', fill: '#2a2320'}));
  if (a.sapka === 'kulaklik') g.append(el('svg:path', {d: 'M -14 -12 Q -15 -31 0 -31 Q 15 -31 14 -12', fill: 'none', stroke: '#2a2320', 'stroke-width': 2.5}), el('svg:rect', {x: -17, y: -17, width: 6, height: 9, rx: 2, fill: '#e63946'}), el('svg:rect', {x: 11, y: -17, width: 6, height: 9, rx: 2, fill: '#e63946'}));
  if (a.sapka === 'gozluk') g.append(el('svg:circle', {cx: -5, cy: -13, r: 4.5, fill: 'none', stroke: '#2a2320', 'stroke-width': 1.3}), el('svg:circle', {cx: 5, cy: -13, r: 4.5, fill: 'none', stroke: '#2a2320', 'stroke-width': 1.3}));
  const dis = el('svg:g', {transform: `translate(${px},${py})`}, g);
  if (durum === 'uyuyor') dis.append(el('svg:text', {class: 'zzz', x: 12, y: -30, 'font-size': 13, 'font-weight': 800, fill: '#7a6f63'}, 'z z'));
  if (durum === 'hata') dis.append(el('svg:text', {x: 14, y: -28, 'font-size': 20, 'font-weight': 900, fill: '#d62828'}, '!'));
  if (durum === 'calisiyor') dis.append(el('svg:g', {class: 'balon', transform: 'translate(20,-34)'}, el('svg:rect', {x: -2, y: -11, width: 30, height: 18, rx: 9, fill: '#fffaf1', stroke: '#2a2320', 'stroke-width': 1.3}), ...[0, 1, 2].map((i) => el('svg:circle', {class: 'n' + i, cx: 6 + i * 7, cy: -2, r: 2.4, fill: '#e76f51'}))));
  return dis;
}

function etiketCiz(ajan, [px, py], genis) {
  const g = el('svg:g', {transform: `translate(${px},${py})`});
  const w = genis ? 168 : 118;
  const etk = ajan.durum === 'calisiyor' ? ajan.etkinlik || 'çalışıyor' : ajan.durum === 'hata' ? 'hata: ' + (ajan.etkinlik || '') : 'uyuyor';
  const kirp = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  g.append(
    el('svg:rect', {class: 'etiket-kutu', x: -w / 2, y: -50, width: w, height: 50, rx: 8, filter: 'url(#golge)'}),
    el('svg:text', {class: 'etiket-ad', x: -w / 2 + 9, y: -33}, kirp(ajan.ad, genis ? 20 : 14)),
    el('svg:circle', {class: 'nokta-' + ajan.durum, cx: -w / 2 + 12, cy: -20, r: 4}),
    el('svg:text', {class: 'etiket-alt', x: -w / 2 + 21, y: -16}, kirp(etk, genis ? 22 : 14)),
    el('svg:text', {class: 'etiket-token', x: -w / 2 + 9, y: -3}, ajan.tokenBugun ? `bugün ${fmtToken(ajan.tokenBugun)} token` : '')
  );
  return g;
}

const POZ = {}; // ajan id -> masa ekran koordinatı (uçan zarflar için)
const ucanlar = el('svg:g', {class: 'ucanlar'});

function bolme(points, renk) {
  // alt kısım dolu, üst kısım cam
  return el('svg:polygon', {points, fill: renk, stroke: '#2a2320', 'stroke-width': 1});
}

function ofisCiz() {
  const svg = $('#ofis');
  const ajanlar = Object.fromEntries((D.durum?.ajanlar || []).map((a) => [a.id, a]));
  svg.innerHTML = '';
  svg.append(el('svg:defs', {}, el('svg:filter', {id: 'golge', x: '-20%', y: '-20%', width: '140%', height: '160%'}, el('svg:feDropShadow', {dx: 0, dy: 2, stdDeviation: 2, 'flood-opacity': 0.18}))));
  const kok = el('svg:g');
  const ust = el('svg:g');
  svg.append(kok);
  const {w: BW, d: BD} = BINA;
  const [k1, k2] = BINA.koridor;
  const DH = 2.9; // dış duvar yüksekliği

  // zemin döşemesi (kalınlıklı)
  kok.append(...kutu(-0.25, -0.25, -0.35, BW + 0.5, BD + 0.5, 0.35, '#cdbb9a'));
  kok.append(el('svg:polygon', {points: nok([0, 0], [BW, 0], [BW, BD], [0, BD]), fill: '#e8dcc4', stroke: '#2a2320', 'stroke-width': 1}));
  // dış duvarlar (arka-sağ y=0, arka-sol x=0) + pencereler
  kok.append(
    el('svg:polygon', {points: nok([0, 0, 0], [BW, 0, 0], [BW, 0, DH], [0, 0, DH]), fill: '#f3ead8', stroke: '#2a2320', 'stroke-width': 1.2}),
    el('svg:polygon', {points: nok([0, 0, 0], [0, BD, 0], [0, BD, DH], [0, 0, DH]), fill: '#e2d6bf', stroke: '#2a2320', 'stroke-width': 1.2}),
    el('svg:polygon', {points: nok([0, 0, DH], [BW, 0, DH], [BW, -0.25, DH], [-0.25, -0.25, DH], [-0.25, BD, DH], [0, BD, DH]), fill: '#b9a685', stroke: '#2a2320', 'stroke-width': 1})
  );
  for (let x = 1.4; x < BW - 1; x += 2.75) kok.append(el('svg:polygon', {class: 'pencere', points: nok([x, 0, 1.75], [x + 1.6, 0, 1.75], [x + 1.6, 0, 2.6], [x, 0, 2.6]), fill: '#bfe3f0', stroke: '#2a2320', 'stroke-width': 1}));
  for (let y = 1.4; y < BD - 1; y += 2.75) kok.append(el('svg:polygon', {class: 'pencere', points: nok([0, y, 1.75], [0, y + 1.6, 1.75], [0, y + 1.6, 2.6], [0, y, 2.6]), fill: '#a9d3e3', stroke: '#2a2320', 'stroke-width': 1}));
  // bina tabelası: çatıda, direklerle taşınan levha (ajan etiketlerinin üstünde kalır)
  const TL = 9.6, tx0 = BW / 2 - TL / 2, Z1 = DH + 0.55, Z2 = Z1 + 0.68;
  for (const px of [tx0 + 0.8, tx0 + TL - 0.8]) kok.append(el('svg:polyline', {points: nok([px, -0.12, DH], [px, -0.12, Z1]), stroke: '#2a2320', 'stroke-width': 3, fill: 'none'}));
  kok.append(el('svg:polygon', {points: nok([tx0, -0.12, Z1], [tx0 + TL, -0.12, Z1], [tx0 + TL, -0.12, Z2], [tx0, -0.12, Z2]), fill: '#2a2320', stroke: '#c9a227', 'stroke-width': 2}));
  const [tx, ty] = iso(tx0 + 0.45, -0.12, Z1 + 0.15);
  kok.append(el('svg:text', {class: 'bina-yazi', transform: `matrix(0.866,0.5,0,1,${tx},${ty})`}, 'VİDEO ÜRETİM OFİSİ'));

  const odaCiz = (o) => {
    const {x, y, w, d, renk} = o;
    const H = o.sosyal ? 1.05 : 1.55, CAM = o.sosyal ? 0.5 : 0.85; // koridora bakan duvar alçak
    const g = el('svg:g', {class: 'oda', on: {click: () => ajanAc(o.ajanlar.length === 1 ? o.ajanlar[0] : null, o)}});
    g.append(el('svg:polygon', {class: 'zeminp', points: nok([x, y], [x + w, y], [x + w, y + d], [x, y + d]), fill: ton(renk, 0.8), stroke: ton(renk, -0.35), 'stroke-width': 1.2}));
    // bölme duvarlar: binanın dış duvarına dayanmayan kenarlar
    if (y > 0.5) {
      g.append(
        bolme(nok([x, y, 0], [x + w, y, 0], [x + w, y, CAM], [x, y, CAM]), renk),
        el('svg:polygon', {class: 'cam', points: nok([x, y, CAM], [x + w, y, CAM], [x + w, y, H], [x, y, H])}),
        el('svg:polyline', {points: nok([x, y, H], [x + w, y, H]), stroke: '#2a2320', 'stroke-width': 1.5, fill: 'none'})
      );
      for (let i = 1; i < w; i += 1.5) g.append(el('svg:polyline', {points: nok([x + i, y, CAM], [x + i, y, H]), stroke: ton(renk, -0.3), 'stroke-width': 1}));
    } else {
      g.append(el('svg:polygon', {points: nok([x, y + 0.02, 0], [x + w, y + 0.02, 0], [x + w, y + 0.02, 0.35], [x, y + 0.02, 0.35]), fill: renk, stroke: '#2a2320', 'stroke-width': 1}));
    }
    if (x > 0.5) {
      g.append(
        bolme(nok([x, y, 0], [x, y + d, 0], [x, y + d, CAM], [x, y, CAM]), ton(renk, -0.15)),
        el('svg:polygon', {class: 'cam', points: nok([x, y, CAM], [x, y + d, CAM], [x, y + d, H], [x, y, H])}),
        el('svg:polyline', {points: nok([x, y, H], [x, y + d, H]), stroke: '#2a2320', 'stroke-width': 1.5, fill: 'none'})
      );
    } else {
      g.append(el('svg:polygon', {points: nok([x + 0.02, y, 0], [x + 0.02, y + d, 0], [x + 0.02, y + d, 0.35], [x + 0.02, y, 0.35]), fill: ton(renk, -0.15), stroke: '#2a2320', 'stroke-width': 1}));
    }
    // halı
    g.append(el('svg:polygon', {points: nok([x + 0.9, y + d - 2.1], [x + w - 0.9, y + d - 2.1], [x + w - 0.9, y + d - 0.6], [x + 0.9, y + d - 0.6]), fill: ton(renk, 0.3), stroke: ton(renk, -0.3), 'stroke-width': 2, 'stroke-dasharray': '6 4'}));
    const [ex, ey] = iso(x + 0.35, y + d - 0.3);
    g.append(el('svg:text', {class: 'oda-yazi', transform: `matrix(0.866,0.5,-0.866,0.5,${ex},${ey})`}, o.baslik));
    const n = o.ajanlar.length;
    o.ajanlar.forEach((id, i) => {
      const a = ajanlar[id] || {id, ad: id, durum: 'uyuyor'};
      const mx = n === 1 ? x + w / 2 - 1.1 : x + 0.5 + i * ((w - 1) / n) + 0.15;
      const mw = n === 1 ? 2.2 : Math.min(1.7, (w - 1) / n - 0.1);
      const my = y + 1.9;
      const ag = el('svg:g', {class: a.durum});
      const av = iso(mx + mw / 2, my - 0.55, 0.55);
      POZ[id] = [av[0], av[1] - 20];
      ag.append(avatarCiz(id, a.durum, av));
      ag.append(...kutu(mx, my, 0, mw, 0.9, 0.7, '#c9a27a'));
      ag.append(el('svg:polygon', {class: 'ekran', points: nok([mx + 0.35, my + 0.3, 0.75], [mx + mw - 0.35, my + 0.3, 0.75], [mx + mw - 0.35, my + 0.3, 1.45], [mx + 0.35, my + 0.3, 1.45]), fill: '#3b4a5a', stroke: '#2a2320', 'stroke-width': 1.2}));
      g.append(ag);
      const [lx, ly] = iso(mx + mw / 2, my - 0.6, 2.25 + (n > 1 && i % 2 ? 0.9 : 0));
      ust.append(etiketCiz(a, [lx, ly - 4], n === 1));
    });
    const [bx, by] = iso(x + w - 0.6, y + 0.6);
    g.append(el('svg:rect', {x: bx - 6, y: by - 12, width: 12, height: 12, rx: 2, fill: '#e07a5f', stroke: '#2a2320'}), el('svg:circle', {cx: bx, cy: by - 22, r: 11, fill: '#5aa469', stroke: '#2a2320'}));
    kok.append(g);
  };

  const sirala = (l) => [...l].sort((a, b) => a.x + a.y - (b.x + b.y));
  sirala(ODALAR.filter((o) => !o.sosyal)).forEach(odaCiz);

  // koridor: yolluk, kanat yazıları, su sebili, kanepe, bitkiler
  kok.append(el('svg:polygon', {points: nok([0, k1], [BW, k1], [BW, k2], [0, k2]), fill: '#d9ceb8', stroke: 'none'}));
  kok.append(el('svg:polygon', {points: nok([1.2, k1 + 0.55], [BW - 1.2, k1 + 0.55], [BW - 1.2, k2 - 0.55], [1.2, k2 - 0.55]), fill: '#c97b63', stroke: '#2a2320', 'stroke-width': 1}));
  kok.append(el('svg:polygon', {points: nok([1.4, k1 + 0.7], [BW - 1.4, k1 + 0.7], [BW - 1.4, k2 - 0.7], [1.4, k2 - 0.7]), fill: 'none', stroke: '#f1d3b3', 'stroke-width': 1.5, 'stroke-dasharray': '5 4'}));
  for (const [x0, metin] of [[2.4, '▲ PRODÜKSİYON KANADI'], [12.4, '▼ SOSYAL MEDYA KANADI']]) {
    const [ex, ey] = iso(x0, k1 + 1.95);
    kok.append(el('svg:text', {class: 'koridor-yazi', transform: `matrix(0.866,0.5,-0.866,0.5,${ex},${ey})`}, metin));
  }
  kok.append(...kutu(BW - 0.9, k1 + 0.45, 0, 0.6, 0.6, 1.1, '#e9eef2'));
  kok.append(...kutu(BW - 0.85, k1 + 0.5, 1.1, 0.5, 0.5, 0.5, '#7cc6e6'));
  kok.append(...kutu(0.35, k1 + 0.4, 0, 0.7, 1.2, 0.45, '#6d8a96'), ...kutu(0.35, k1 + 0.4, 0.45, 0.25, 1.2, 0.45, '#5b7783'));
  for (const xx of [8.4, 15.9]) {
    const [bx, by] = iso(xx, k1 + 0.3);
    kok.append(el('svg:rect', {x: bx - 7, y: by - 14, width: 14, height: 14, rx: 2, fill: '#e07a5f', stroke: '#2a2320'}), el('svg:circle', {cx: bx, cy: by - 26, r: 13, fill: '#4f9a5f', stroke: '#2a2320'}));
  }

  sirala(ODALAR.filter((o) => o.sosyal)).forEach(odaCiz);
  kok.append(ust);
  const b = kok.getBBox();
  svg.setAttribute('viewBox', `${b.x - 10} ${b.y - 10} ${b.width + 20} ${b.height + 20}`);
  svg.style.aspectRatio = `${b.width + 20} / ${b.height + 20}`;
  svg.append(ucanlar);
}

// Görev zarfı: Şef'ten ajana (gidiş) ya da ajandan Şef'e (bitti, yeşil onay)
function ucur(kimden, kime, bitti) {
  const A = POZ[kimden], B = POZ[kime];
  if (!A || !B || kimden === kime) return;
  const g = el('svg:g', {class: 'zarf'});
  if (bitti) g.append(el('svg:circle', {r: 11, fill: '#2a9d8f', stroke: '#fff', 'stroke-width': 2}), el('svg:path', {d: 'M -5 0 l 3.5 4 l 6.5 -8', stroke: '#fff', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round'}));
  else g.append(el('svg:rect', {x: -12, y: -8, width: 24, height: 16, rx: 2, fill: '#fffaf1', stroke: '#2a2320', 'stroke-width': 1.5}), el('svg:path', {d: 'M -12 -8 L 0 2 L 12 -8', fill: 'none', stroke: '#2a2320', 'stroke-width': 1.5}), el('svg:circle', {cx: 0, cy: 2, r: 3, fill: '#e76f51'}));
  ucanlar.append(g);
  const sure = 1300, t0 = performance.now();
  const tepe = Math.min(A[1], B[1]) - 90;
  const adim = (now) => {
    const t = Math.min(1, (now - t0) / sure);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const x = A[0] + (B[0] - A[0]) * e;
    const y = (1 - e) * (1 - e) * A[1] + 2 * (1 - e) * e * tepe + e * e * B[1];
    g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(1 + Math.sin(t * Math.PI) * 0.35).toFixed(2)})`);
    if (t < 1) requestAnimationFrame(adim);
    else g.remove();
  };
  requestAnimationFrame(adim);
}

// ---------------- Ajan detayı ----------------
async function ajanAc(id, oda) {
  if (!D.dersler || !Object.keys(D.dersler).length) D.dersler = await api('/api/dersler');
  const ajanlar = (D.durum?.ajanlar || []).filter((a) => (id ? a.id === id : oda.ajanlar.includes(a.id)));
  const ic = $('#ajanIcerik');
  ic.innerHTML = '';
  ic.append(el('h2', {}, oda.baslik));
  for (const a of ajanlar) {
    const satirlar = D.kayit.filter((k) => k.ajan === a.id).slice(-12).reverse(); // en yeni en üstte
    ic.append(
      el('div', {class: 'kart'},
        el('h3', {}, `${a.ad} `, el('small', {}, `(${a.id})`)),
        el('div', {}, `Durum: ${a.durum}${a.etkinlik ? ' — ' + a.etkinlik : ''}`),
        el('div', {class: 'ipucu'}, `Bugün: ${fmtToken(a.tokenBugun)} token${a.hikaye ? ' · hikaye: ' + a.hikaye : ''}`),
        satirlar.length ? el('div', {class: 'kayit'}, satirlar.map(kayitSatiri)) : null,
        a.id !== 'sef' && a.id !== 'ses' && D.dersler[a.id] ? el('details', {class: 'ders'}, el('summary', {}, 'Ders defteri'), el('pre', {}, D.dersler[a.id])) : null
      )
    );
  }
  $('#ajanDialog').showModal();
}

// ---------------- Hikayeler ----------------
const ADIMLAR = [
  ['senaryo', 'Senaryo'],
  ['onay', 'Onay'],
  ['karakter', 'Karakter'],
  ['ses', 'Ses'],
  ['video', 'Video'],
  ['sosyal', 'Sosyal'],
  ['yayin', 'Yayın'],
];
function hikayeListeCiz() {
  const k = $('#hikayeListe');
  k.innerHTML = '';
  for (const h of D.hikayeler) {
    k.append(
      el('button', {class: 'kart hikaye-oge' + (h.slug === D.secili ? ' secili' : ''), on: {click: () => hikayeSec(h.slug)}},
        el('div', {}, el('b', {}, h.baslik), el('br'), el('small', {}, h.slug)),
        el('small', {}, {senaryo: 'senaryo yazılıyor', onay: 'onay bekliyor', ses: 'ses bekliyor', video: 'video', sosyal: 'video hazır', yayin: 'paketler hazır'}[h.asama] || h.asama)
      )
    );
  }
}
async function hikayeSec(slug) {
  D.secili = slug;
  hikayeListeCiz();
  D.detay = await api('/api/hikaye/' + slug);
  detayCiz();
}
// alan: iş kuyruğa alınınca temizlenecek metin kutusu
const islem = async (tip, ek = {}, alan = null) => {
  try {
    await api(`/api/hikaye/${D.secili}/islem`, {tip, ...ek});
    if (alan) alan.value = '';
  } catch (e) {
    alert(e.message);
  }
};
// Aşama bölümü: başlık satırında numara, ad ve durum; içinde o aşamanın içeriği ve düzeltme alanı.
// Açık/kapalı durumu yeniden çizimde korunur (D.acikBolum).
function bolum(no, id, baslik, durum, acik, ...icerik) {
  D.acikBolum ||= {};
  const anahtar = `${D.secili}:${id}`;
  const d = el('details', {class: 'kart bolum bolum-' + durum.tur},
    el('summary', {},
      el('span', {class: 'bolum-no'}, String(no)),
      el('span', {class: 'bolum-ad'}, baslik),
      el('span', {class: 'bolum-durum'}, durum.metin)
    ),
    el('div', {class: 'bolum-ic'}, ...icerik)
  );
  d.open = anahtar in D.acikBolum ? D.acikBolum[anahtar] : acik;
  d.addEventListener('toggle', () => (D.acikBolum[anahtar] = d.open));
  return d;
}
// Düzeltme alanı: metin kutusu + düğme; iş kuyruğa alınınca kutu temizlenir.
// bosOlur: kutu boşken de düğme çalışır (ör. kapakları baştan tasarla)
function duzeltAlani(yerTutucu, dugme, tip, ek = {}, bosOlur = false) {
  const fb = el('textarea', {rows: 2, placeholder: yerTutucu});
  return el('div', {class: 'duzelt'}, fb,
    el('div', {class: 'satir'}, el('button', {on: {click: () => (fb.value.trim() || bosOlur) && islem(tip, {metin: fb.value.trim(), ...ek}, fb)}}, dugme)));
}

function detayCiz() {
  const h = D.detay;
  const k = $('#hikayeDetay');
  k.innerHTML = '';
  if (!h) return;
  const ad = h.adimlar;
  const tamam = {senaryo: ad.senaryo, onay: ad.onay, karakter: ad.karakter, ses: ad.ses, video: ad.video, sosyal: ad.sosyal, yayin: ad.yayin};
  const isVar = D.durum?.is?.slug === h.slug || (D.durum?.kuyruk || []).some((i) => i.slug === h.slug);
  const B = (bitti, simdi, bekliyorMetin = 'bekliyor') =>
    bitti ? {tur: 'tamam', metin: '✓ hazır'} : simdi ? {tur: 'simdi', metin: isVar ? '⏳ çalışıyor' : '● sırada sen varsın'} : {tur: 'bekliyor', metin: bekliyorMetin};
  const simdi = h.asama;

  // Üst özet
  k.append(
    el('div', {class: 'kart'},
      el('h3', {}, h.baslik),
      el('div', {class: 'adimlar'}, ADIMLAR.map(([id, ad_]) => el('span', {class: 'adim' + (tamam[id] ? ' tamam' : '') + (simdi === id ? ' simdi' : '')}, ad_))),
      isVar ? el('div', {class: 'ipucu'}, '⏳ Bu hikaye için çalışan/bekleyen iş var — ofisten izleyebilirsin.') : null
    )
  );

  // 1. Hikaye (konu)
  k.append(bolum(1, 'hikaye', 'Hikaye', {tur: 'tamam', metin: '✓'}, false,
    el('pre', {class: 'metin'}, h.konu),
    duzeltAlani('Konuyu değiştir: yeni konuyu yaz (senaryo baştan yazılır, yeniden onay ister)', 'Konuyu değiştir', 'konu_revize')
  ));

  // 2. Senaryo
  k.append(bolum(2, 'senaryo', 'Senaryo', ad.onay ? {tur: 'tamam', metin: '✓ onaylandı'} : ad.senaryo ? {tur: 'simdi', metin: '● onay bekliyor'} : B(false, simdi === 'senaryo'), !ad.onay,
    h.senaryo
      ? [
          h.zamanlama ? el('div', {class: 'ipucu'}, `Seslendirme süresi: ${h.zamanlama.toFixed(1)} sn`) : null,
          el('pre', {class: 'metin'}, h.senaryo.replace(/^#.*\n+/, '')),
          el('details', {}, el('summary', {}, 'Yönetmen notları'), el('pre', {class: 'metin'}, h.notlar || '—')),
          duzeltAlani('Senaryoda neyi değiştirelim?', 'Senaryoyu düzelt', 'senaryo_revize'),
          !ad.onay ? el('div', {class: 'satir'}, el('button', {class: 'birincil', on: {click: () => islem('senaryo_onay')}}, 'Onayla → karakterler')) : null,
        ]
      : el('div', {class: 'ipucu'}, 'Senaryo yazılıyor…')
  ));

  // 3. Karakterler
  k.append(bolum(3, 'karakter', 'Karakterler', B(ad.karakter, simdi === 'karakter' || (ad.onay && !ad.karakter), 'senaryo onayı bekliyor'), ad.onay && !ad.ses,
    ad.karakter
      ? [
          el('img', {src: `/dosya/${h.slug}/04_karakterler.png?${Date.now()}`, style: 'width:100%;height:280px;object-fit:cover;object-position:top;border-radius:8px', alt: 'Karakterler'}),
          duzeltAlani('Karakterlerde neyi değiştirelim? (görünüş, kıyafet, renk, ses ayarı…)', 'Karakterleri düzelt', 'karakter_revize'),
        ]
      : el('div', {class: 'ipucu'}, ad.onay ? 'Karakterler tasarlanıyor…' : 'Senaryo onaylanınca karakterler tasarlanır.')
  ));

  // 4. Ses
  const sesIc = [];
  if (ad.onay) {
    const dosya = el('input', {type: 'file', accept: 'audio/*'});
    sesIc.push(
      h.sesKaynak ? el('div', {class: 'ipucu'}, `Mevcut ses: ${{chatterbox: 'Chatterbox (sesin)', elevenlabs: 'ElevenLabs', piper: 'Piper test', kayit: 'kendi kaydın'}[h.sesKaynak]}`) : null,
      ad.ses ? el('audio', {controls: true, src: `/dosya/${h.slug}/02_ses/kayit.wav?${Date.now()}`, style: 'width:100%'}) : null,
      el('div', {class: 'satir'},
        el('button', {class: ad.ses ? '' : 'birincil', disabled: !D.ayarlar.chatterbox, title: D.ayarlar.chatterbox ? 'Ücretsiz, bilgisayarında çalışır; 30 sn ses ≈ 6-8 dk' : 'Chatterbox ortamı ya da gizli/chatterbox_ref.wav yok', on: {click: () => islem('ses', {kaynak: 'chatterbox'})}}, 'Chatterbox (sesim)'),
        el('button', {on: {click: () => islem('ses', {kaynak: 'piper'})}}, 'Piper test sesi'),
        el('button', {disabled: !D.ayarlar.elevenlabs, title: D.ayarlar.elevenlabs ? '' : '.env içinde ElevenLabs ayarları yok', on: {click: () => confirm('ElevenLabs kredisi harcanacak (önbellekte olan satırlar hariç). Devam?') && islem('ses', {kaynak: 'elevenlabs'})}}, 'ElevenLabs')
      ),
      el('p', {class: 'ipucu'}, 'Her cümle ayrı üretilir ve saklanır; rakamlar yazıyla, markalar okunuş sözlüğüyle okunur (altyazıda yazıldığı gibi kalır). Chatterbox yavaştır: 30 sn ses ≈ 6-8 dk.'),
      h.sesKaynak === 'chatterbox'
        ? (() => {
            const yen = el('input', {type: 'text', placeholder: 'Kötü okunan kelime/ifade (ör. ninem)'});
            return el('div', {class: 'duzelt'}, el('label', {}, 'Bir cümle kötü mü okundu?'), el('div', {class: 'satir'}, yen, el('button', {on: {click: () => yen.value.trim() && islem('ses', {kaynak: 'chatterbox', yenile: yen.value.trim()}, yen)}}, 'O cümleyi tekrar üret')));
          })()
        : null,
      el('details', {}, el('summary', {}, 'Kendi kaydını yükle'),
        dosya,
        el('button', {on: {click: async () => {
          const f = dosya.files[0];
          if (!f) return;
          const r = await fetch(`/api/hikaye/${h.slug}/ses-yukle?ad=${encodeURIComponent(f.name)}`, {method: 'POST', body: f});
          if (!r.ok) alert('yükleme hatası');
          hikayeSec(h.slug);
        }}}, 'Yükle')),
      D.kredi?.bagli ? el('div', {class: 'ipucu'}, `ElevenLabs kalan kredi: ${D.kredi.kalan?.toLocaleString('tr-TR')} / ${D.kredi.limit?.toLocaleString('tr-TR')}`) : null
    );
  } else sesIc.push(el('div', {class: 'ipucu'}, 'Senaryo onaylanınca ses üretilebilir.'));
  k.append(bolum(4, 'ses', 'Ses', B(ad.ses, simdi === 'ses', 'senaryo onayı bekliyor'), simdi === 'ses', ...sesIc));

  // 5. Video
  k.append(bolum(5, 'video', 'Video', B(ad.video, simdi === 'video', 'ses bekliyor'), simdi === 'video' || simdi === 'sosyal',
    ad.ses
      ? [
          ad.video ? el('video', {controls: true, src: `/dosya/${h.slug}/cikti/${h.slug}.mp4?${Date.now()}`}) : null,
          el('div', {class: 'satir'}, el('button', {class: ad.video ? '' : 'birincil', on: {click: () => islem('video')}}, ad.video ? 'Baştan üret' : 'Videoyu üret')),
          ad.video ? duzeltAlani('Videoda gördüğün sorunlar (ders defterine işlenir ve düzeltilir)', 'Düzelt + ders kaydet', 'geri_bildirim') : null,
        ]
      : el('div', {class: 'ipucu'}, 'Ses hazır olunca video üretilebilir.')
  ));

  // 6. Yayın (sosyal paketler)
  const yayinIc = [];
  if (ad.video) yayinIc.push(el('div', {class: 'satir'}, el('button', {class: ad.sosyal ? '' : 'birincil', on: {click: () => islem('sosyal')}}, ad.sosyal ? 'Paketleri yenile' : 'Sosyal medya paketlerini hazırla')));
  if (ad.sosyal) yayinIc.push(duzeltAlani('Kapakta neyi değiştirelim? (boş bırakıp düğmeye basarsan kapaklar baştan tasarlanır)', 'Kapakları yeniden tasarla', 'kapak', {}, true));
  else yayinIc.push(el('div', {class: 'ipucu'}, 'Video hazır olunca paketler hazırlanır.'));
  if (ad.sosyal) {
    const P = {youtube: ['YouTube', '#e63946'], instagram: ['Instagram', '#c13584'], tiktok: ['TikTok', '#2b2d42']};
    for (const [p, [ad_, renk]] of Object.entries(P)) {
      const pk = h.paketler[p];
      if (!pk) continue;
      const bagli = D.ayarlar[p];
      yayinIc.push(
        el('div', {class: 'kart platform', style: `--p:${renk}`},
          el('h3', {}, ad_, pk.yayin ? el('small', {}, ' · ✓ yayınlandı') : ''),
          el('img', {src: `/dosya/${h.slug}/yayin/${p}/kapak.png?${Date.now()}`, alt: 'kapak'}),
          pk.baslik ? el('b', {}, pk.baslik) : null,
          el('pre', {class: 'metin'}, pk.aciklama),
          pk.yayin?.url ? el('a', {href: pk.yayin.url, target: '_blank'}, pk.yayin.url) : null,
          el('div', {class: 'satir'},
            el('button', {class: 'birincil', disabled: !bagli || Boolean(pk.yayin), title: bagli ? '' : `${ad_} bağlantısı .env içinde kurulmamış`, on: {click: () => confirm(`${ad_}'a yayınlansın mı?\n\n${pk.baslik || pk.aciklama.slice(0, 80)}` + (p === 'instagram' ? '\n\nDİKKAT: Instagram\'da gizli paylaşım yoktur; Reels herkese açık yayınlanır (deneme Reels\'i ayarı açıksa yalnızca takip etmeyenlere gösterilir).' : '')) && islem('yayinla', {platform: p})}}, 'Yayınla'),
            el('button', {on: {click: () => navigator.clipboard.writeText((pk.baslik ? pk.baslik + '\n\n' : '') + pk.aciklama)}}, 'Metni kopyala'),
            el('a', {href: `/dosya/${h.slug}/cikti/${h.slug}.mp4`, download: `${h.slug}.mp4`}, el('button', {}, 'Videoyu indir'))
          ),
          !bagli ? el('div', {class: 'ipucu'}, 'Hesap henüz bağlı değil: metni kopyalayıp videoyu elle yükleyebilirsin.') : null
        )
      );
    }
  }
  k.append(bolum(6, 'yayin', 'Yayın', ad.yayin ? {tur: 'tamam', metin: '✓ yayınlandı'} : ad.sosyal ? {tur: 'simdi', metin: '● paketler hazır'} : B(false, simdi === 'sosyal', 'video bekliyor'), simdi === 'sosyal' || simdi === 'yayin', ...yayinIc));

  // Son kayıtlar
  const son = (h.log || []).slice(-25).reverse();
  if (son.length) k.append(el('details', {class: 'kart'}, el('summary', {}, 'Bu hikayenin iş kaydı (en yeni üstte)'), el('div', {class: 'kayit'}, son.map(kayitSatiri))));
}

// ---------------- Kayıt ----------------
function kayitSatiri(s) {
  const ajan = (D.durum?.ajanlar || []).find((a) => a.id === s.ajan);
  return el('div', {class: 's ' + s.tur}, el('span', {class: 'z'}, saat(s.t).slice(0, 5)), el('span', {class: 'a', title: s.ajan || ''}, ({yt: 'YT ', ig: 'IG ', tt: 'TT '}[String(s.ajan).slice(0, 2)] && String(s.ajan)[2] === '-' ? {yt: 'YT ', ig: 'IG ', tt: 'TT '}[String(s.ajan).slice(0, 2)] : '') + (ajan?.ad || s.ajan || '')), el('span', {class: 'm'}, s.tur === 'gorev-bitti' ? '✓ görev bitti' : s.metin));
}
function kayitEkle(s) {
  if (D.dersIs && s.is === D.dersIs) dersIlerleme(s);
  if (s.tur === 'gorev') ucur('sef', String(s.metin).split(':')[0].trim());
  if (s.tur === 'gorev-bitti') ucur(s.metin, 'sef', true);
  D.kayit.push(s);
  if (D.kayit.length > 600) D.kayit.shift();
  const k = $('#canliKayit');
  k.prepend(kayitSatiri(s)); // en yeni en üstte
  if (k.children.length > 600) k.lastChild.remove();
  if (k.parentElement.scrollTop < 40) k.parentElement.scrollTop = 0;
}

// ---------------- Üst bilgi ----------------
function ustCiz() {
  const d = D.durum;
  if (!d) return;
  const calisan = d.ajanlar.filter((a) => a.durum === 'calisiyor').length;
  $('#ozet').innerHTML = `Ofiste <b>${d.ajanlar.length} ajan</b>, şu an <b>${calisan}</b> çalışıyor. Bugün toplam <b>${fmtToken(d.tokenBugun)} token</b>.`;
  const r = $('#rozetler');
  r.innerHTML = '';
  const a = D.ayarlar;
  for (const [k, ad] of [['chatterbox', 'Chatterbox'], ['elevenlabs', 'ElevenLabs'], ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']]) r.append(el('span', {class: 'rozet ' + (a[k] ? 'ok' : 'yok'), title: a[k] ? 'bağlı' : '.env içinde ayar yok'}, ad));
  if (D.kredi?.bagli) r.append(el('span', {class: 'rozet'}, `kredi ${D.kredi.kalan?.toLocaleString('tr-TR')}`));
  if (a.model) r.append(el('span', {class: 'rozet', title: 'Şef oturumunun modeli (.env: PANEL_MODEL)'}, 'model: ' + a.model));
  const c = $('#isCubugu');
  c.innerHTML = '';
  if (d.is) {
    c.append(...[
      el('b', {}, '⏳ ' + d.is.baslik),
      el('span', {class: 'ipucu'}, `${d.is.slug || 'sanal'} · ${Math.round((Date.now() - d.is.baslangic) / 1000)} sn`),
      d.kuyruk.length ? el('span', {class: 'ipucu'}, `+${d.kuyruk.length} sırada`) : null,
      el('button', {class: 'tehlike', on: {click: () => confirm('Çalışan iş durdurulsun mu?') && api('/api/is/durdur', {})}}, 'Durdur')
    ].filter(Boolean));
  } else c.append(el('span', {class: 'bos'}, 'Şu an çalışan iş yok.'));
}

// ---------------- Dersler ----------------
async function derslerCiz(onceki) {
  D.dersler = await api('/api/dersler');
  const ad = (id) => (D.durum?.ajanlar || []).find((a) => a.id === id);
  const etiket = (id) => {
    const a = ad(id);
    const p = {yt: 'YouTube ', ig: 'Instagram ', tt: 'TikTok '}[id.slice(0, 2)];
    return (p && id[2] === '-' ? p : '') + (a?.ad || id);
  };
  $('#dersBaglamAd').textContent = D.secili ? `Seçili hikayeyi bağlam olarak ver (${D.secili})` : 'Hikaye seçili değil, genel ders olarak yazılır';
  $('#dersBaglam').disabled = !D.secili;
  const liste = $('#dersListe');
  liste.innerHTML = '';
  for (const [ajan, metin] of Object.entries(D.dersler)) {
    const sayi = (metin.match(/^## D\d+/gm) || []).length;
    const degisti = onceki && onceki[ajan] !== metin;
    liste.append(el('details', {class: 'kart ders', open: degisti || null}, el('summary', {}, `${etiket(ajan)} `, el('small', {}, `(${sayi} ders)`), degisti ? el('span', {class: 'yeni-rozet'}, 'güncellendi') : null), el('pre', {}, metin)));
  }
}
// güvenli: önce kaçış, sonra yalnızca **kalın** ve `kod`
const basitMd = (t) =>
  String(t)
    .replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c])
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
function dersIlerleme(s) {
  const k = $('#dersSonuc');
  if (s.tur === 'bitti' || s.tur === 'hata') {
    const onceki = D.dersOnceki;
    D.dersIs = null;
    k.innerHTML = '';
    k.append(el('div', {class: 'kart ders-rapor'}, el('h3', {}, s.tur === 'bitti' ? 'Analiz tamam' : 'Analiz hata verdi'), el('pre', {html: basitMd(s.metin)})));
    $('#dersEkle').disabled = false;
    derslerCiz(onceki);
    return;
  }
  const ajan = (D.durum?.ajanlar || []).find((a) => a.id === s.ajan);
  const satir = s.tur === 'gorev-bitti' ? '✓ görev bitti' : s.metin;
  const ilerleme = k.querySelector('.ilerleme');
  if (ilerleme) ilerleme.textContent = `${ajan?.ad || s.ajan || ''}: ${String(satir).slice(0, 140)}`;
}
$('#dersEkle').addEventListener('click', async () => {
  const metin = $('#dersMetin').value.trim();
  if (!metin) return;
  const slug = $('#dersBaglam').checked && D.secili ? D.secili : null;
  D.dersOnceki = {...D.dersler};
  const is = await api('/api/ders', {metin, slug});
  D.dersIs = is.id;
  $('#dersEkle').disabled = true;
  $('#dersMetin').value = '';
  const k = $('#dersSonuc');
  k.innerHTML = '';
  k.append(el('div', {class: 'kart ders-rapor'}, el('h3', {}, '⏳ Ders Analisti çalışıyor'), el('div', {class: 'ilerleme'}, is.durum === 'bekliyor' ? 'sırada bekliyor…' : 'başlıyor…'), el('details', {}, el('summary', {}, 'Gönderdiğin metin'), el('pre', {}, metin))));
});

// ---------------- Başlangıç ----------------
document.querySelectorAll('.sekmeler button').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('.sekmeler button').forEach((x) => x.classList.toggle('aktif', x === b));
    document.querySelectorAll('.sekme').forEach((s) => s.classList.toggle('gizli', s.id !== 'sekme-' + b.dataset.sekme));
    if (b.dataset.sekme === 'dersler') derslerCiz();
  })
);
$('#demoBtn').addEventListener('click', async () => {
  if (D.durum?.is && !confirm('Şu an bir iş çalışıyor; sanal senaryo sıraya eklensin mi?')) return;
  await api('/api/demo', {});
});
$('#yeniForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const konu = $('#konu').value.trim();
  if (!konu) return;
  const h = await api('/api/hikaye', {konu});
  $('#konu').value = '';
  await yenile();
  hikayeSec(h.slug);
});

async function yenile() {
  const d = await api('/api/durum');
  D.hikayeler = d.hikayeler;
  D.durum = d;
  hikayeListeCiz();
  ustCiz();
  ofisCiz();
}
(async () => {
  D.ayarlar = await api('/api/ayarlar');
  await yenile();
  if (D.hikayeler[0]) hikayeSec(D.hikayeler[0].slug);
  api('/api/kredi').then((k) => {
    D.kredi = k;
    ustCiz();
  });
  const es = new EventSource('/api/olaylar');
  es.addEventListener('durum', (e) => {
    D.durum = {...D.durum, ...JSON.parse(e.data)};
    ofisCiz();
    ustCiz();
  });
  es.addEventListener('kayit', (e) => kayitEkle(JSON.parse(e.data)));
  es.addEventListener('hikaye', async (e) => {
    const h = JSON.parse(e.data);
    const i = D.hikayeler.findIndex((x) => x.slug === h.slug);
    if (i >= 0) D.hikayeler[i] = h;
    else D.hikayeler.unshift(h);
    hikayeListeCiz();
    if (h.slug === D.secili) hikayeSec(h.slug);
  });
  setInterval(ustCiz, 5000);
})();
