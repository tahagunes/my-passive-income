// Ajan Ofisi — arayüz. Bağımlılık yok.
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

const ODALAR = [
  // Prodüksiyon Ofisi (4x2)
  {id: 'sef', baslik: 'ŞEF', renk: '#e9c46a', x: 0, y: 0, w: 5, d: 5, ajanlar: ['sef'], ofis: 'uretim'},
  {id: 'senarist', baslik: 'SENARYO', renk: '#e76f51', x: 5.6, y: 0, w: 5, d: 5, ajanlar: ['senarist']},
  {id: 'karakter', baslik: 'KARAKTER', renk: '#f4a261', x: 11.2, y: 0, w: 5, d: 5, ajanlar: ['karakter-tasarimci']},
  {id: 'ses', baslik: 'SES STÜDYOSU', renk: '#5fa8d3', x: 16.8, y: 0, w: 5, d: 5, ajanlar: ['ses']},
  {id: 'hizalayici', baslik: 'HİZALAMA', renk: '#90be6d', x: 0, y: 5.6, w: 5, d: 5, ajanlar: ['hizalayici']},
  {id: 'yonetmen', baslik: 'YÖNETMEN', renk: '#577590', x: 5.6, y: 5.6, w: 5, d: 5, ajanlar: ['yonetmen']},
  {id: 'efektci', baslik: 'EFEKT', renk: '#b5838d', x: 11.2, y: 5.6, w: 5, d: 5, ajanlar: ['efektci']},
  {id: 'montajci', baslik: 'MONTAJ', renk: '#6d597a', x: 16.8, y: 5.6, w: 5, d: 5, ajanlar: ['montajci']},
  // Sosyal Medya Ofisi
  {id: 'yt', baslik: 'YOUTUBE', renk: '#e63946', x: 0, y: 0, w: 7, d: 5.4, sosyal: true, ajanlar: ['yt-seo', 'yt-aciklama', 'yt-yayinci']},
  {id: 'ig', baslik: 'INSTAGRAM', renk: '#c13584', x: 7.6, y: 0, w: 7, d: 5.4, sosyal: true, ajanlar: ['ig-seo', 'ig-aciklama', 'ig-yayinci']},
  {id: 'tt', baslik: 'TIKTOK', renk: '#2b2d42', x: 15.2, y: 0, w: 7, d: 5.4, sosyal: true, ajanlar: ['tt-seo', 'tt-aciklama', 'tt-yayinci']},
];
const AVATAR = {
  sef: {sac: '#3b2a20', sapka: 'tac', giysi: '#264653'},
  senarist: {sac: '#5a3825', sapka: 'bere', giysi: '#e76f51'},
  'karakter-tasarimci': {sac: '#2b2b2b', sapka: 'bere2', giysi: '#f4a261'},
  ses: {sac: '#8d5524', sapka: 'kulaklik', giysi: '#5fa8d3'},
  hizalayici: {sac: '#2b2b2b', sapka: 'gozluk', giysi: '#90be6d'},
  yonetmen: {sac: '#3b2a20', sapka: 'kep', giysi: '#577590'},
  efektci: {sac: '#c06030', sapka: 'kulaklik', giysi: '#b5838d'},
  montajci: {sac: '#2b2b2b', sapka: 'gozluk', giysi: '#6d597a'},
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

function ofisCiz() {
  odalariCiz($('#ofis-uretim'), ODALAR.filter((o) => !o.sosyal));
  odalariCiz($('#ofis-sosyal'), ODALAR.filter((o) => o.sosyal));
}

function odalariCiz(svg, odalar) {
  const ajanlar = Object.fromEntries((D.durum?.ajanlar || []).map((a) => [a.id, a]));
  svg.innerHTML = '';
  svg.append(
    el('svg:defs', {}, el('svg:filter', {id: 'golge', x: '-20%', y: '-20%', width: '140%', height: '160%'}, el('svg:feDropShadow', {dx: 0, dy: 2, stdDeviation: 2, 'flood-opacity': 0.18})))
  );
  const kok = el('svg:g');
  svg.append(kok);
  const ust = el('svg:g'); // etiketler en üstte
  const mx_ = Math.max(...odalar.map((o) => o.x + o.w));
  const my_ = Math.max(...odalar.map((o) => o.y + o.d));
  kok.append(el('svg:polygon', {points: nok([-0.8, -0.8, -0.05], [mx_ + 0.8, -0.8, -0.05], [mx_ + 0.8, my_ + 0.8, -0.05], [-0.8, my_ + 0.8, -0.05]), fill: 'var(--zemin2)', stroke: 'var(--cizgi)', 'stroke-width': 2}));
  for (const o of [...odalar].sort((a, b) => a.x + a.y - (b.x + b.y))) {
    const {x, y, w, d, renk} = o;
    const H = 2.1;
    const g = el('svg:g', {class: 'oda', on: {click: () => ajanAc(o.ajanlar.length === 1 ? o.ajanlar[0] : null, o)}});
    g.append(
      el('svg:polygon', {class: 'zeminp', points: nok([x, y], [x + w, y], [x + w, y + d], [x, y + d]), fill: ton(renk, 0.78), stroke: '#2a2320', 'stroke-width': 1}),
      el('svg:polygon', {points: nok([x, y, 0], [x + w, y, 0], [x + w, y, H], [x, y, H]), fill: renk, stroke: '#2a2320', 'stroke-width': 1}),
      el('svg:polygon', {points: nok([x, y, 0], [x, y + d, 0], [x, y + d, H], [x, y, H]), fill: ton(renk, -0.15), stroke: '#2a2320', 'stroke-width': 1}),
      // duvar süsleri
      el('svg:polygon', {points: nok([x + 0.8, y, 1.0], [x + 1.6, y, 1.0], [x + 1.6, y, 1.7], [x + 0.8, y, 1.7]), fill: '#fff8e7', stroke: '#2a2320', 'stroke-width': 1}),
      el('svg:polygon', {points: nok([x, y + 1.2, 0.9], [x, y + 2.4, 0.9], [x, y + 2.4, 1.6], [x, y + 1.2, 1.6]), fill: ton(renk, 0.5), stroke: '#2a2320', 'stroke-width': 1}),
      // halı
      el('svg:polygon', {points: nok([x + 0.9, y + d - 2.2], [x + w - 0.9, y + d - 2.2], [x + w - 0.9, y + d - 0.7], [x + 0.9, y + d - 0.7]), fill: ton(renk, 0.25), stroke: ton(renk, -0.3), 'stroke-width': 2, 'stroke-dasharray': '6 4'})
    );
    // oda adı (zemine yazılı)
    const [ex, ey] = iso(x + 0.35, y + d - 0.35);
    g.append(el('svg:text', {class: 'oda-yazi', transform: `matrix(0.866,0.5,-0.866,0.5,${ex},${ey})`}, o.baslik));
    // masalar + avatarlar
    const n = o.ajanlar.length;
    o.ajanlar.forEach((id, i) => {
      const a = ajanlar[id] || {id, ad: id, durum: 'uyuyor'};
      const mx = n === 1 ? x + w / 2 - 1.1 : x + 0.5 + i * ((w - 1) / n) + 0.15;
      const mw = n === 1 ? 2.2 : 1.7;
      const my = y + 1.9;
      const ag = el('svg:g', {class: a.durum});
      ag.append(avatarCiz(id, a.durum, iso(mx + mw / 2, my - 0.55, 0.55)));
      ag.append(...kutu(mx, my, 0, mw, 0.9, 0.7, '#c9a27a'));
      // monitör
      ag.append(el('svg:polygon', {class: 'ekran', points: nok([mx + 0.35, my + 0.3, 0.75], [mx + mw - 0.35, my + 0.3, 0.75], [mx + mw - 0.35, my + 0.3, 1.45], [mx + 0.35, my + 0.3, 1.45]), fill: '#3b4a5a', stroke: '#2a2320', 'stroke-width': 1.2}));
      g.append(ag);
      const [lx, ly] = iso(mx + mw / 2, my - 0.6, 2.25 + (n > 1 && i % 2 ? 0.9 : 0));
      ust.append(etiketCiz(a, [lx, ly - 4], n === 1));
    });
    // bitki
    const [bx, by] = iso(x + w - 0.6, y + 0.6);
    g.append(el('svg:rect', {x: bx - 6, y: by - 12, width: 12, height: 12, rx: 2, fill: '#e07a5f', stroke: '#2a2320'}), el('svg:circle', {cx: bx, cy: by - 22, r: 11, fill: '#5aa469', stroke: '#2a2320'}));
    kok.append(g);
  }
  kok.append(ust);
  const b = kok.getBBox();
  svg.setAttribute('viewBox', `${b.x - 10} ${b.y - 10} ${b.width + 20} ${b.height + 20}`);
  svg.style.aspectRatio = `${b.width + 20} / ${b.height + 20}`;
}

// ---------------- Ajan detayı ----------------
async function ajanAc(id, oda) {
  if (!D.dersler || !Object.keys(D.dersler).length) D.dersler = await api('/api/dersler');
  const ajanlar = (D.durum?.ajanlar || []).filter((a) => (id ? a.id === id : oda.ajanlar.includes(a.id)));
  const ic = $('#ajanIcerik');
  ic.innerHTML = '';
  ic.append(el('h2', {}, oda.baslik));
  for (const a of ajanlar) {
    const satirlar = D.kayit.filter((k) => k.ajan === a.id).slice(-12);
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
const islem = async (tip, ek = {}) => {
  try {
    await api(`/api/hikaye/${D.secili}/islem`, {tip, ...ek});
  } catch (e) {
    alert(e.message);
  }
};
function detayCiz() {
  const h = D.detay;
  const k = $('#hikayeDetay');
  k.innerHTML = '';
  if (!h) return;
  const ad = h.adimlar;
  const tamam = {senaryo: ad.senaryo, onay: ad.onay, karakter: ad.karakter, ses: ad.ses, video: ad.video, sosyal: ad.sosyal, yayin: ad.yayin};
  const isVar = D.durum?.is?.slug === h.slug || (D.durum?.kuyruk || []).some((i) => i.slug === h.slug);
  k.append(
    el('div', {class: 'kart'},
      el('h3', {}, h.baslik),
      el('div', {class: 'ipucu'}, h.konu),
      el('div', {class: 'adimlar'}, ADIMLAR.map(([id, ad_]) => el('span', {class: 'adim' + (tamam[id] ? ' tamam' : '') + (h.asama === id ? ' simdi' : '')}, ad_))),
      isVar ? el('div', {class: 'ipucu'}, '⏳ Bu hikaye için çalışan/bekleyen iş var — ofisten izleyebilirsin.') : null
    )
  );
  // Senaryo
  if (h.senaryo) {
    const fb = el('textarea', {rows: 2, placeholder: 'Senaryoda neyi değiştirelim?'});
    k.append(
      el('div', {class: 'kart'},
        el('h3', {}, 'Senaryo', h.zamanlama ? el('small', {}, ` · ${h.zamanlama.toFixed(1)} sn`) : ''),
        el('pre', {class: 'metin'}, h.senaryo.replace(/^#.*\n+/, '')),
        el('details', {}, el('summary', {}, 'Yönetmen notları'), el('pre', {class: 'metin'}, h.notlar || '—')),
        fb,
        el('div', {class: 'satir'},
          el('button', {on: {click: () => fb.value.trim() && islem('senaryo_revize', {metin: fb.value.trim()})}}, 'Düzelt'),
          !ad.onay ? el('button', {class: 'birincil', on: {click: () => islem('senaryo_onay')}}, 'Onayla → karakterler') : el('span', {class: 'ipucu'}, '✓ onaylandı')
        )
      )
    );
  }
  // Karakterler
  if (ad.karakter) k.append(el('div', {class: 'kart'}, el('h3', {}, 'Karakterler'), el('img', {src: `/dosya/${h.slug}/04_karakterler.png?${Date.now()}`, style: 'width:100%;border-radius:8px', alt: 'Karakterler'})));
  // Ses
  if (ad.onay) {
    const dosya = el('input', {type: 'file', accept: 'audio/*'});
    const ses = el('div', {class: 'kart'},
      el('h3', {}, 'Ses', h.sesKaynak ? el('small', {}, ` · mevcut: ${{elevenlabs: 'ElevenLabs', piper: 'Piper test', kayit: 'kendi kaydın'}[h.sesKaynak]}`) : ''),
      ad.ses ? el('audio', {controls: true, src: `/dosya/${h.slug}/02_ses/${h.sesKaynak === 'kayit' ? '' : ''}kayit.wav?${Date.now()}`, style: 'width:100%'}) : null,
      el('div', {class: 'satir'},
        el('button', {class: 'birincil', disabled: !D.ayarlar.elevenlabs, title: D.ayarlar.elevenlabs ? '' : '.env içinde ElevenLabs ayarları yok', on: {click: () => confirm('ElevenLabs kredisi harcanacak (önbellekte olan satırlar hariç). Devam?') && islem('ses', {kaynak: 'elevenlabs'})}}, 'ElevenLabs (sesim)'),
        el('button', {on: {click: () => islem('ses', {kaynak: 'piper'})}}, 'Piper test sesi')
      ),
      el('label', {}, 'veya kendi kaydını yükle'),
      dosya,
      el('button', {on: {click: async () => {
        const f = dosya.files[0];
        if (!f) return;
        const r = await fetch(`/api/hikaye/${h.slug}/ses-yukle?ad=${encodeURIComponent(f.name)}`, {method: 'POST', body: f});
        if (!r.ok) alert('yükleme hatası');
        hikayeSec(h.slug);
      }}}, 'Yükle'),
      D.kredi?.bagli ? el('div', {class: 'ipucu'}, `ElevenLabs kalan kredi: ${D.kredi.kalan?.toLocaleString('tr-TR')} / ${D.kredi.limit?.toLocaleString('tr-TR')}`) : null
    );
    k.append(ses);
  }
  // Video
  if (ad.ses) {
    const fb = el('textarea', {rows: 2, placeholder: 'Videoda gördüğün sorunlar (ders defterine işlenir ve düzeltilir)'});
    k.append(
      el('div', {class: 'kart'},
        el('h3', {}, 'Video'),
        ad.video ? el('video', {controls: true, src: `/dosya/${h.slug}/cikti/${h.slug}.mp4?${Date.now()}`}) : null,
        el('div', {class: 'satir'}, el('button', {class: ad.video ? '' : 'birincil', on: {click: () => islem('video')}}, ad.video ? 'Baştan üret' : 'Videoyu üret')),
        ad.video ? fb : null,
        ad.video ? el('div', {class: 'satir'}, el('button', {on: {click: () => fb.value.trim() && islem('geri_bildirim', {metin: fb.value.trim()})}}, 'Düzelt + ders kaydet'), el('button', {class: 'birincil', on: {click: () => islem('sosyal')}}, ad.sosyal ? 'Paketleri yenile' : 'Sosyal medya paketlerini hazırla')) : null
      )
    );
  }
  // Yayın paketleri
  if (ad.sosyal) {
    const P = {youtube: ['YouTube', '#e63946'], instagram: ['Instagram', '#c13584'], tiktok: ['TikTok', '#2b2d42']};
    for (const [p, [ad_, renk]] of Object.entries(P)) {
      const pk = h.paketler[p];
      if (!pk) continue;
      const bagli = D.ayarlar[p];
      k.append(
        el('div', {class: 'kart platform', style: `--p:${renk}`},
          el('h3', {}, ad_, pk.yayin ? el('small', {}, ' · ✓ yayınlandı') : ''),
          el('img', {src: `/dosya/${h.slug}/yayin/${p}/kapak.png?${Date.now()}`, alt: 'kapak'}),
          pk.baslik ? el('b', {}, pk.baslik) : null,
          el('pre', {class: 'metin'}, pk.aciklama),
          pk.yayin?.url ? el('a', {href: pk.yayin.url, target: '_blank'}, pk.yayin.url) : null,
          el('div', {class: 'satir'},
            el('button', {class: 'birincil', disabled: !bagli || Boolean(pk.yayin), title: bagli ? '' : `${ad_} bağlantısı .env içinde kurulmamış`, on: {click: () => confirm(`${ad_}'a yayınlansın mı?\n\n${pk.baslik || pk.aciklama.slice(0, 80)}`) && islem('yayinla', {platform: p})}}, 'Yayınla'),
            el('button', {on: {click: () => navigator.clipboard.writeText((pk.baslik ? pk.baslik + '\n\n' : '') + pk.aciklama)}}, 'Metni kopyala'),
            el('a', {href: `/dosya/${h.slug}/cikti/${h.slug}.mp4`, download: `${h.slug}.mp4`}, el('button', {}, 'Videoyu indir'))
          ),
          !bagli ? el('div', {class: 'ipucu'}, 'Hesap henüz bağlı değil: metni kopyalayıp videoyu elle yükleyebilirsin.') : null
        )
      );
    }
  }
  // Son kayıtlar
  const son = (h.log || []).slice(-25);
  if (son.length) k.append(el('details', {class: 'kart'}, el('summary', {}, 'Bu hikayenin iş kaydı'), el('div', {class: 'kayit'}, son.map(kayitSatiri))));
}

// ---------------- Kayıt ----------------
function kayitSatiri(s) {
  const ajan = (D.durum?.ajanlar || []).find((a) => a.id === s.ajan);
  return el('div', {class: 's ' + s.tur}, el('span', {class: 'z'}, saat(s.t).slice(0, 5)), el('span', {class: 'a', title: s.ajan || ''}, ajan?.ad || s.ajan || ''), el('span', {class: 'm'}, s.metin));
}
function kayitEkle(s) {
  D.kayit.push(s);
  if (D.kayit.length > 600) D.kayit.shift();
  const k = $('#canliKayit');
  k.append(kayitSatiri(s));
  if (k.children.length > 600) k.firstChild.remove();
  k.parentElement.scrollTop = k.parentElement.scrollHeight;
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
  for (const [k, ad] of [['elevenlabs', 'ElevenLabs'], ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']]) r.append(el('span', {class: 'rozet ' + (a[k] ? 'ok' : 'yok'), title: a[k] ? 'bağlı' : '.env içinde ayar yok'}, ad));
  if (D.kredi?.bagli) r.append(el('span', {class: 'rozet'}, `kredi ${D.kredi.kalan?.toLocaleString('tr-TR')}`));
  if (a.model) r.append(el('span', {class: 'rozet', title: 'Şef oturumunun modeli (.env: PANEL_MODEL)'}, 'model: ' + a.model));
  const c = $('#isCubugu');
  c.innerHTML = '';
  if (d.is) {
    c.append(...[
      el('b', {}, '⏳ ' + d.is.baslik),
      el('span', {class: 'ipucu'}, `${d.is.slug} · ${Math.round((Date.now() - d.is.baslangic) / 1000)} sn`),
      d.kuyruk.length ? el('span', {class: 'ipucu'}, `+${d.kuyruk.length} sırada`) : null,
      el('button', {class: 'tehlike', on: {click: () => confirm('Çalışan iş durdurulsun mu?') && api('/api/is/durdur', {})}}, 'Durdur')
    ].filter(Boolean));
  } else c.append(el('span', {class: 'bos'}, 'Şu an çalışan iş yok.'));
}

// ---------------- Dersler ----------------
async function derslerCiz() {
  D.dersler = await api('/api/dersler');
  const sec = $('#dersAjan');
  sec.innerHTML = '';
  const liste = $('#dersListe');
  liste.innerHTML = '';
  for (const [ajan, metin] of Object.entries(D.dersler)) {
    sec.append(el('option', {value: ajan}, ajan));
    const sayi = (metin.match(/^## D\d+/gm) || []).length;
    liste.append(el('details', {class: 'kart ders'}, el('summary', {}, `${ajan} `, el('small', {}, `(${sayi} ders)`)), el('pre', {}, metin)));
  }
}
$('#dersEkle').addEventListener('click', async () => {
  const metin = $('#dersMetin').value.trim();
  if (!metin) return;
  if (!D.secili) return alert('Önce Hikayeler sekmesinden bir hikaye seç (ders o bağlamda yazılır).');
  await api('/api/ders', {ajan: $('#dersAjan').value, metin, slug: D.secili});
  $('#dersMetin').value = '';
});

// ---------------- Başlangıç ----------------
document.querySelectorAll('.sekmeler button').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('.sekmeler button').forEach((x) => x.classList.toggle('aktif', x === b));
    document.querySelectorAll('.sekme').forEach((s) => s.classList.toggle('gizli', s.id !== 'sekme-' + b.dataset.sekme));
    if (b.dataset.sekme === 'dersler') derslerCiz();
  })
);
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
