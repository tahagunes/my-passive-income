// Ajan Ofisi paneli — yerel sunucu (sadece 127.0.0.1). Bağımlılık yok: node panel/server.mjs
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
  const sesKaynak = var_('02_ses/elevenlabs.json') ? 'elevenlabs' : var_('02_ses/test_sesi.txt') ? 'piper' : sesler.length ? 'kayit' : null;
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
    ajanlar: KADRO.map((k) => ({...k, ...AJAN[k.id], tokenBugun: g[k.id] || 0})),
    tokenBugun: Object.values(g).reduce((a, b) => a + b, 0),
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
  (AKTIF.tur === 'claude' ? claudeCalistir : komutCalistir)(AKTIF);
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
  'Bash(animator/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe *)',
];
const PANEL_ONSOZ = (slug) =>
  `PANEL MODU: Kullanıcı seninle web panelinden konuşuyor. Ona soru sorma, onay bekleme; sadece istenen adımı yap ve CLAUDE.md'deki akış ile ders kurallarına uy. ` +
  `Hikaye: ${slug} (klasör hikayeler/${slug}/). Ajanları Task aracıyla çağır; Task'ı ASLA run_in_background ile çağırma (arka plandaki ajanlar araç izni alamaz). Birbirinden bağımsız ajanları aynı mesajda birden çok Task ile paralel çağırabilirsin. Bash komutlarını tek başına ve yalnızca 'python tools/<araç>.py ...' biçiminde yaz: cd, &&, ;, |, sleep kullanma (izin verilmez). İş bitince kullanıcıya 2-4 cümlelik Türkçe özet yaz; bir sonraki adımda kullanıcının panelden ne yapması gerektiğini söyle.\n\n`;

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
  const panelP = path.join(HIK, is.slug, 'panel.json');
  const panel = okuJson(panelP, {});
  const args = ['-p', PANEL_ONSOZ(is.slug) + is.istem, '--output-format', 'stream-json', '--verbose', '--model', MODEL, '--permission-mode', 'acceptEdits', '--allowedTools', ...IZINLI_ARACLAR];
  if (panel.oturum) args.push('--resume', panel.oturum);
  else {
    panel.oturum = randomUUID();
    yazJson(panelP, panel);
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
            const m = (Array.isArray(c.content) ? c.content.map((x) => x.text || '').join(' ') : String(c.content || '')).slice(0, 300);
            logla(is, 'hata', 'araç hatası: ' + m, gorevAjan[o.parent_tool_use_id] || 'sef');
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
      return cl('Karakterler tasarlanıyor', 'Kullanıcı senaryoyu onayladı. karakter-tasarimci ajanını çalıştır (ElevenLabs için her karaktere `elevenlabs` ses ayarı da ver). Bitince dur.');
    }
    case 'ses':
      if (g.kaynak === 'elevenlabs') return py('ses', 'ElevenLabs ile seslendiriliyor', 'tools/elevenlabs_ses.py', slug);
      if (g.kaynak === 'piper') return py('ses', 'Piper test sesi üretiliyor', 'tools/test_sesi.py', slug);
      throw new Error('bilinmeyen ses kaynağı');
    case 'video':
      return cl('Video üretiliyor', 'Ses kaydı hazır (02_ses/kayit.*). Sırayla hizalayici, yonetmen, efektci ve montajci ajanlarını çalıştır; her biri öncekinin çıktısına bağlı. Montajcı final render ve kalite kontrolünü yapsın. Bitince dur.');
    case 'geri_bildirim':
      return cl('Geri bildirim işleniyor', `Kullanıcı videoda şunları gördü: "${g.metin}". CLAUDE.md'deki "Ders kaydı" kuralını uygula (ilgili ajanların ders defterlerine yaz), sorunları ilgili ajanlarla düzelt, birlestir.py ve render ile videoyu yeniden üret, düzelttiğin anların karelerini kontrol et.`);
    case 'sosyal':
      return cl('Sosyal medya paketleri hazırlanıyor', 'Video hazır. Sosyal Medya Ofisi\'ni çalıştır: her platform (yt, ig, tt) için sırasıyla <p>-seo, <p>-aciklama, <p>-yayinci ajanları. Platformlar birbirinden bağımsızdır. Hiçbir şeyi yayınlama; paketler hazır olunca dur.');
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
    const bit = r[2] ? Number(r[2]) : st.size - 1;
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
        elevenlabs: var_('ELEVENLABS_API_KEY') && var_('ELEVENLABS_VOICE_ID'),
        youtube: fs.existsSync(path.join(KOK, ENV.YOUTUBE_CLIENT_SECRET_FILE || 'gizli/youtube_client_secret.json')),
        instagram: var_('INSTAGRAM_ACCESS_TOKEN') && var_('INSTAGRAM_USER_ID'),
        tiktok: var_('TIKTOK_ACCESS_TOKEN'),
        model: MODEL,
      });
    }
    if (yol === '/api/dersler') {
      const dd = path.join(KOK, 'dersler');
      return json(res, 200, Object.fromEntries(fs.readdirSync(dd).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), oku(path.join(dd, f))])));
    }
    if (yol === '/api/ders' && req.method === 'POST') {
      const g = JSON.parse((await govde(req)).toString('utf8'));
      if (!g.slug) return json(res, 400, {hata: 'hikaye seç'});
      const is = isEkle({tur: 'claude', slug: g.slug, baslik: `Ders kaydı: ${g.ajan}`, istem: `ders: ${g.ajan}: ${g.metin}\nCLAUDE.md'deki "Ders kaydı" kuralına göre dersler/${g.ajan}.md dosyasına yaz. Başka bir şey yapma.`});
      return json(res, 200, isOzeti(is));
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
      for (const f of fs.readdirSync(d)) if (f.startsWith('kayit.') || f === 'elevenlabs.json' || f === 'test_sesi.txt') fs.rmSync(path.join(d, f));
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
sunucu.listen(PORT, '127.0.0.1', () => console.log(`Ajan Ofisi paneli: http://127.0.0.1:${PORT}`));
