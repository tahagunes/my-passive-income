import React, {useMemo} from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import type {Bolum, Ifade, Kelime, Nesne, Oyuncu, Poz, Sahne, Satir, Yazi, EldeNesne} from './types';
import {KarakterCiz} from './KarakterCiz';
import {ArkaplanCiz, W, H} from './ArkaplanCiz';
import {CIZGI, metinTohum, rastgele} from './renk';

const sonDeger = <T,>(taban: T, liste: {t: number}[] | undefined, anahtar: string, t: number): T => {
  let v = taban;
  if (!liste) return v;
  for (const o of [...liste].sort((a, b) => a.t - b.t)) {
    if (o.t <= t) v = (o as unknown as Record<string, T>)[anahtar];
  }
  return v;
};

const yumusak = Easing.inOut(Easing.cubic);

const oyuncuKonum = (o: Oyuncu, sahne: Sahne, t: number) => {
  let x = o.x;
  let y = o.y ?? 0.9;
  // giriş
  const girisSure = 0.5;
  if (o.giris && o.giris !== 'yok' && t < sahne.bas + girisSure) {
    const pr = yumusak(Math.max(0, (t - sahne.bas) / girisSure));
    if (o.giris === 'sol') x = interpolate(pr, [0, 1], [-0.35, o.x]);
    if (o.giris === 'sag') x = interpolate(pr, [0, 1], [1.35, o.x]);
    if (o.giris === 'alt') y = interpolate(pr, [0, 1], [1.6, y]);
  }
  // hareketler
  for (const m of [...(o.hareketler || [])].sort((a, b) => a.t - b.t)) {
    const sure = m.sure ?? 0.6;
    const hedefY = m.y ?? y;
    if (t >= m.t + sure) {
      x = m.x;
      y = hedefY;
    } else if (t > m.t) {
      const pr = yumusak((t - m.t) / sure);
      x = interpolate(pr, [0, 1], [x, m.x]);
      y = interpolate(pr, [0, 1], [y, hedefY]);
    }
  }
  // çıkış
  if (o.cikis && t > o.cikis.t) {
    const pr = yumusak(Math.min(1, (t - o.cikis.t) / 0.5));
    if (o.cikis.yon === 'sol') x = interpolate(pr, [0, 1], [x, -0.4]);
    if (o.cikis.yon === 'sag') x = interpolate(pr, [0, 1], [x, 1.4]);
    if (o.cikis.yon === 'alt') y = interpolate(pr, [0, 1], [y, 1.8]);
  }
  return {x, y};
};

const aksiyonDonusum = (o: Oyuncu, t: number) => {
  let dy = 0;
  let dx = 0;
  let don = 0;
  let olcek = 1;
  for (const a of o.aksiyonlar || []) {
    const sure = a.sure ?? (a.tip === 'titre' ? 0.8 : 0.5);
    if (t < a.t) continue;
    const pr = Math.min(1, (t - a.t) / sure);
    const aktif = t <= a.t + sure;
    const yay = Math.sin(pr * Math.PI);
    switch (a.tip) {
      case 'zipla':
        if (aktif) dy -= yay * 140;
        break;
      case 'titre':
        if (aktif) dx += Math.sin((t - a.t) * 70) * 14 * (1 - pr);
        break;
      case 'don':
        if (aktif) don += pr * 360;
        break;
      case 'buyu':
        if (aktif) olcek *= 1 + yay * 0.22;
        break;
      case 'egil':
        if (aktif) don += yay * 14;
        break;
      case 'dus':
        don += yumusak(pr) * 88;
        dy += yumusak(pr) * 120;
        break;
    }
  }
  return {dx, dy, don, olcek};
};

const YATIK_KALINLIK = 150; // yatan karakterin merkez çizgisinin yüzeyden yüksekliği (karakter birimi)

const karakterOlcek = (o: Oyuncu, bolum: Bolum) => (o.olcek ?? 1) * (bolum.karakterler[o.id]?.vucut === 'cocuk' ? 0.8 : 1);

// Karakterin kafa merkezinin sahne (1080x1920) koordinatı. Bağlı nesneler bunu kullanır.
export const kafaKonumu = (o: Oyuncu, sahne: Sahne, bolum: Bolum, t: number) => {
  const kon = oyuncuKonum(o, sahne, t);
  const ak = aksiyonDonusum(o, t);
  const s = karakterOlcek(o, bolum) * ak.olcek;
  if (o.durus === 'yatik') {
    const yonX = o.yon === 'sol' ? 1 : -1;
    return {x: kon.x * W + ak.dx + yonX * 240 * s, y: kon.y * H + ak.dy - YATIK_KALINLIK * s};
  }
  return {x: kon.x * W + ak.dx, y: kon.y * H + ak.dy - 740 * s};
};

const OyuncuCiz: React.FC<{o: Oyuncu; sahne: Sahne; bolum: Bolum; t: number; frame: number}> = ({o, sahne, bolum, t, frame}) => {
  const k = bolum.karakterler[o.id];
  if (!k || k.gorunmez) return null;
  const {x, y} = oyuncuKonum(o, sahne, t);
  const ak = aksiyonDonusum(o, t);
  const s = (o.olcek ?? 1) * (k.vucut === 'cocuk' ? 0.8 : 1);
  const ifade = sonDeger<Ifade>(o.ifade || 'normal', o.ifadeler, 'ifade', t);
  const poz = sonDeger<Poz>(o.poz || 'normal', o.pozlar, 'poz', t);
  const elde = sonDeger<EldeNesne>(o.elde || 'yok', o.eldeler, 'elde', t);
  const satir = bolum.satirlar.find((st) => st.konusan === o.id && t >= st.bas - 0.05 && t <= st.bit + 0.05);
  const konusuyor = Boolean(satir);
  const agizAcik = konusuyor && bolum.agiz[frame] === '1';
  const gw = 500 * s;
  const gh = 1000 * s;
  const ayna = o.yon === 'sol' ? -1 : 1;
  const yatik = o.durus === 'yatik';
  const stil: React.CSSProperties = yatik
    ? {
        // Yatık: karakter merkezinden 90° döner; sırtı y çizgisine (yatak/kanepe yüzeyi) yaslanır. yon=sag → kafa solda.
        position: 'absolute',
        left: x * W - gw / 2 + ak.dx,
        top: y * H - YATIK_KALINLIK * s - gh / 2 + ak.dy,
        width: gw,
        height: gh,
        transform: `rotate(${(o.yon === 'sol' ? 90 : -90) + ak.don}deg) scale(${ak.olcek})`,
        transformOrigin: '50% 50%',
      }
    : {
        position: 'absolute',
        left: x * W - gw / 2 + ak.dx,
        top: y * H - gh + ak.dy,
        width: gw,
        height: gh,
        transform: `rotate(${ak.don}deg) scale(${ak.olcek * ayna}, ${ak.olcek})`,
        transformOrigin: '50% 100%',
      };
  return (
    <div style={stil}>
      <svg viewBox="0 0 500 1000" width={gw} height={gh} style={{overflow: 'visible'}}>
        <KarakterCiz k={k} ifade={ifade} poz={poz} elde={elde} agizAcik={agizAcik} konusuyor={konusuyor} frame={frame} tohum={metinTohum(o.id)} />
      </svg>
    </div>
  );
};

const SahneCiz: React.FC<{sahne: Sahne; bolum: Bolum}> = ({sahne, bolum}) => {
  const yerelFrame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = Math.round(sahne.bas * fps) + yerelFrame;
  const t = frame / fps;
  const sure = Math.max(0.01, sahne.bit - sahne.bas);
  const pr = yumusak(Math.min(1, Math.max(0, (t - sahne.bas) / sure)));
  const kam = sahne.kamera || {};
  const zoom = interpolate(pr, [0, 1], kam.zoom || [1, 1]);
  let fx = interpolate(pr, [0, 1], kam.odakX || [0.5, 0.5]);
  let fy = interpolate(pr, [0, 1], kam.odakY || [0.5, 0.5]);
  const yari = 0.5 / zoom;
  fx = Math.min(1 - yari, Math.max(yari, fx));
  fy = Math.min(1 - yari, Math.max(yari, fy));
  let sx = 0;
  let sy = 0;
  for (const s of kam.sarsinti || []) {
    const ss = s.sure ?? 0.4;
    if (t >= s.t && t <= s.t + ss) {
      const g = (s.guc ?? 14) * (1 - (t - s.t) / ss);
      sx += (rastgele(frame) - 0.5) * 2 * g;
      sy += (rastgele(frame + 500) - 0.5) * 2 * g;
    }
  }
  let opak = 1;
  let gecisOlcek = 1;
  if (sahne.gecis === 'solma') opak = interpolate(yerelFrame, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  if (sahne.gecis === 'zoom') gecisOlcek = interpolate(yerelFrame, [0, 10], [1.18, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const z = zoom * gecisOlcek;
  const oyuncular = [...sahne.oyuncular].sort((a, b) => (a.y ?? 0.9) - (b.y ?? 0.9));
  return (
    <AbsoluteFill style={{opacity: opak, overflow: 'hidden', background: '#000'}}>
      <div
        style={{
          position: 'absolute',
          width: W,
          height: H,
          transformOrigin: '0 0',
          transform: `translate(${W / 2 + sx}px, ${H / 2 + sy}px) scale(${z}) translate(${-fx * W}px, ${-fy * H}px)`,
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
          <ArkaplanCiz a={sahne.arkaplan} />
        </svg>
        {(sahne.nesneler || []).map((n, i) => (n.katman === 'arka' ? <NesneCiz key={'a' + i} n={n} sahne={sahne} bolum={bolum} t={t} fps={fps} /> : null))}
        {/* Derinlik sırası: karakterler ayak y'sine göre; ön nesneler `derinlik` verilmişse o y'ye göre (yoksa en önde). */}
        {[
          ...oyuncular.map((o) => ({d: o.y ?? 0.9, el: <OyuncuCiz key={o.id} o={o} sahne={sahne} bolum={bolum} t={t} frame={frame} />})),
          ...(sahne.nesneler || []).flatMap((n, i) =>
            n.katman === 'arka' ? [] : [{d: n.derinlik ?? 1000 + i, el: <NesneCiz key={'o' + i} n={n} sahne={sahne} bolum={bolum} t={t} fps={fps} />}]
          ),
        ]
          .sort((a, b) => a.d - b.d)
          .map((x) => x.el)}
      </div>
    </AbsoluteFill>
  );
};

const NesneCiz: React.FC<{n: Nesne; sahne: Sahne; bolum: Bolum; t: number; fps: number}> = ({n, sahne, bolum, t, fps}) => {
  if ((n.bas !== undefined && t < n.bas) || (n.bit !== undefined && t > n.bit)) return null;
  const yerel = t - (n.bas ?? sahne.bas);
  let tr = '';
  if (n.animasyon === 'pop') tr = `scale(${spring({frame: Math.round(yerel * fps), fps, config: {damping: 9}})})`;
  if (n.animasyon === 'salla') tr = `rotate(${Math.sin(yerel * 6) * 8}deg)`;
  if (n.animasyon === 'don') tr = `rotate(${yerel * 180}deg)`;
  if (n.animasyon === 'yuz') tr = `translateY(${Math.sin(yerel * 3) * 20}px)`;
  const gw = n.g * W;
  let left = n.x * W;
  let top = n.y * H;
  if (n.bagli) {
    // Karaktere bağlı nesne: x/y, karakterin KAFA MERKEZİNE göre kaydırma. Karakter hareket ettikçe nesne de gider.
    const o = sahne.oyuncular.find((oy) => oy.id === n.bagli);
    if (o) {
      const kafa = kafaKonumu(o, sahne, bolum, t);
      left = kafa.x + n.x * W;
      top = kafa.y + n.y * H;
    }
  }
  return (
    <div
      style={{position: 'absolute', left, top, width: gw, transform: `translate(-50%, -50%) ${tr}`}}
      dangerouslySetInnerHTML={{__html: n.svg.replace('<svg', `<svg width="${gw}" style="overflow:visible;display:block"`)}}
    />
  );
};

// ---------- Altyazı ----------
interface Parca {
  kelimeler: Kelime[];
  bas: number;
  bit: number;
}

const parcala = (satirlar: Satir[]): Parca[] => {
  const parcalar: Parca[] = [];
  for (const s of satirlar) {
    let mevcut: Kelime[] = [];
    const bitir = () => {
      if (mevcut.length) parcalar.push({kelimeler: mevcut, bas: mevcut[0].bas, bit: mevcut[mevcut.length - 1].bit});
      mevcut = [];
    };
    s.kelimeler.forEach((k, i) => {
      const onceki = mevcut[mevcut.length - 1];
      if (onceki && k.bas - onceki.bit > 0.35) bitir();
      mevcut.push(k);
      const nokta = /[.,!?;:…]$/.test(k.k);
      if (mevcut.length >= 3 || nokta || i === s.kelimeler.length - 1) bitir();
    });
  }
  for (let i = 0; i < parcalar.length; i++) {
    const sonraki = parcalar[i + 1];
    parcalar[i].bit = sonraki ? Math.min(sonraki.bas, parcalar[i].bit + 0.5) : parcalar[i].bit + 0.5;
  }
  return parcalar;
};

const Altyazi: React.FC<{bolum: Bolum}> = ({bolum}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const parcalar = useMemo(() => parcala(bolum.satirlar), [bolum.satirlar]);
  const ay = bolum.altyazi || {};
  if (ay.kapali) return null;
  const p = parcalar.find((x) => t >= x.bas && t < x.bit);
  if (!p) return null;
  const pop = spring({frame: frame - Math.round(p.bas * fps), fps, config: {damping: 12, stiffness: 200}});
  const olcek = interpolate(pop, [0, 1], [0.7, 1]);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center'}}>
      <div
        style={{
          position: 'absolute',
          top: (ay.y ?? 0.7) * H,
          width: W - 120,
          textAlign: 'center',
          transform: `translateY(-50%) scale(${olcek})`,
          fontFamily: '"Segoe UI Black", "Segoe UI", Arial, sans-serif',
          fontWeight: 900,
          fontSize: ay.boyut ?? 92,
          lineHeight: 1.1,
          letterSpacing: 1,
        }}
      >
        {p.kelimeler.map((k, i) => {
          const aktif = t >= k.bas && t < (p.kelimeler[i + 1]?.bas ?? p.bit);
          return (
            <span
              key={i}
              style={{
                color: aktif ? ay.vurgu || '#FFD60A' : '#fff',
                WebkitTextStroke: '16px ' + CIZGI,
                paintOrder: 'stroke fill',
                marginRight: 22,
                display: 'inline-block',
              }}
            >
              {k.k.toLocaleUpperCase('tr-TR')}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Ekran yazıları ----------
const YaziCiz: React.FC<{y: Yazi}> = ({y}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame, fps, config: {damping: 10}});
  if (y.stil === 'etiket') {
    return (
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div
          style={{
            marginTop: 150,
            padding: '14px 44px',
            background: '#fff',
            color: CIZGI,
            borderRadius: 60,
            fontFamily: '"Segoe UI", Arial, sans-serif',
            fontWeight: 800,
            fontSize: 54,
            boxShadow: '0 8px 0 rgba(0,0,0,0.25)',
            transform: `scale(${pop})`,
          }}
        >
          {y.metin}
        </div>
      </AbsoluteFill>
    );
  }
  if (y.stil === 'baslik') {
    return (
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div
          style={{
            marginTop: 230,
            width: W - 100,
            textAlign: 'center',
            color: y.renk || '#FFD60A',
            WebkitTextStroke: '18px ' + CIZGI,
            paintOrder: 'stroke fill',
            fontFamily: '"Segoe UI Black", "Segoe UI", Arial, sans-serif',
            fontWeight: 900,
            fontSize: 110,
            lineHeight: 1.05,
            transform: `scale(${pop}) rotate(${interpolate(pop, [0, 1], [-8, -2])}deg)`,
          }}
        >
          {y.metin.toLocaleUpperCase('tr-TR')}
        </div>
      </AbsoluteFill>
    );
  }
  // patlama (varsayılan: üstte, kafaların üzerinde)
  const px = (y.x ?? 0.5) * W;
  const py = (y.y ?? 0.2) * H;
  const po = y.olcek ?? 0.7;
  const n = 14;
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n;
    const r = (i % 2 ? 260 : 380) * po;
    d += `${i ? 'L' : 'M'} ${px + Math.cos(a) * r * 1.25} ${py + Math.sin(a) * r} `;
  }
  return (
    <AbsoluteFill style={{transform: `scale(${pop}) rotate(${(1 - pop) * -20}deg)`, transformOrigin: `${px}px ${py}px`}}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
        <path d={d + 'Z'} fill={y.renk || '#FFD60A'} stroke={CIZGI} strokeWidth={12} strokeLinejoin="round" />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: py,
          left: px - 330 * po * 1.25,
          width: 660 * po * 1.25,
          fontSize: 170 * po,
          transform: 'translateY(-50%)',
          textAlign: 'center',
          color: '#e63946',
          WebkitTextStroke: '14px ' + CIZGI,
          paintOrder: 'stroke fill',
          fontFamily: '"Segoe UI Black", "Segoe UI", Arial, sans-serif',
          fontWeight: 900,
          lineHeight: 1.0,
        }}
      >
        {y.metin.toLocaleUpperCase('tr-TR')}
      </div>
    </AbsoluteFill>
  );
};

export const BolumCiz: React.FC<{bolum: Bolum}> = ({bolum}) => {
  const {fps} = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {bolum.sahneler.map((s) => (
        <Sequence key={s.id} from={f(s.bas)} durationInFrames={Math.max(1, f(s.bit) - f(s.bas))} layout="none">
          <SahneCiz sahne={s} bolum={bolum} />
        </Sequence>
      ))}
      {(bolum.yazilar || []).map((y, i) => (
        <Sequence key={'y' + i} from={f(y.bas)} durationInFrames={Math.max(1, f(y.bit) - f(y.bas))}>
          <YaziCiz y={y} />
        </Sequence>
      ))}
      <Altyazi bolum={bolum} />
      {bolum.sesDosyasi ? <Html5Audio src={staticFile(bolum.sesDosyasi)} /> : null}
      {bolum.muzik && <Html5Audio src={staticFile(bolum.muzik.dosya)} volume={bolum.muzik.ses ?? 0.12} loop />}
      {bolum.efektler.map((e, i) => (
        <Sequence key={'e' + i} from={f(e.t)} layout="none"
          durationInFrames={e.bit ? Math.max(1, f(e.bit) - f(e.t)) : undefined}>
          <Html5Audio src={staticFile(e.dosya)} volume={e.ses ?? 0.7} loop={!!e.bit} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
