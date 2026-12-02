import React from 'react';
import type {Arkaplan} from './types';
import {CIZGI, ton, rastgele} from './renk';

// Sahne koordinatları: 1080 x 1920. Zemin çizgisi y = 1300.
export const W = 1080;
export const H = 1920;
const ZEMIN = 1300;
const p = {stroke: CIZGI, strokeWidth: 6, strokeLinejoin: 'round' as const};

const Pencere: React.FC<{x: number; y: number; w?: number; h?: number; gok?: string; gece?: boolean}> = ({x, y, w = 280, h = 340, gok = '#9ed8f0', gece}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={10} fill={gece ? '#1d2b53' : gok} {...p} strokeWidth={10} />
    {gece ? <circle cx={x + w * 0.7} cy={y + h * 0.3} r={30} fill="#fff3b0" /> : <ellipse cx={x + w * 0.35} cy={y + h * 0.3} rx={50} ry={22} fill="#fff" opacity={0.9} />}
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={CIZGI} strokeWidth={10} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={CIZGI} strokeWidth={10} />
    <rect x={x - 20} y={y + h - 5} width={w + 40} height={22} rx={6} fill="#e9dcc5" {...p} />
  </g>
);

const Tablo: React.FC<{x: number; y: number; renk: string}> = ({x, y, renk}) => (
  <g>
    <rect x={x} y={y} width={150} height={190} fill="#8b5a2b" {...p} />
    <rect x={x + 18} y={y + 18} width={114} height={154} fill={renk} />
    <circle cx={x + 75} cy={y + 80} r={28} fill={ton(renk, 0.5)} />
    <path d={`M ${x + 18} ${y + 172} L ${x + 60} ${y + 115} L ${x + 132} ${y + 172} Z`} fill={ton(renk, -0.3)} />
  </g>
);

const Bitki: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g>
    {[-40, 0, 40, -20, 20].map((dx, i) => (
      <ellipse key={i} cx={x + dx} cy={y - 140 - (i % 3) * 30} rx={42} ry={60} fill={i % 2 ? '#4caf50' : '#66bb6a'} {...p} transform={`rotate(${dx / 2} ${x + dx} ${y - 140})`} />
    ))}
    <path d={`M ${x - 55} ${y - 80} L ${x + 55} ${y - 80} L ${x + 40} ${y} L ${x - 40} ${y} Z`} fill="#e07a5f" {...p} />
  </g>
);

const Oda: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const duvar = r.duvar || '#f4d6a0';
  const zemin = r.zemin || '#c98d5a';
  const vurgu = r.vurgu || '#e76f51';
  const og = a.ogeler || ['pencere', 'tablo', 'bitki'];
  const gece = og.includes('gece');
  return (
    <g>
      <rect x={0} y={0} width={W} height={ZEMIN} fill={duvar} />
      <rect x={0} y={ZEMIN - 160} width={W} height={160} fill={ton(duvar, -0.08)} />
      <line x1={0} y1={ZEMIN - 160} x2={W} y2={ZEMIN - 160} stroke={ton(duvar, -0.25)} strokeWidth={8} />
      <rect x={0} y={ZEMIN} width={W} height={H - ZEMIN} fill={zemin} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={0} y1={ZEMIN + 40 + i * i * 22} x2={W} y2={ZEMIN + 40 + i * i * 22} stroke={ton(zemin, -0.12)} strokeWidth={5} />
      ))}
      <line x1={0} y1={ZEMIN} x2={W} y2={ZEMIN} stroke={CIZGI} strokeWidth={8} />
      {og.includes('pencere') && <Pencere x={620} y={420} gece={gece} />}
      {og.includes('tablo') && <Tablo x={170} y={480} renk={vurgu} />}
      {og.includes('kapi') && (
        <g>
          <rect x={90} y={760} width={250} height={540} rx={6} fill={ton(vurgu, -0.2)} {...p} strokeWidth={8} />
          <circle cx={300} cy={1040} r={14} fill="#f5c518" {...p} />
        </g>
      )}
      {og.includes('saat') && (
        <g>
          <circle cx={460} cy={360} r={70} fill="#fff" {...p} strokeWidth={10} />
          <line x1={460} y1={360} x2={460} y2={310} stroke={CIZGI} strokeWidth={8} strokeLinecap="round" />
          <line x1={460} y1={360} x2={495} y2={375} stroke={CIZGI} strokeWidth={8} strokeLinecap="round" />
        </g>
      )}
      {og.includes('raf') && (
        <g>
          <rect x={150} y={830} width={300} height={20} fill="#8b5a2b" {...p} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={170 + i * 50} y={730} width={38} height={100} fill={['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#8338ec'][i]} {...p} strokeWidth={4} />
          ))}
        </g>
      )}
      {og.includes('lamba') && (
        <g>
          <line x1={540} y1={0} x2={540} y2={170} stroke={CIZGI} strokeWidth={6} />
          <path d="M 470 230 L 610 230 L 575 160 L 505 160 Z" fill={vurgu} {...p} />
          <circle cx={540} cy={240} r={16} fill="#fff3b0" />
        </g>
      )}
      {og.includes('kanepe') && (
        <g>
          <rect x={560} y={1060} width={440} height={170} rx={30} fill={vurgu} {...p} />
          <rect x={530} y={1140} width={500} height={150} rx={30} fill={ton(vurgu, -0.15)} {...p} />
        </g>
      )}
      {og.includes('bitki') && <Bitki x={960} y={ZEMIN + 10} />}
      {og.includes('hali') && <ellipse cx={540} cy={ZEMIN + 330} rx={460} ry={110} fill={vurgu} opacity={0.85} {...p} />}
    </g>
  );
};

const Mutfak: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const duvar = r.duvar || '#f1e3c8';
  const dolap = r.dolap || '#7a8c99';
  const zemin = r.zemin || '#d98b55';
  const tezgah = 1150;
  return (
    <g>
      <rect x={0} y={0} width={W} height={ZEMIN} fill={duvar} />
      {Array.from({length: 12}).map((_, i) => (
        <line key={'y' + i} x1={0} y1={600 + i * 50} x2={W} y2={600 + i * 50} stroke={ton(duvar, -0.1)} strokeWidth={3} />
      ))}
      {Array.from({length: 22}).map((_, i) => (
        <line key={'x' + i} x1={i * 50} y1={600} x2={i * 50} y2={tezgah} stroke={ton(duvar, -0.1)} strokeWidth={3} />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={40 + i * 340} y={180} width={320} height={330} rx={10} fill={dolap} {...p} strokeWidth={8} />
          <rect x={65 + i * 340} y={205} width={270} height={280} rx={8} fill="none" stroke={ton(dolap, -0.25)} strokeWidth={6} />
          <rect x={185 + i * 340} y={460} width={30} height={10} rx={4} fill={CIZGI} />
        </g>
      ))}
      <rect x={0} y={tezgah} width={W} height={ZEMIN - tezgah} fill={dolap} {...p} />
      <rect x={-10} y={tezgah - 30} width={W + 20} height={40} fill="#c9c2b6" {...p} />
      <rect x={130} y={tezgah - 110} width={110} height={80} rx={10} fill="#5c6b73" {...p} />
      <rect x={120} y={tezgah - 125} width={130} height={20} rx={6} fill="#4a565c" {...p} />
      <ellipse cx={760} cy={tezgah - 60} rx={90} ry={30} fill="#9aa5ab" {...p} />
      <rect x={0} y={ZEMIN} width={W} height={H - ZEMIN} fill={zemin} />
      {Array.from({length: 8}).map((_, i) => (
        <line key={'z' + i} x1={i * 160 - 200} y1={ZEMIN} x2={i * 220 - 500} y2={H} stroke={ton(zemin, -0.12)} strokeWidth={5} />
      ))}
      <line x1={0} y1={ZEMIN} x2={W} y2={ZEMIN} stroke={CIZGI} strokeWidth={8} />
    </g>
  );
};

const Disari: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const og = a.ogeler || ['gunes', 'bulut', 'agac', 'ev'];
  const aksam = og.includes('aksam');
  const gok1 = r.gok1 || (aksam ? '#ff9e6d' : '#7cc6f2');
  const gok2 = r.gok2 || (aksam ? '#ffd29d' : '#d8f0fb');
  const cim = r.zemin || '#7cc36b';
  return (
    <g>
      <defs>
        <linearGradient id="gok" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={gok1} />
          <stop offset="1" stopColor={gok2} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={ZEMIN} fill="url(#gok)" />
      {og.includes('gunes') && <circle cx={850} cy={330} r={95} fill={aksam ? '#ff6b3d' : '#ffd93d'} {...p} />}
      {og.includes('bulut') &&
        [
          [220, 300],
          [600, 480],
        ].map(([x, y], i) => (
          <g key={i} fill="#fff" {...p}>
            <circle cx={x} cy={y} r={55} />
            <circle cx={x + 60} cy={y - 25} r={65} />
            <circle cx={x + 125} cy={y} r={50} />
          </g>
        ))}
      <path d={`M 0 ${ZEMIN - 180} Q 270 ${ZEMIN - 330} 540 ${ZEMIN - 200} Q 810 ${ZEMIN - 300} 1080 ${ZEMIN - 190} L 1080 ${ZEMIN} L 0 ${ZEMIN} Z`} fill={ton(cim, -0.15)} {...p} />
      {og.includes('ev') && (
        <g>
          <rect x={620} y={ZEMIN - 330} width={300} height={260} fill={r.ev || '#f4a261'} {...p} />
          <path d={`M 590 ${ZEMIN - 330} L 770 ${ZEMIN - 480} L 950 ${ZEMIN - 330} Z`} fill="#c0392b" {...p} />
          <rect x={735} y={ZEMIN - 200} width={70} height={130} fill="#8b5a2b" {...p} />
          <rect x={650} y={ZEMIN - 280} width={60} height={60} fill="#9ed8f0" {...p} />
        </g>
      )}
      {og.includes('agac') &&
        [120, 420].map((x, i) => (
          <g key={i}>
            <rect x={x - 22} y={ZEMIN - 260} width={44} height={200} fill="#8b5a2b" {...p} />
            <circle cx={x} cy={ZEMIN - 320} r={110} fill={i ? '#4caf50' : '#43a047'} {...p} />
          </g>
        ))}
      <rect x={0} y={ZEMIN - 60} width={W} height={H - ZEMIN + 60} fill={cim} />
      <line x1={0} y1={ZEMIN - 60} x2={W} y2={ZEMIN - 60} stroke={CIZGI} strokeWidth={8} />
      {og.includes('yol') && <path d={`M 400 ${ZEMIN - 60} L 680 ${ZEMIN - 60} L 960 ${H} L 120 ${H} Z`} fill="#c8b89a" {...p} />}
    </g>
  );
};

const GeceSehir: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const gok = r.gok1 || '#1b1f4b';
  const bina = r.bina || '#2a2f6b';
  const zemin = r.zemin || '#3a3f7a';
  const binalar = [0, 1, 2, 3, 4, 5, 6];
  return (
    <g>
      <defs>
        <linearGradient id="gece" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ton(gok, -0.3)} />
          <stop offset="1" stopColor={ton(gok, 0.15)} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={ZEMIN} fill="url(#gece)" />
      {Array.from({length: 40}).map((_, i) => (
        <circle key={i} cx={rastgele(i) * W} cy={rastgele(i + 99) * 700} r={2 + rastgele(i + 7) * 3} fill="#fff" opacity={0.8} />
      ))}
      <circle cx={820} cy={260} r={80} fill="#fff6c9" />
      <circle cx={850} cy={240} r={70} fill={ton(gok, -0.25)} />
      {binalar.map((i) => {
        const bw = 150 + rastgele(i + 3) * 60;
        const bh = 350 + rastgele(i + 11) * 450;
        const x = i * 160 - 30;
        return (
          <g key={i}>
            <rect x={x} y={ZEMIN - bh} width={bw} height={bh} fill={i % 2 ? bina : ton(bina, -0.15)} stroke={ton(bina, -0.4)} strokeWidth={5} />
            {Array.from({length: Math.floor(bh / 80)}).map((_, j) =>
              [0, 1, 2].map((c) => (
                <rect key={`${j}-${c}`} x={x + 20 + c * (bw / 3.3)} y={ZEMIN - bh + 30 + j * 80} width={28} height={40} fill={rastgele(i * 31 + j * 7 + c) > 0.45 ? '#ffd166' : ton(bina, -0.3)} />
              ))
            )}
          </g>
        );
      })}
      <rect x={0} y={ZEMIN} width={W} height={H - ZEMIN} fill={zemin} />
      <line x1={0} y1={ZEMIN} x2={W} y2={ZEMIN} stroke={ton(zemin, -0.4)} strokeWidth={8} />
    </g>
  );
};

const Ofis: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const duvar = r.duvar || '#2b3a55';
  const zemin = r.zemin || '#3c4a63';
  const ekran = r.ekran || '#55c2ff';
  return (
    <g>
      <rect x={0} y={0} width={W} height={ZEMIN} fill={duvar} />
      <rect x={0} y={ZEMIN} width={W} height={H - ZEMIN} fill={zemin} />
      <rect x={180} y={350} width={720} height={430} rx={20} fill="#1c1f2b" {...p} strokeWidth={10} />
      <rect x={210} y={380} width={660} height={370} rx={8} fill={ton(ekran, -0.55)} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={250} y={420 + i * 60} width={200 + rastgele(i) * 300} height={22} rx={8} fill={ekran} opacity={0.6} />
      ))}
      <rect x={500} y={780} width={80} height={90} fill="#1c1f2b" />
      <rect x={-20} y={1100} width={W + 40} height={40} fill="#6b4f3a" {...p} />
      <line x1={0} y1={ZEMIN} x2={W} y2={ZEMIN} stroke={CIZGI} strokeWidth={8} />
      <circle cx={540} cy={560} r={520} fill={ekran} opacity={0.08} />
    </g>
  );
};

const Duz: React.FC<{a: Arkaplan}> = ({a}) => {
  const r = a.renkler || {};
  const c1 = r.renk1 || '#ffd166';
  const c2 = r.renk2 || '#ef476f';
  return (
    <g>
      <defs>
        <radialGradient id="duz" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#duz)" />
      {(a.ogeler || []).includes('isinlar') &&
        Array.from({length: 16}).map((_, i) => {
          const a1 = (i * Math.PI * 2) / 16;
          const a2 = a1 + Math.PI / 32;
          return <path key={i} d={`M 540 860 L ${540 + Math.cos(a1) * 2000} ${860 + Math.sin(a1) * 2000} L ${540 + Math.cos(a2) * 2000} ${860 + Math.sin(a2) * 2000} Z`} fill="#fff" opacity={0.15} />;
        })}
    </g>
  );
};

export const ArkaplanCiz: React.FC<{a: Arkaplan}> = ({a}) => {
  if (a.ozelSvg) {
    return <g dangerouslySetInnerHTML={{__html: a.ozelSvg.replace(/<\/?svg[^>]*>/g, '')}} />;
  }
  switch (a.tip) {
    case 'mutfak':
      return <Mutfak a={a} />;
    case 'disari':
      return <Disari a={a} />;
    case 'gece_sehir':
      return <GeceSehir a={a} />;
    case 'ofis':
      return <Ofis a={a} />;
    case 'duz':
      return <Duz a={a} />;
    case 'oda':
    default:
      return <Oda a={a} />;
  }
};
