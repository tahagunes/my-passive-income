// Video Üretim Ofisi paneli — yerel sunucu (sadece 127.0.0.1). Bağımlılık yok: node panel/server.mjs
// Ajanları Claude Code (claude -p) ile arka planda çalıştırır, akışı canlı olarak tarayıcıya aktarır.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HIK = path.join(KOK, 'hikayeler');
const PUB = path.join(KOK, 'panel', 'public');
const DURUM = path.join(KOK, 'durum');
fs.mkdirSync(DURUM, {recursive: true});

// ---------- .env ----------
const ENV = {};
try {
  for (const s of fs.readFileSync(path.join(KOK, '.env'), 'utf8').split(/\r?\n/)) {
    const m = s.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !s.trim().startsWith('#')) ENV[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}
const PORT = Number(ENV.PANEL_PORT || 5050);
const MODEL = ENV.PANEL_MODEL || 'sonnet';

// ---------- Ajan kadrosu (ofis düzeni arayüzde) ----------
const KADRO = [
  {id: 'sef', ad: 'Şef (Orkestra)', ofis: 'uretim'},
  {id: 'ders-analisti', ad: 'Ders Analisti', ofis: 'uretim'},
  {id: 'senarist', ad: 'Senarist', ofis: 'uretim'},
  {id: 'karakter-tasarimci', ad: 'Karakter Tasarımcı', ofis: 'uretim'},
  {id: 'ses', ad: 'Seslendirme', ofis: 'uretim'},
  {id: 'hizalayici', ad: 'Hizalayıcı', ofis: 'uretim'},
  {id: 'yonetmen', ad: 'Yönetmen', ofis: 'uretim'},
  {id: 'efektci', ad: 'Efektçi', ofis: 'uretim'},
  {id: 'montajci', ad: 'Montajcı', ofis: 'uretim'},
  ...['yt', 'ig', 'tt'].flatMap((p) => [
    {id: `${p}-seo`, ad: 'SEO', ofis: p},
    {id: `${p}-aciklama`, ad: 'Açıklama', ofis: p},
    {id: `${p}-yayinci`, ad: 'Yayıncı', ofis: p},
  ]),
  {id: 'kapak-tasarimci', ad: 'Kapak Tasarımcı', ofis: 'kapak'},
];
const BUGUN = () => new Date().toISOString().slice(0, 10);
const tokenDosya = path.join(DURUM, 'token.json');
let TOKEN = okuJson(tokenDosya, {});
const AJAN = Object.fromEntries(KADRO.map((a) => [a.id, {durum: 'uyuyor', etkinlik: '', hikaye: null, zaman: null}]));

function okuJson(p, v) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return v;
  }
}
function yazJson(p, v) {
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, JSON.stringify(v, null, 2), 'utf8');
}
function tokenEkle(ajan, n) {
  const g = BUGUN();
  TOKEN[g] ??= {};
  TOKEN[g][ajan] = (TOKEN[g][ajan] || 0) + n;
  yazJson(tokenDosya, TOKEN);
}
function ajanAyarla(id, durum, etkinlik, hikaye) {
  if (!AJAN[id]) return;
  Object.assign(AJAN[id], {durum, etkinlik: etkinlik ?? AJAN[id].etkinlik, hikaye: hikaye ?? AJAN[id].hikaye, zaman: Date.now()});
  yayinla('durum', durumOzeti());
}

// ---------- SSE ----------
const ISTEMCI = new Set();
function yayinla(olay, veri) {
  const s = `event: ${olay}\ndata: ${JSON.stringify(veri)}\n\n`;
  for (const r of ISTEMCI) r.write(s);
}

// tools/durum.py'nin yazdığı ekip.json'u izle (python araçları da durum bildirir)
let ekipZaman = 0;
setInterval(() => {
  const p = path.join(DURUM, 'ekip.json');
  try {
    const st = fs.statSync(p);
    if (st.mtimeMs === ekipZaman) return;
    ekipZaman = st.mtimeMs;
    const e = okuJson(p, {ajanlar: {}});
    for (const [id, v] of Object.entries(e.ajanlar || {})) {
      if (!AJAN[id]) continue;
      const t = Date.parse(v.zaman);
      if (AJAN[id].zaman && AJAN[id].zaman > t) continue;
      Object.assign(AJAN[id], {durum: v.durum === 'calisiyor' ? 'calisiyor' : v.durum === 'hata' ? 'hata' : 'uyuyor', etkinlik: v.not, hikaye: v.hikaye, zaman: t});
    }
    yayinla('durum', durumOzeti());
  } catch {}
}, 1000);

// ---------- Hikaye durumu ----------
const PLATFORMLAR = ['youtube', 'instagram', 'tiktok'];
function hikayeOzeti(slug) {
  const d = path.join(HIK, slug);
  const var_ = (f) => fs.existsSync(path.join(d, f));
  const panel = okuJson(path.join(d, 'panel.json'), {});
  const sesler = fs.existsSync(path.join(d, '02_ses')) ? fs.readdirSync(path.join(d, '02_ses')).filter((f) => f.startsWith('kayit.')) : [];
  const sesKaynak = var_('02_ses/chatterbox.json') ? 'chatterbox' : var_('02_ses/elevenlabs.json') ? 'elevenlabs' : var_('02_ses/test_sesi.txt') ? 'piper' : sesler.length ? 'kayit' : null;
  const paketler = Object.fromEntries(PLATFORMLAR.map((p) => [p, okuJson(path.join(d, 'yayin', p, 'paket.json'), null)]));
  const a = {
    senaryo: var_('01_senaryo.md'),
    onay: Boolean(panel.senaryoOnay),
    karakter: var_('04_karakterler.json'),
    ses: Boolean(sesler.length),
    video: var_(`cikti/${slug}.mp4`),
    sosyal: PLATFORMLAR.some((p) => paketler[p]),
    yayin: PLATFORMLAR.some((p) => paketler[p]?.yayin),
  };
  let asama = 'senaryo';
  if (a.senaryo && !a.onay) asama = 'onay';
  if (a.onay) asama = a.ses ? 'video' : 'ses';
  if (a.video) asama = a.sosyal ? 'yayin' : 'sosyal';
  const konu = (() => {
    try {
      return fs.readFileSync(path.join(d, '00_konu.md'), 'utf8').replace(/^# Konu\s*/, '').trim();
    } catch {
      return '';
    }
  })();
  const baslik = (() => {
    try {
      return fs.readFileSync(path.join(d, '01_senaryo.md'), 'utf8').match(/^#\s+(.+)$/m)?.[1] || slug;
    } catch {
      return slug;
    }
  })();
  return {slug, baslik, konu, adimlar: a, asama, sesKaynak, paketler, zaman: fs.statSync(d).mtimeMs};
}
function hikayeler() {
  if (!fs.existsSync(HIK)) return [];
  return fs
    .readdirSync(HIK)
    .filter((s) => fs.statSync(path.join(HIK, s)).isDirectory())
    .map(hikayeOzeti)
    .sort((a, b) => b.zaman - a.zaman);
}
function durumOzeti() {
  const g = TOKEN[BUGUN()] || {};
  return {
    ajanlar: KADRO.map((k) => ({...k, ...AJAN[k.id], tokenBugun: (g[k.id] || 0) + (DEMO_TOKEN[k.id] || 0)})),
    tokenBugun: Object.values(g).reduce((a, b) => a + b, 0) + Object.values(DEMO_TOKEN).reduce((a, b) => a + b, 0),
    is: AKTIF ? isOzeti(AKTIF) : null,
    kuyruk: KUYRUK.map(isOzeti),
  };
}

// ---------- İş kuyruğu ----------
const KUYRUK = [];
let AKTIF = null;
const GECMIS = [];
function isOzeti(i) {
  return {id: i.id, slug: i.slug, baslik: i.baslik, durum: i.durum, baslangic: i.baslangic, bitis: i.bitis, ozet: i.ozet};
}
function isEkle(is) {
  is.id = randomUUID().slice(0, 8);
  is.durum = 'bekliyor';
  is.log = [];
  KUYRUK.push(is);
  yayinla('durum', durumOzeti());
  sonraki();
  return is;
}
function logla(is, tur, metin, ajan) {
  const satir = {t: Date.now(), tur, metin: String(metin).slice(0, 2000), ajan};
  is.log.push(satir);
  if (is.slug) fs.appendFileSync(path.join(HIK, is.slug, 'panel_kayit.jsonl'), JSON.stringify({is: is.id, ...satir}) + '\n');
  yayinla('kayit', {is: is.id, slug: is.slug, ...satir});
}
function sonraki() {
  if (AKTIF || !KUYRUK.length) return;
  AKTIF = KUYRUK.shift();
  AKTIF.durum = 'calisiyor';
  AKTIF.baslangic = Date.now();
  yayinla('durum', durumOzeti());
  ({claude: claudeCalistir, demo: demoCalistir}[AKTIF.tur] || komutCalistir)(AKTIF);
}
function isBitti(is, basarili, ozet) {
  is.durum = basarili ? 'bitti' : 'hata';
  is.bitis = Date.now();
  is.ozet = ozet || is.ozet || '';
  logla(is, basarili ? 'bitti' : 'hata', is.ozet || (basarili ? 'tamamlandı' : 'hata'));
  for (const a of Object.values(AJAN)) if (a.durum === 'calisiyor' && a.isId === is.id) a.durum = basarili ? 'uyuyor' : 'hata';
  GECMIS.unshift(isOzeti(is));
  GECMIS.length = Math.min(GECMIS.length, 50);
  AKTIF = null;
  is.sonra?.(basarili);
  yayinla('durum', durumOzeti());
  if (is.slug) yayinla('hikaye', hikayeOzeti(is.slug));
  sonraki();
}

const IZINLI_ARACLAR = [
  'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Task', 'WebFetch',
  'Bash(python tools/*)',
  'Bash(python hikayeler/*)',
  'Bash(animator/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe *)',
];
// Alt ajanlar şefin önsözünü görmez: şef bu kuralı her Task isteminin başına koyar.
const AJAN_KOMUT_KURALI = (slug) =>
  `KOMUT KURALI (panel izinleri): Bash'te yalnızca TEK komut çalıştır, biçim 'python tools/<araç>.py ...' ya da 'python hikayeler/${slug || '<slug>'}/_gecici/<betik>.py'. ` +
  `cd, &&, ;, |, heredoc, 'python -', 'python -c', sed, ls, cat ve proje dışı (Temp/scratchpad) yollar REDDEDİLİR. Dosya okumak/aramak için Read/Glob/Grep, yazmak için Write/Edit kullan. ` +
  `Yardımcı betik gerekiyorsa Write ile hikayeler/${slug || '<slug>'}/_gecici/ altına yaz ve yukarıdaki biçimde çalıştır; tools/ klasörüne betik YAZMA.`;
const PANEL_ONSOZ = (slug) =>
  `PANEL MODU: Kullanıcı seninle web panelinden konuşuyor. Ona soru sorma, onay bekleme; sadece istenen adımı yap ve CLAUDE.md'deki akış ile ders kurallarına uy. ` +
  (slug ? `Hikaye: ${slug} (klasör hikayeler/${slug}/). ` : 'Belirli bir hikaye yok. ') +
  `Ajanları Task aracıyla çağır; Task'ı ASLA run_in_background ile çağırma (arka plandaki ajanlar araç izni alamaz). Birbirinden bağımsız ajanları aynı mesajda birden çok Task ile paralel çağırabilirsin. Her Task isteminin EN BAŞINA şu paragrafı aynen koy (alt ajanlar bu önsözü görmez): «${AJAN_KOMUT_KURALI(slug)}» Bu kural senin için de geçerli. İş bitince kullanıcıya 2-4 cümlelik Türkçe özet yaz; bir sonraki adımda kullanıcının panelden ne yapması gerektiğini söyle.\n\n`;

function etkinlikMetni(ad, girdi) {
  const dosya = (p) => (p ? path.basename(String(p)) : '');
  switch (ad) {
    case 'Read':
      return `okuyor: ${dosya(girdi.file_path)}`;
    case 'Write':
      return `yazıyor: ${dosya(girdi.file_path)}`;
    case 'Edit':
      return `düzenliyor: ${dosya(girdi.file_path)}`;
    case 'Glob':
    case 'Grep':
      return `arıyor: ${girdi.pattern || ''}`;
    case 'Bash': {
      const c = String(girdi.command || '');
      const m = c.match(/tools\/(\w+)\.py/);
      return m ? `çalıştırıyor: ${m[1]}` : `komut: ${c.slice(0, 40)}`;
    }
    case 'WebFetch':
      return 'web sayfası okuyor';
    default:
      return ad;
  }
}

function claudeCalistir(is) {
  // taze: hikaye oturumundan bağımsız, her seferinde yeni oturum (ör. ders analizi)
  const panelP = is.slug && !is.taze ? path.join(HIK, is.slug, 'panel.json') : null;
  const panel = panelP ? okuJson(panelP, {}) : {};
  const args = ['-p', PANEL_ONSOZ(is.slug) + is.istem, '--output-format', 'stream-json', '--verbose', '--model', MODEL, '--permission-mode', 'acceptEdits', '--allowedTools', ...IZINLI_ARACLAR];
  if (panel.oturum) args.push('--resume', panel.oturum);
  else {
    panel.oturum = randomUUID();
    if (panelP) yazJson(panelP, panel);
    args.push('--session-id', panel.oturum);
  }
  logla(is, 'basla', is.baslik, 'sef');
  ajanAyarla('sef', 'calisiyor', 'plan yapıyor', is.slug);
  AJAN.sef.isId = is.id;
  const p = spawn('claude', args, {cwd: KOK, windowsHide: true});
  is.surec = p;
  const gorevAjan = {}; // Task tool_use id -> ajan
  const gorulenMesaj = new Set();
  let tampon = '';
  let sonuc = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', (parca) => {
    tampon += parca;
    let i;
    while ((i = tampon.indexOf('\n')) >= 0) {
      const satir = tampon.slice(0, i).trim();
      tampon = tampon.slice(i + 1);
      if (!satir) continue;
      let o;
      try {
        o = JSON.parse(satir);
      } catch {
        continue;
      }
      const ajan = o.parent_tool_use_id ? gorevAjan[o.parent_tool_use_id] || 'sef' : 'sef';
      if (o.type === 'assistant') {
        const m = o.message || {};
        if (m.id && m.usage && !gorulenMesaj.has(m.id)) {
          gorulenMesaj.add(m.id);
          const u = m.usage;
          tokenEkle(ajan, (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_creation_input_tokens || 0));
        }
        for (const c of m.content || []) {
          if (c.type === 'tool_use') {
            if ((c.name === 'Task' || c.name === 'Agent') && c.input?.subagent_type) {
              const hedef = AJAN[c.input.subagent_type] ? c.input.subagent_type : null;
              if (hedef) {
                gorevAjan[c.id] = hedef;
                AJAN[hedef].isId = is.id;
                ajanAyarla(hedef, 'calisiyor', 'başlıyor…', is.slug);
              }
              ajanAyarla(ajan, AJAN[ajan]?.durum || 'calisiyor', `görev veriyor: ${c.input.subagent_type}`);
              logla(is, 'gorev', `${c.input.subagent_type}: ${c.input.description || ''}`, ajan);
            } else {
              const e = etkinlikMetni(c.name, c.input || {});
              let hedefAjan = ajan;
              const arac = String(c.input?.command || '').match(/tools\/(elevenlabs_ses|test_sesi)\.py/);
              if (arac) hedefAjan = 'ses';
              if (hedefAjan === 'ses') AJAN.ses.isId = is.id;
              ajanAyarla(hedefAjan, 'calisiyor', e, is.slug);
              logla(is, 'arac', e, hedefAjan);
            }
          } else if (c.type === 'text' && c.text?.trim()) {
            logla(is, 'metin', c.text.trim(), ajan);
            if (ajan === 'sef') sonuc = c.text.trim();
          }
        }
      } else if (o.type === 'user') {
        for (const c of o.message?.content || []) {
          if (c.type === 'tool_result' && c.is_error) {
            const m = (Array.isArray(c.content) ? c.content.map((x) => x.text || '').join(' ') : String(c.content || ''));
            const mk = m.length > 700 ? m.slice(0, 200) + ' … ' + m.slice(-500) : m; // asıl hata çoğu zaman sondadır
            logla(is, 'hata', 'araç hatası: ' + mk, gorevAjan[o.parent_tool_use_id] || 'sef');
          }
          if (c.type === 'tool_result' && gorevAjan[c.tool_use_id]) {
            const a = gorevAjan[c.tool_use_id];
            ajanAyarla(a, 'uyuyor', 'görev bitti', is.slug);
            logla(is, 'gorev-bitti', a, a);
          }
        }
      } else if (o.type === 'result') {
        sonuc = o.result || sonuc;
      }
    }
  });
  let hataMetni = '';
  p.stderr.setEncoding('utf8');
  p.stderr.on('data', (d) => (hataMetni += d));
  p.on('close', (kod) => {
    ajanAyarla('sef', 'uyuyor', 'beklemede');
    for (const a of Object.values(AJAN)) if (a.durum === 'calisiyor' && a.isId === is.id) a.durum = kod === 0 ? 'uyuyor' : 'hata';
    if (kod !== 0 && hataMetni) logla(is, 'hata', hataMetni.slice(-1500), 'sef');
    isBitti(is, kod === 0, sonuc);
  });
}

function komutCalistir(is) {
  logla(is, 'basla', is.baslik, is.ajan);
  if (is.ajan) {
    AJAN[is.ajan].isId = is.id;
    ajanAyarla(is.ajan, 'calisiyor', is.baslik, is.slug);
  }
  const p = spawn(is.komut[0], is.komut.slice(1), {cwd: KOK, windowsHide: true, env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
  is.surec = p;
  let son = '';
  const oku = (d) => {
    for (const s of String(d).split(/\r?\n/)) {
      if (!s.trim() || /symlink|HF_TOKEN|huggingface|warnings\.warn|Developer Mode|device-for/.test(s)) continue;
      son = s.trim();
      logla(is, 'cikti', son, is.ajan);
    }
  };
  p.stdout.on('data', oku);
  p.stderr.on('data', oku);
  p.on('close', (kod) => {
    if (is.ajan) ajanAyarla(is.ajan, kod === 0 ? 'uyuyor' : 'hata', kod === 0 ? 'bitti' : son);
    isBitti(is, kod === 0, son);
  });
}

// ---------- Sanal senaryo (demo) ----------
// Claude çağırmadan, gerçek işle aynı olayları (görev, araç, bitti) zamanlı olarak üretir.
// Token sayaçları sadece bellekte tutulur ve demo bitince sıfırlanır.
const DEMO_TOKEN = {};
function demoAkisi() {
  const A = [];
  let t = 0;
  const ek = (dt, f) => A.push([(t += dt), f]);
  const gorev = (dt, ajan, aciklama) => ek(dt, {gorev: ajan, m: aciklama});
  const is_ = (dt, ajan, etk) => ek(dt, {a: ajan, e: etk});
  const bit = (dt, ajan, etk) => ek(dt, {bitti: ajan, e: etk});
  const sef = (dt, metin) => ek(dt, {sef: metin});
  sef(0.5, 'Yeni hikaye (sanal): "Kedi her gece televizyon kumandasını saklıyor."');
  gorev(1.5, 'senarist', 'Senaryoyu yaz');
  is_(1, 'senarist', 'okuyor: dersler/senarist.md');
  is_(3, 'senarist', 'okuyor: 00_konu.md');
  is_(3, 'senarist', 'yazıyor: 01_senaryo.md');
  is_(4, 'senarist', 'yazıyor: 01_notlar.md');
  bit(3, 'senarist', '7 satır, 3 karakter, 24 sn');
  sef(1, 'Senaryo onaylandı (sanal). Karakter tasarımı ve seslendirme paralel başlıyor.');
  gorev(1, 'karakter-tasarimci', 'Karakterleri tasarla');
  gorev(0.3, 'ses', 'ElevenLabs seslendirme');
  is_(0.7, 'karakter-tasarimci', 'okuyor: 01_notlar.md');
  is_(0.4, 'ses', 'ElevenLabs: 1/7 satır');
  is_(2.5, 'karakter-tasarimci', 'yazıyor: 04_karakterler.json');
  is_(0.5, 'ses', 'ElevenLabs: 4/7 satır');
  is_(3, 'ses', 'ElevenLabs: 7/7 satır');
  is_(0.5, 'karakter-tasarimci', 'çalıştırıyor: karakter_onizle');
  bit(1.5, 'ses', 'kayit.wav 24,3 sn (612 kredi)');
  is_(2, 'karakter-tasarimci', 'okuyor: 04_karakterler.png');
  bit(3, 'karakter-tasarimci', 'nine, dede, kedi Pamuk');
  gorev(1, 'hizalayici', 'Sesi hizala');
  is_(1, 'hizalayici', 'çalıştırıyor: hizala');
  is_(3, 'hizalayici', 'yazıyor: 03_agiz.json');
  bit(2, 'hizalayici', '61 kelime, eşleşme %100');
  gorev(1, 'yonetmen', 'Storyboard çiz');
  is_(1, 'yonetmen', 'okuyor: dersler/yonetmen.md');
  is_(3, 'yonetmen', 'yazıyor: storyboard · sahne 1-3');
  is_(4, 'yonetmen', 'yazıyor: storyboard · sahne 4-6');
  is_(4, 'yonetmen', 'çalıştırıyor: render (kontrol)');
  is_(3, 'yonetmen', 'okuyor: kontrol kareleri');
  bit(2, 'yonetmen', '6 sahne, 2 kamera hareketi');
  gorev(1, 'efektci', 'Efekt ve müzik yerleştir');
  is_(1, 'efektci', 'okuyor: kutuphane/katalog.json');
  is_(3, 'efektci', 'yazıyor: 06_efektler.json');
  bit(2, 'efektci', '9 efekt + müzik');
  gorev(1, 'montajci', 'Birleştir ve render et');
  is_(1, 'montajci', 'çalıştırıyor: birlestir');
  for (const y of [15, 40, 65, 90]) is_(2.5, 'montajci', `render %${y}`);
  bit(2, 'montajci', 'kedi-kumanda.mp4 hazır (24 sn)');
  sef(1, 'Video hazır. Sosyal Medya Ofisi üç platformda paralel çalışıyor.');
  const ad = {yt: 'YouTube', ig: 'Instagram', tt: 'TikTok'};
  const pt = t + 1;
  ['yt', 'ig', 'tt'].forEach((p, i) => {
    t = pt + i * 0.8;
    gorev(0, `${p}-seo`, `${ad[p]} SEO`);
    is_(1, `${p}-seo`, 'okuyor: 01_senaryo.md');
    is_(2 + i, `${p}-seo`, 'çalıştırıyor: seo_oneri');
    is_(3, `${p}-seo`, 'yazıyor: seo.json');
    bit(2, `${p}-seo`, 'ana ifade: "kedi kumanda"');
    gorev(1, `${p}-aciklama`, `${ad[p]} açıklama`);
    is_(1, `${p}-aciklama`, 'okuyor: seo.json');
    is_(3, `${p}-aciklama`, 'yazıyor: metin.json');
    bit(2 + i, `${p}-aciklama`, 'başlık + açıklama + hashtag');
  });
  t = Math.max(...A.map((x) => x[0]));
  gorev(1, 'kapak-tasarimci', 'Üç platformun kapağını tasarla');
  is_(1, 'kapak-tasarimci', 'okuyor: 05_storyboard.json');
  is_(2, 'kapak-tasarimci', 'çalıştırıyor: kapak (aday kareler)');
  is_(3, 'kapak-tasarimci', 'okuyor: kapak_adaylar.png');
  for (const p of ['youtube', 'instagram', 'tiktok']) is_(1.5, 'kapak-tasarimci', `çalıştırıyor: kapak ${p}`);
  bit(2, 'kapak-tasarimci', 'kapaklar hazır: "KUMANDA NEREDE?"');
  const kt = t;
  ['yt', 'ig', 'tt'].forEach((p, i) => {
    t = kt + i * 0.6;
    gorev(1, `${p}-yayinci`, `${ad[p]} yayın paketi`);
    is_(1, `${p}-yayinci`, 'çalıştırıyor: yayin_paketi');
    is_(3, `${p}-yayinci`, 'okuyor: kapak.png');
    bit(2, `${p}-yayinci`, 'paket hazır, yayın bekliyor');
  });
  t = Math.max(...A.map((x) => x[0]));
  sef(1.5, 'Bitti: üç platformun paketi hazır. Hiçbir şey yayınlanmadı (sanal senaryo, token harcanmadı).');
  return A.sort((a, b) => a[0] - b[0]);
}
function demoCalistir(is) {
  for (const k of Object.keys(DEMO_TOKEN)) delete DEMO_TOKEN[k];
  const zam = [];
  const jeton = (a, n) => (DEMO_TOKEN[a] = (DEMO_TOKEN[a] || 0) + n);
  const rnd = (a, b) => Math.round(a + Math.random() * (b - a));
  const bitir = (ok, ozet) => {
    zam.forEach(clearTimeout);
    for (const a of Object.values(AJAN)) if (a.isId === is.id) Object.assign(a, {durum: 'uyuyor', etkinlik: ok ? 'görev bitti' : 'durduruldu'});
    setTimeout(() => {
      for (const k of Object.keys(DEMO_TOKEN)) delete DEMO_TOKEN[k];
      yayinla('durum', durumOzeti());
    }, 8000);
    isBitti(is, ok, ozet);
  };
  is.surec = {kill: () => bitir(false, 'Sanal senaryo durduruldu.')};
  const akis = demoAkisi();
  akis.forEach(([sn, f], i) => {
    zam.push(setTimeout(() => {
      if (f.sef) {
        AJAN.sef.isId = is.id;
        jeton('sef', rnd(400, 1500));
        ajanAyarla('sef', 'calisiyor', 'yönetiyor');
        logla(is, 'metin', f.sef, 'sef');
      } else if (f.gorev) {
        AJAN[f.gorev].isId = is.id;
        jeton('sef', rnd(300, 900));
        ajanAyarla('sef', 'calisiyor', `görev veriyor: ${f.gorev}`);
        ajanAyarla(f.gorev, 'calisiyor', 'başlıyor…', 'sanal');
        logla(is, 'gorev', `${f.gorev}: ${f.m}`, 'sef');
      } else if (f.a) {
        jeton(f.a, rnd(900, 4000));
        ajanAyarla(f.a, 'calisiyor', f.e);
        logla(is, 'arac', f.e, f.a);
      } else if (f.bitti) {
        jeton(f.bitti, rnd(500, 1500));
        ajanAyarla(f.bitti, 'uyuyor', f.e);
        logla(is, 'gorev-bitti', f.bitti, f.bitti);
        logla(is, 'metin', f.e, f.bitti);
      }
      if (i === akis.length - 1) {
        ajanAyarla('sef', 'uyuyor', 'beklemede');
        bitir(true, 'Sanal senaryo tamamlandı.');
      }
    }, sn * 1000));
  });
}

// ---------- İşlem tanımları ----------
const slugUret = (s) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .split('-').filter(Boolean).slice(0, 4).join('-') || 'hikaye';

function islem(slug, tip, g) {
  const d = path.join(HIK, slug);
  const panelP = path.join(d, 'panel.json');
  const py = (ajan, baslik, ...arg) => isEkle({tur: 'komut', slug, ajan, baslik, komut: ['python', ...arg]});
  const cl = (baslik, istem, sonra) => isEkle({tur: 'claude', slug, baslik, istem, sonra});
  switch (tip) {
    case 'senaryo':
      return cl('Senaryo yazılıyor', 'Yeni hikaye oluşturuldu. 00_konu.md dosyasını oku ve senarist ajanını çalıştır. Senaryo bitince dur.');
    case 'senaryo_revize':
      return cl('Senaryo düzeltiliyor', `Kullanıcının senaryo geri bildirimi: "${g.metin}". Bu geri bildirim genellenebilir bir kural içeriyorsa önce dersler/senarist.md'ye ders olarak yaz. Sonra senarist ile senaryoyu düzelt ve dur.`);
    case 'senaryo_onay': {
      const p = okuJson(panelP, {});
      p.senaryoOnay = new Date().toISOString();
      yazJson(panelP, p);
      return cl('Karakterler tasarlanıyor', 'Kullanıcı senaryoyu onayladı. karakter-tasarimci ajanını çalıştır (seslendirme Chatterbox ile kullanıcının klon sesiyle yapılacak; her karaktere `chatterbox` ses ayarı ver). Bitince dur.');
    }
    case 'konu_revize': {
      const metin = String(g.metin || '').trim();
      if (!metin) throw new Error('konu boş');
      fs.writeFileSync(path.join(d, '00_konu.md'), `# Konu

${metin}
`, 'utf8');
      const p = okuJson(panelP, {});
      delete p.senaryoOnay; // yeni senaryo yeniden onay ister
      yazJson(panelP, p);
      return cl('Konu değişti, senaryo yeniden yazılıyor', 'Kullanıcı hikayenin konusunu değiştirdi (00_konu.md güncel). senarist ajanıyla senaryoyu yeni konuya göre baştan yaz. Bitince dur.');
    }
    case 'karakter_revize':
      return cl('Karakterler düzeltiliyor', `Kullanıcının karakter geri bildirimi: "${g.metin}". Bu geri bildirim genellenebilir bir kural içeriyorsa önce dersler/karakter-tasarimci.md'ye ders olarak yaz. Sonra karakter-tasarimci ile 04_karakterler.json ve 04_karakterler.png önizlemesini düzelt. ` +
        `Video zaten varsa (cikti/${slug}.mp4) yalnızca görünüş değiştiyse montajci ile birlestir.py ve render'ı tekrarla; ses ayarı (chatterbox) değiştiyse videoya dokunma, kullanıcıya panelden sesi yeniden üretmesini söyle. Bitince dur.`);
    case 'ses':
      if (g.kaynak === 'chatterbox' && g.yenile) return py('ses', `Chatterbox: "${String(g.yenile).slice(0, 40)}" geçen cümle tekrar üretiliyor`, 'tools/chatterbox_ses.py', slug, '--yenile', String(g.yenile));
      if (g.kaynak === 'chatterbox') return py('ses', 'Chatterbox ile seslendiriliyor (senin sesin)', 'tools/chatterbox_ses.py', slug);
      if (g.kaynak === 'elevenlabs') return py('ses', 'ElevenLabs ile seslendiriliyor', 'tools/elevenlabs_ses.py', slug);
      if (g.kaynak === 'piper') return py('ses', 'Piper test sesi üretiliyor', 'tools/test_sesi.py', slug);
      throw new Error('bilinmeyen ses kaynağı');
    case 'video':
      return cl('Video üretiliyor', 'Ses kaydı hazır (02_ses/kayit.*). Sırayla hizalayici, yonetmen, efektci ve montajci ajanlarını çalıştır; her biri öncekinin çıktısına bağlı. Montajcı final render ve kalite kontrolünü yapsın. Bitince dur.');
    case 'geri_bildirim':
      return cl('Geri bildirim işleniyor', `Kullanıcı videoda şunları gördü: "${g.metin}". CLAUDE.md'deki "Ders kaydı" kuralını uygula (ilgili ajanların ders defterlerine yaz), sorunları ilgili ajanlarla düzelt, birlestir.py ve render ile videoyu yeniden üret, düzelttiğin anların karelerini kontrol et.`);
    case 'sosyal':
      return cl('Sosyal medya paketleri hazırlanıyor', 'Video hazır. Sosyal Medya Ofisi\'ni çalıştır: önce her platform (yt, ig, tt) için sırasıyla <p>-seo ve <p>-aciklama (platformlar birbirinden bağımsız, paralel olabilir); üç açıklama bitince kapak-tasarimci (üç platformun kapak.json tasarımını yapar ve kapakları çizer); en son her platform için <p>-yayinci (paralel olabilir). Hiçbir şeyi yayınlama; paketler hazır olunca dur.');
    case 'kapak':
      return cl('Kapaklar tasarlanıyor', (g.metin ? `Kullanıcının kapak geri bildirimi: "${g.metin}". Bu geri bildirim genellenebilir bir kural içeriyorsa önce dersler/kapak-tasarimci.md'ye ders olarak yaz. ` : '') +
        `kapak-tasarimci ajanını çalıştır (üç platformun kapak.json tasarımı ve kapakları). Sonra her platform için 'python tools/yayin_paketi.py ${slug} <youtube|instagram|tiktok>' çalıştır ki paketler yeni kapakla güncellensin (metin.json yoksa o platformu atla). Hiçbir şeyi yayınlama. Bitince dur.`);
    case 'yayinla':
      if (!PLATFORMLAR.includes(g.platform)) throw new Error('platform?');
      return py({youtube: 'yt', instagram: 'ig', tiktok: 'tt'}[g.platform] + '-yayinci', `${g.platform} yayınlanıyor`, 'tools/yayinla.py', slug, g.platform);
    default:
      throw new Error('bilinmeyen işlem: ' + tip);
  }
}

// ---------- HTTP ----------
const TUR = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml'};
function json(res, kod, v) {
  res.writeHead(kod, {'Content-Type': 'application/json; charset=utf-8'});
  res.end(JSON.stringify(v));
}
function govde(req, sinir = 2e6) {
  return new Promise((ok, red) => {
    const p = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > sinir) {
        red(new Error('çok büyük'));
        req.destroy();
      } else p.push(c);
    });
    req.on('end', () => ok(Buffer.concat(p)));
  });
}
function dosyaGonder(req, res, p) {
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return json(res, 404, {hata: 'yok'});
  const st = fs.statSync(p);
  const tur = TUR[path.extname(p).toLowerCase()] || 'application/octet-stream';
  const r = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (r) {
    const bas = Number(r[1] || 0);
    // parça en çok 2 MB: uzun açık akış dosyayı kilitleyip yeni render'ın üzerine yazmasını engellemesin
    const bit = Math.min(r[2] ? Number(r[2]) : st.size - 1, bas + 2 * 1024 * 1024 - 1, st.size - 1);
    res.writeHead(206, {'Content-Type': tur, 'Content-Range': `bytes ${bas}-${bit}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': bit - bas + 1});
    return fs.createReadStream(p, {start: bas, end: bit}).pipe(res);
  }
  res.writeHead(200, {'Content-Type': tur, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache'});
  fs.createReadStream(p).pipe(res);
}
const guvenliYol = (kok, ...p) => {
  const t = path.resolve(kok, ...p);
  if (!t.startsWith(path.resolve(kok) + path.sep)) throw new Error('yol dışı');
  return t;
};
const oku = (p) => {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return null;
  }
};
let KREDI = {zaman: 0, veri: null};

const sunucu = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const yol = decodeURIComponent(u.pathname);
  try {
    if (yol === '/api/olaylar') {
      res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
      res.write(`event: durum\ndata: ${JSON.stringify(durumOzeti())}\n\n`);
      ISTEMCI.add(res);
      req.on('close', () => ISTEMCI.delete(res));
      return;
    }
    if (yol === '/api/durum') return json(res, 200, {...durumOzeti(), hikayeler: hikayeler(), gecmis: GECMIS});
    if (yol === '/api/kredi') {
      if (!ENV.ELEVENLABS_API_KEY) return json(res, 200, {bagli: false});
      if (Date.now() - KREDI.zaman > 120000) {
        const out = await new Promise((ok) => {
          const p = spawn('python', ['tools/elevenlabs_ses.py', '--kredi'], {cwd: KOK, windowsHide: true, env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
          let s = '';
          p.stdout.on('data', (d) => (s += d));
          p.on('close', () => ok(s));
        });
        try {
          KREDI = {zaman: Date.now(), veri: {bagli: true, ...JSON.parse(out)}};
        } catch {
          KREDI = {zaman: Date.now(), veri: {bagli: false, hata: out.slice(0, 300)}};
        }
      }
      return json(res, 200, KREDI.veri);
    }
    if (yol === '/api/ayarlar') {
      const var_ = (k) => Boolean(ENV[k]);
      return json(res, 200, {
        chatterbox: fs.existsSync(path.join(KOK, ENV.CHATTERBOX_PYTHON || 'models/chatterbox-venv/Scripts/python.exe')) && fs.existsSync(path.join(KOK, ENV.CHATTERBOX_REF || 'gizli/chatterbox_ref.wav')),
        elevenlabs: var_('ELEVENLABS_API_KEY') && var_('ELEVENLABS_VOICE_ID'),
        youtube: fs.existsSync(path.join(KOK, ENV.YOUTUBE_CLIENT_SECRET_FILE || 'gizli/youtube_client_secret.json')),
        instagram: var_('INSTAGRAM_ACCESS_TOKEN') && var_('INSTAGRAM_USER_ID'),
        tiktok: fs.existsSync(path.join(KOK, ENV.TIKTOK_TOKEN_FILE || 'gizli/tiktok_token.json')),
        model: MODEL,
      });
    }
    if (yol === '/api/dersler') {
      const dd = path.join(KOK, 'dersler');
      return json(res, 200, Object.fromEntries(fs.readdirSync(dd).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), oku(path.join(dd, f))])));
    }
    if (yol === '/api/ders' && req.method === 'POST') {
      const g = JSON.parse((await govde(req)).toString('utf8'));
      const metin = String(g.metin || '').trim();
      if (!metin) return json(res, 400, {hata: 'problem metni boş'});
      const slug = g.slug && fs.existsSync(path.join(HIK, g.slug)) ? g.slug : null;
      const is = isEkle({
        tur: 'claude', slug, taze: true, ders: true, baslik: 'Ders analizi',
        istem:
          `Kullanıcı ekipte gördüğü problemleri yazdı. ders-analisti ajanını Task ile çağır ve şu metni olduğu gibi ver; ` +
          `problemleri ayrıştırıp ilgili ajanların ders defterlerine yazsın. ${slug ? `Bağlam hikayesi: ${slug} (gerekirse hikayeler/${slug}/ dosyalarına bakabilir). ` : 'Belirli bir hikaye bağlamı yok; hikaye alanına "genel" yazılsın. '}` +
          `Sen ve ajan YALNIZCA dersler/*.md dosyalarını düzenleyin; video, senaryo veya kodu düzeltmeyin. ` +
          `Bitince ajanın raporunu (hangi problem hangi deftere, yeni/güncellendi) kullanıcıya aynen aktar.\n\n` +
          `KULLANICININ PROBLEMLERİ:\n---\n${metin}\n---`,
      });
      return json(res, 200, isOzeti(is));
    }
    if (yol === '/api/demo' && req.method === 'POST') {
      return json(res, 200, isOzeti(isEkle({tur: 'demo', slug: null, baslik: 'Sanal senaryo: Kedi ve kumanda'})));
    }
    if (yol === '/api/is/durdur' && req.method === 'POST') {
      if (AKTIF?.surec) AKTIF.surec.kill();
      return json(res, 200, {ok: true});
    }
    if (yol === '/api/hikaye' && req.method === 'POST') {
      const g = JSON.parse((await govde(req)).toString('utf8'));
      if (!g.konu?.trim()) return json(res, 400, {hata: 'konu boş'});
      let slug = slugUret(g.slug || g.konu);
      for (let i = 2; fs.existsSync(path.join(HIK, slug)); i++) slug = slugUret(g.slug || g.konu) + '-' + i;
      fs.mkdirSync(path.join(HIK, slug, '02_ses'), {recursive: true});
      fs.mkdirSync(path.join(HIK, slug, 'cikti'), {recursive: true});
      fs.writeFileSync(path.join(HIK, slug, '00_konu.md'), `# Konu\n\n${g.konu.trim()}\n`, 'utf8');
      islem(slug, 'senaryo', {});
      return json(res, 200, hikayeOzeti(slug));
    }
    let m = yol.match(/^\/api\/hikaye\/([a-z0-9-]+)$/);
    if (m) {
      const slug = m[1];
      const d = guvenliYol(HIK, slug);
      const log = (oku(path.join(d, 'panel_kayit.jsonl')) || '').trim().split('\n').filter(Boolean).slice(-300).map((s) => JSON.parse(s));
      return json(res, 200, {
        ...hikayeOzeti(slug),
        senaryo: oku(path.join(d, '01_senaryo.md')),
        notlar: oku(path.join(d, '01_notlar.md')),
        zamanlama: okuJson(path.join(d, '03_zamanlama.json'), null)?.sure ?? null,
        metinler: Object.fromEntries(PLATFORMLAR.map((p) => [p, okuJson(path.join(d, 'yayin', p, 'metin.json'), null)])),
        log,
      });
    }
    m = yol.match(/^\/api\/hikaye\/([a-z0-9-]+)\/islem$/);
    if (m && req.method === 'POST') {
      guvenliYol(HIK, m[1]);
      const g = JSON.parse((await govde(req)).toString('utf8'));
      return json(res, 200, isOzeti(islem(m[1], g.tip, g)));
    }
    m = yol.match(/^\/api\/hikaye\/([a-z0-9-]+)\/ses-yukle$/);
    if (m && req.method === 'POST') {
      const d = guvenliYol(HIK, m[1], '02_ses');
      const uz = (path.extname(u.searchParams.get('ad') || '.wav').toLowerCase().match(/^\.(wav|mp3|m4a|ogg|webm|flac|aac)$/) || ['.wav'])[0];
      const veri = await govde(req, 300e6);
      fs.mkdirSync(d, {recursive: true});
      for (const f of fs.readdirSync(d)) if (f.startsWith('kayit.') || f === 'elevenlabs.json' || f === 'chatterbox.json' || f === 'test_sesi.txt') fs.rmSync(path.join(d, f));
      fs.writeFileSync(path.join(d, 'kayit' + uz), veri);
      yayinla('hikaye', hikayeOzeti(m[1]));
      return json(res, 200, {ok: true, boyut: veri.length});
    }
    m = yol.match(/^\/dosya\/([a-z0-9-]+)\/(.+)$/);
    if (m) return dosyaGonder(req, res, guvenliYol(HIK, m[1], m[2]));
    // statik
    const p = yol === '/' ? path.join(PUB, 'index.html') : guvenliYol(PUB, yol.slice(1));
    return dosyaGonder(req, res, p);
  } catch (e) {
    return json(res, 500, {hata: String(e.message || e)});
  }
});
sunucu.listen(PORT, '127.0.0.1', () => console.log(`Video Üretim Ofisi paneli: http://127.0.0.1:${PORT}`));
