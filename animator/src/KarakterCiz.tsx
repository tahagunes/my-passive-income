import React from 'react';
import type {EldeNesne, Ifade, Karakter, Poz} from './types';
import {CIZGI, CIZGI_K, ton} from './renk';

// Karakter koordinat sistemi: viewBox 0 0 500 1000, ayaklar y=1000 çizgisinde.
const CX = 250;
const CY = 260; // kafa merkezi
const R = 165; // kafa yarıçapı

type Nokta = [number, number];

const VUCUT = {
  normal: {w: 230, ust: 440, alt: 770},
  sisman: {w: 320, ust: 440, alt: 780},
  zayif: {w: 180, ust: 440, alt: 770},
  cocuk: {w: 205, ust: 440, alt: 760},
};

// Kol açıları: [üst kol, alt kol] derece. 0 = aşağı, 180 = yukarı, + = gövdeden dışarı, - = içeri.
const POZLAR: Record<Poz, {sol: [number, number]; sag: [number, number]}> = {
  normal: {sol: [8, 4], sag: [8, 4]},
  el_salla: {sol: [8, 4], sag: [140, 165]},
  kollar_havada: {sol: [150, 172], sag: [150, 172]},
  isaret: {sol: [8, 4], sag: [85, 90]},
  bel: {sol: [40, -60], sag: [40, -60]},
  dusun: {sol: [25, -40], sag: [-10, -150]},
  tut: {sol: [8, 4], sag: [45, 170]},
  omuz_silk: {sol: [55, 140], sag: [55, 140]},
  eller_yuzde: {sol: [60, -145], sag: [60, -145]},
};

const yon = (aci: number, taraf: number): Nokta => {
  const r = (aci * Math.PI) / 180;
  return [Math.sin(r) * taraf, Math.cos(r)];
};

const Kol: React.FC<{
  omuz: Nokta;
  taraf: number;
  ust: number;
  alt: number;
  kolRenk: string;
  ten: string;
  kisaKol: boolean;
}> = ({omuz, taraf, ust, alt, kolRenk, ten, kisaKol}) => {
  const d1 = yon(ust, taraf);
  const d2 = yon(alt, taraf);
  const dirsek: Nokta = [omuz[0] + d1[0] * 125, omuz[1] + d1[1] * 125];
  const el: Nokta = [dirsek[0] + d2[0] * 115, dirsek[1] + d2[1] * 115];
  const yol = `M ${omuz[0]} ${omuz[1]} L ${dirsek[0]} ${dirsek[1]} L ${el[0]} ${el[1]}`;
  const kalin = 50;
  return (
    <g>
      <path d={yol} stroke={CIZGI} strokeWidth={kalin + CIZGI_K * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={yol} stroke={kisaKol ? ten : kolRenk} strokeWidth={kalin} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {kisaKol && (
        <>
          <path
            d={`M ${omuz[0]} ${omuz[1]} L ${omuz[0] + d1[0] * 60} ${omuz[1] + d1[1] * 60}`}
            stroke={CIZGI}
            strokeWidth={kalin + 14 + CIZGI_K * 2}
            strokeLinecap="round"
          />
          <path
            d={`M ${omuz[0]} ${omuz[1]} L ${omuz[0] + d1[0] * 60} ${omuz[1] + d1[1] * 60}`}
            stroke={kolRenk}
            strokeWidth={kalin + 14}
            strokeLinecap="round"
          />
        </>
      )}
      <circle cx={el[0]} cy={el[1]} r={28} fill={ten} stroke={CIZGI} strokeWidth={CIZGI_K} />
    </g>
  );
};

const elKonumu = (omuz: Nokta, taraf: number, ust: number, alt: number): Nokta => {
  const d1 = yon(ust, taraf);
  const d2 = yon(alt, taraf);
  return [omuz[0] + d1[0] * 125 + d2[0] * 115, omuz[1] + d1[1] * 125 + d2[1] * 115];
};

const EldeCiz: React.FC<{nesne: EldeNesne; el: Nokta}> = ({nesne, el}) => {
  const [x, y] = el;
  const p = {stroke: CIZGI, strokeWidth: CIZGI_K};
  switch (nesne) {
    case 'buyutec':
      return (
        <g>
          <line x1={x} y1={y} x2={x + 40} y2={y - 70} stroke={'#6b4a2b'} strokeWidth={22} strokeLinecap="round" />
          <circle cx={x + 62} cy={y - 115} r={52} fill="#cfe9f5" fillOpacity={0.75} {...p} strokeWidth={14} />
          <path d={`M ${x + 40} ${y - 135} Q ${x + 50} ${y - 150} ${x + 68} ${y - 150}`} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'telefon':
      return (
        <g>
          <rect x={x - 25} y={y - 95} width={50} height={90} rx={10} fill="#333" {...p} />
          <rect x={x - 18} y={y - 86} width={36} height={66} rx={4} fill="#6fd3ff" />
        </g>
      );
    case 'fincan':
      return (
        <g>
          <path d={`M ${x - 35} ${y - 70} L ${x + 35} ${y - 70} L ${x + 28} ${y - 10} L ${x - 28} ${y - 10} Z`} fill="#fff" {...p} />
          <path d={`M ${x + 33} ${y - 58} q 30 5 0 36`} fill="none" {...p} />
          <path d={`M ${x - 10} ${y - 85} q 10 -15 0 -30 M ${x + 10} ${y - 85} q 10 -15 0 -30`} stroke="#bbb" strokeWidth={5} fill="none" />
        </g>
      );
    case 'kitap':
      return (
        <g>
          <rect x={x - 45} y={y - 75} width={90} height={110} rx={6} fill="#c0392b" {...p} />
          <rect x={x - 35} y={y - 65} width={10} height={90} fill="#8e2a20" />
        </g>
      );
    case 'tabak':
      return (
        <g>
          <ellipse cx={x} cy={y - 20} rx={75} ry={18} fill="#fff" {...p} />
          <ellipse cx={x} cy={y - 38} rx={45} ry={25} fill="#e9a23b" {...p} />
        </g>
      );
    default:
      return null;
  }
};

export interface KarakterCizProps {
  k: Karakter;
  ifade: Ifade;
  poz: Poz;
  elde: EldeNesne;
  agizAcik: boolean;
  konusuyor: boolean;
  frame: number;
  tohum: number;
}

export const KarakterCiz: React.FC<KarakterCizProps> = ({k, ifade, poz, elde, agizAcik, konusuyor, frame, tohum}) => {
  const ten = k.ten || '#f2c09a';
  const vucutTip = k.vucut || 'normal';
  const V = VUCUT[vucutTip];
  const kiy = k.kiyafet || {tip: 'tisort' as const, renk: '#e76f51'};
  const sacRenk = k.sac?.renk || '#3b2a20';
  const sacStil = k.sac?.stil || 'kisa';
  const sapka = k.sapka?.tip || 'yok';
  const sapkaRenk = k.sapka?.renk || '#555';
  const pantolon = k.pantolon || '#2d3142';
  const ayakkabi = k.ayakkabi || '#3b2a20';
  const uzunGiysi = kiy.tip === 'cuppe' || kiy.tip === 'elbise';
  const p = {stroke: CIZGI, strokeWidth: CIZGI_K, strokeLinejoin: 'round' as const};

  // nefes alma ve konuşurken baş sallama
  const nefes = Math.sin(frame / 18 + tohum) * 4;
  const basAci = konusuyor ? Math.sin(frame / 4) * 2.2 : Math.sin(frame / 40 + tohum) * 0.8;

  // göz kırpma
  const periyot = 95 + (tohum % 60);
  const kirp = (frame + tohum * 7) % periyot < 4;

  // ---- gövde ----
  const w = V.w;
  const ust = V.ust;
  const alt = uzunGiysi ? 975 : V.alt;
  const altW = uzunGiysi ? w * 1.3 : w * 0.94;
  const govdeYol = `M ${CX - w / 2 + 35} ${ust}
    Q ${CX - w / 2} ${ust} ${CX - w / 2} ${ust + 45}
    L ${CX - altW / 2} ${alt - 20} Q ${CX - altW / 2} ${alt} ${CX - altW / 2 + 20} ${alt}
    L ${CX + altW / 2 - 20} ${alt} Q ${CX + altW / 2} ${alt} ${CX + altW / 2} ${alt - 20}
    L ${CX + w / 2} ${ust + 45} Q ${CX + w / 2} ${ust} ${CX + w / 2 - 35} ${ust} Z`;

  const omuzSol: Nokta = [CX - w / 2 + 22, ust + 32];
  const omuzSag: Nokta = [CX + w / 2 - 22, ust + 32];
  const pz = POZLAR[poz] || POZLAR.normal;
  let sagAlt = pz.sag[1];
  if (poz === 'el_salla') sagAlt = 165 + Math.sin(frame / 3) * 25;
  const kolRenk = kiy.tip === 'onluk' ? kiy.renk : kiy.renk;
  const kisaKol = kiy.tip === 'tisort';
  const elSag = elKonumu(omuzSag, 1, pz.sag[0], sagAlt);

  const bacaklar = (
    <g>
      {!uzunGiysi && (
        <>
          <rect x={CX - 85} y={V.alt - 30} width={64} height={950 - V.alt + 30} rx={14} fill={pantolon} {...p} />
          <rect x={CX + 21} y={V.alt - 30} width={64} height={950 - V.alt + 30} rx={14} fill={pantolon} {...p} />
        </>
      )}
      <ellipse cx={CX - 60} cy={968} rx={55} ry={28} fill={ayakkabi} {...p} />
      <ellipse cx={CX + 60} cy={968} rx={55} ry={28} fill={ayakkabi} {...p} />
    </g>
  );

  const kiyafetDetay = () => {
    const r2 = kiy.renk2 || '#f4efe6';
    switch (kiy.tip) {
      case 'ceket':
        return (
          <g>
            <path d={`M ${CX - 45} ${ust} L ${CX} ${ust + 150} L ${CX + 45} ${ust} Z`} fill={r2} {...p} />
            {kiy.kravat && <path d={`M ${CX - 12} ${ust + 15} L ${CX + 12} ${ust + 15} L ${CX + 18} ${ust + 120} L ${CX} ${ust + 145} L ${CX - 18} ${ust + 120} Z`} fill={kiy.kravat} {...p} />}
            <path d={`M ${CX - 45} ${ust} L ${CX - 10} ${ust + 160} L ${CX - 70} ${ust + 70} Z`} fill={ton(kiy.renk, -0.18)} {...p} />
            <path d={`M ${CX + 45} ${ust} L ${CX + 10} ${ust + 160} L ${CX + 70} ${ust + 70} Z`} fill={ton(kiy.renk, -0.18)} {...p} />
            <circle cx={CX} cy={ust + 200} r={9} fill={ton(kiy.renk, -0.35)} />
            <circle cx={CX} cy={ust + 250} r={9} fill={ton(kiy.renk, -0.35)} />
          </g>
        );
      case 'kapusonlu':
        return (
          <g>
            <path d={`M ${CX - 30} ${ust + 20} L ${CX - 34} ${ust + 140}`} stroke={kiy.renk2 || '#9fd8ff'} strokeWidth={8} strokeLinecap="round" />
            <path d={`M ${CX + 30} ${ust + 20} L ${CX + 34} ${ust + 140}`} stroke={kiy.renk2 || '#9fd8ff'} strokeWidth={8} strokeLinecap="round" />
            <path d={`M ${CX - 80} ${V.alt - 110} L ${CX + 80} ${V.alt - 110}`} stroke={ton(kiy.renk, -0.3)} strokeWidth={6} />
          </g>
        );
      case 'cuppe':
        return (
          <g>
            <rect x={CX - 22} y={ust + 10} width={44} height={alt - ust - 12} fill={r2} {...p} />
          </g>
        );
      case 'onluk':
        return (
          <g>
            <path d={`M ${CX - 40} ${ust} L ${CX} ${ust + 60} L ${CX + 40} ${ust}`} fill="none" {...p} />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <circle cx={CX - 30} cy={ust + 100 + i * 60} r={8} fill={ton(kiy.renk, -0.3)} />
                <circle cx={CX + 30} cy={ust + 100 + i * 60} r={8} fill={ton(kiy.renk, -0.3)} />
              </g>
            ))}
          </g>
        );
      case 'hirka':
        return <rect x={CX - 38} y={ust + 2} width={76} height={V.alt - ust - 4} fill={r2} {...p} />;
      case 'elbise':
        return <rect x={CX - w / 2 + 8} y={ust + 230} width={w - 16} height={26} fill={r2} {...p} />;
      default:
        return <path d={`M ${CX - 45} ${ust + 2} Q ${CX} ${ust + 45} ${CX + 45} ${ust + 2}`} fill="none" stroke={ton(kiy.renk, -0.3)} strokeWidth={8} />;
    }
  };

  // ---- yüz ----
  const exL = CX - 62;
  const exR = CX + 62;
  const ey = CY - 5;
  const gozBuyuk = (k.goz || 'buyuk') === 'buyuk';
  const gozOlcek = ifade === 'saskin' || ifade === 'korkmus' ? 1.22 : 1;

  const goz = (ex: number, sag: boolean) => {
    if (ifade === 'uykulu') {
      return <path d={`M ${ex - 28} ${ey + 2} Q ${ex} ${ey + 16} ${ex + 28} ${ey + 2}`} fill="none" stroke={CIZGI} strokeWidth={8} strokeLinecap="round" />;
    }
    if (kirp) {
      return <path d={`M ${ex - 26} ${ey + 4} L ${ex + 26} ${ey + 4}`} stroke={CIZGI} strokeWidth={8} strokeLinecap="round" />;
    }
    if (ifade === 'mutlu' && !gozBuyuk) {
      return <path d={`M ${ex - 22} ${ey + 8} Q ${ex} ${ey - 16} ${ex + 22} ${ey + 8}`} fill="none" stroke={CIZGI} strokeWidth={9} strokeLinecap="round" />;
    }
    if (!gozBuyuk) {
      return <ellipse cx={ex} cy={ey} rx={13 * gozOlcek} ry={17 * gozOlcek} fill={CIZGI} />;
    }
    const rx = 31 * gozOlcek;
    const ry = 37 * gozOlcek;
    const gb = ifade === 'korkmus' || ifade === 'saskin' ? 10 : 15;
    const kapakAci = ifade === 'kizgin' ? (sag ? -1 : 1) : 0;
    return (
      <g>
        <ellipse cx={ex} cy={ey} rx={rx} ry={ry} fill="#fff" stroke={CIZGI} strokeWidth={6} />
        <circle cx={ex + 3} cy={ey + 4} r={gb} fill={CIZGI} />
        <circle cx={ex + 8} cy={ey - 3} r={4.5} fill="#fff" />
        {ifade === 'supheli' && (
          <path d={`M ${ex - rx - 3} ${ey - ry - 3} L ${ex + rx + 3} ${ey - ry - 3} L ${ex + rx + 3} ${ey - 4} L ${ex - rx - 3} ${ey - 4} Z`} fill={ten} stroke="none" />
        )}
        {ifade === 'supheli' && <path d={`M ${ex - rx} ${ey - 4} L ${ex + rx} ${ey - 4}`} stroke={CIZGI} strokeWidth={7} strokeLinecap="round" />}
        {kapakAci !== 0 && (
          <path
            d={`M ${ex - rx - 4} ${ey - ry - 6 + (kapakAci > 0 ? 0 : 0)} L ${ex + rx + 4} ${ey - ry - 6} L ${ex + rx + 4} ${ey - (kapakAci > 0 ? 2 : 22)} L ${ex - rx - 4} ${ey - (kapakAci > 0 ? 22 : 2)} Z`}
            fill={ten}
          />
        )}
        {kapakAci !== 0 && (
          <path d={`M ${ex - rx - 2} ${ey - (kapakAci > 0 ? 22 : 2)} L ${ex + rx + 2} ${ey - (kapakAci > 0 ? 2 : 22)}`} stroke={CIZGI} strokeWidth={7} strokeLinecap="round" />
        )}
      </g>
    );
  };

  const kas = (ex: number, sag: boolean) => {
    if ((k.kas || 'kalin') === 'yok') return null;
    const kal = k.kas === 'ince' ? 7 : 14;
    let ic = 0; // iç uç dikey kayma (+ aşağı)
    let dis = 0;
    let yuk = 0;
    if (ifade === 'kizgin') ic = 18;
    if (ifade === 'uzgun' || ifade === 'korkmus') ic = -16;
    if (ifade === 'saskin') yuk = -22;
    if (ifade === 'korkmus') yuk = -10;
    if (ifade === 'supheli') {
      if (sag) yuk = -20;
      else {
        ic = 6;
        dis = 6;
      }
    }
    const by = ey - (gozBuyuk ? 58 : 45) * gozOlcek + yuk;
    const icX = sag ? ex - 28 : ex + 28;
    const disX = sag ? ex + 30 : ex - 30;
    return <path d={`M ${disX} ${by + dis} Q ${ex} ${by - 12 + (ic + dis) / 2} ${icX} ${by + ic}`} fill="none" stroke={k.sac?.renk && sacStil !== 'kel' ? ton(sacRenk, -0.2) : CIZGI} strokeWidth={kal} strokeLinecap="round" />;
  };

  const burun = () => {
    const ny = CY + 48;
    const b = k.burun || 'yuvarlak';
    if (b === 'kucuk') return <path d={`M ${CX - 8} ${ny} Q ${CX} ${ny + 12} ${CX + 8} ${ny}`} fill="none" stroke={CIZGI} strokeWidth={6} strokeLinecap="round" />;
    const [rx, ry] = b === 'buyuk' ? [40, 32] : [24, 20];
    return <ellipse cx={CX} cy={ny} rx={rx} ry={ry} fill={ton(ten, -0.1)} {...p} strokeWidth={6} />;
  };

  const sakalRenk = k.sakalRenk || sacRenk;
  const biyik = k.biyik || 'yok';
  const my = biyik !== 'yok' ? CY + 120 : CY + 110;

  const agiz = () => {
    if (agizAcik) {
      const gen = ifade === 'mutlu' ? 40 : 30;
      return (
        <g>
          <ellipse cx={CX} cy={my} rx={gen} ry={24} fill="#5a1a1a" stroke={CIZGI} strokeWidth={6} />
          <ellipse cx={CX} cy={my + 12} rx={gen * 0.6} ry={9} fill="#e86b6b" />
        </g>
      );
    }
    const s = {fill: 'none', stroke: CIZGI, strokeWidth: 7, strokeLinecap: 'round' as const};
    switch (ifade) {
      case 'mutlu':
        return <path d={`M ${CX - 42} ${my - 10} Q ${CX} ${my + 45} ${CX + 42} ${my - 10} Z`} fill="#5a1a1a" stroke={CIZGI} strokeWidth={6} strokeLinejoin="round" />;
      case 'uzgun':
      case 'korkmus':
        return <path d={`M ${CX - 28} ${my + 12} Q ${CX} ${my - 10} ${CX + 28} ${my + 12}`} {...s} />;
      case 'kizgin':
        return <path d={`M ${CX - 28} ${my + 6} L ${CX + 28} ${my + 6}`} {...s} strokeWidth={8} />;
      case 'saskin':
        return <ellipse cx={CX} cy={my + 4} rx={13} ry={17} fill="#5a1a1a" stroke={CIZGI} strokeWidth={6} />;
      case 'uykulu':
        return <path d={`M ${CX - 14} ${my + 4} Q ${CX} ${my + 10} ${CX + 14} ${my + 4}`} {...s} />;
      case 'supheli':
        return <path d={`M ${CX - 25} ${my + 6} Q ${CX + 5} ${my + 12} ${CX + 28} ${my - 6}`} {...s} />;
      default:
        return <path d={`M ${CX - 26} ${my} Q ${CX} ${my + 18} ${CX + 26} ${my}`} {...s} />;
    }
  };

  const biyikCiz = () => {
    if (biyik === 'yok') return null;
    const y = CY + 82;
    if (biyik === 'burma') {
      return (
        <path
          d={`M ${CX} ${y} Q ${CX - 35} ${y - 12} ${CX - 70} ${y + 6} Q ${CX - 95} ${y + 2} ${CX - 92} ${y - 20} Q ${CX - 80} ${y + 24} ${CX - 40} ${y + 22} Q ${CX - 15} ${y + 22} ${CX} ${y + 12} Q ${CX + 15} ${y + 22} ${CX + 40} ${y + 22} Q ${CX + 80} ${y + 24} ${CX + 92} ${y - 20} Q ${CX + 95} ${y + 2} ${CX + 70} ${y + 6} Q ${CX + 35} ${y - 12} ${CX} ${y} Z`}
          fill={sakalRenk}
          {...p}
          strokeWidth={5}
        />
      );
    }
    return <path d={`M ${CX - 62} ${y + 18} Q ${CX - 50} ${y - 14} ${CX} ${y - 4} Q ${CX + 50} ${y - 14} ${CX + 62} ${y + 18} Q ${CX} ${y + 8} ${CX - 62} ${y + 18} Z`} fill={sakalRenk} {...p} strokeWidth={5} />;
  };

  const sakalCiz = () => {
    const s = k.sakal || 'yok';
    if (s === 'sakal')
      return (
        <path
          d={`M ${CX - R + 12} ${CY + 20} Q ${CX - R + 20} ${CY + R + 60} ${CX} ${CY + R + 70} Q ${CX + R - 20} ${CY + R + 60} ${CX + R - 12} ${CY + 20} Q ${CX + 90} ${CY + 90} ${CX} ${CY + 80} Q ${CX - 90} ${CY + 90} ${CX - R + 12} ${CY + 20} Z`}
          fill={sakalRenk}
          {...p}
        />
      );
    if (s === 'keci') return <path d={`M ${CX - 30} ${CY + 145} Q ${CX} ${CY + 225} ${CX + 30} ${CY + 145} Z`} fill={sakalRenk} {...p} />;
    return null;
  };

  // ---- kafa şekli ----
  const kafaTip = k.kafa || 'yuvarlak';
  const kafa =
    kafaTip === 'oval' ? (
      <ellipse cx={CX} cy={CY + 5} rx={R - 18} ry={R + 15} fill={ten} {...p} />
    ) : kafaTip === 'kare' ? (
      <rect x={CX - R + 5} y={CY - R} width={(R - 5) * 2} height={R * 2 + 5} rx={85} fill={ten} {...p} />
    ) : (
      <circle cx={CX} cy={CY} r={R} fill={ten} {...p} />
    );

  const basortusu = sapka === 'basortusu';

  // ---- saç (arka) ----
  const sacArka = () => {
    if (basortusu) return null;
    if (sacStil === 'uzun') return <path d={`M ${CX - R - 20} ${CY} Q ${CX - R - 30} ${CY + 260} ${CX - R + 30} ${CY + 270} L ${CX + R - 30} ${CY + 270} Q ${CX + R + 30} ${CY + 260} ${CX + R + 20} ${CY} Z`} fill={sacRenk} {...p} />;
    if (sacStil === 'topuz') return <circle cx={CX} cy={CY - R - 15} r={58} fill={sacRenk} {...p} />;
    return null;
  };

  // ---- saç (ön) ----
  const sacOn = () => {
    if (basortusu || (sapka !== 'yok' && sapka !== 'tac' && sacStil !== 'uzun' && sacStil !== 'kel_yan')) {
      // şapka varken sadece yanlardan biraz saç
      if (basortusu || sacStil === 'kel') return null;
      return (
        <g>
          <path d={`M ${CX - R + 2} ${CY - 50} Q ${CX - R - 8} ${CY + 10} ${CX - R + 18} ${CY + 30} L ${CX - R + 30} ${CY - 60} Z`} fill={sacRenk} {...p} />
          <path d={`M ${CX + R - 2} ${CY - 50} Q ${CX + R + 8} ${CY + 10} ${CX + R - 18} ${CY + 30} L ${CX + R - 30} ${CY - 60} Z`} fill={sacRenk} {...p} />
        </g>
      );
    }
    const kapak = `M ${CX - R - 6} ${CY - 5} A ${R + 6} ${R + 6} 0 0 1 ${CX + R + 6} ${CY - 5}`;
    switch (sacStil) {
      case 'kel':
        return <ellipse cx={CX - 55} cy={CY - R + 45} rx={30} ry={14} fill="#fff" opacity={0.35} transform={`rotate(-25 ${CX - 55} ${CY - R + 45})`} />;
      case 'kel_yan':
        return (
          <g>
            <path d={`M ${CX - R - 8} ${CY - 40} Q ${CX - R - 30} ${CY + 10} ${CX - R + 5} ${CY + 40} Q ${CX - R + 25} ${CY - 10} ${CX - R + 20} ${CY - 60} Z`} fill={sacRenk} {...p} />
            <path d={`M ${CX + R + 8} ${CY - 40} Q ${CX + R + 30} ${CY + 10} ${CX + R - 5} ${CY + 40} Q ${CX + R - 25} ${CY - 10} ${CX + R - 20} ${CY - 60} Z`} fill={sacRenk} {...p} />
          </g>
        );
      case 'diken': {
        const n = 9;
        let d = `M ${CX - R - 6} ${CY - 5} `;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI + (Math.PI * i) / n;
          const a2 = Math.PI + (Math.PI * (i + 0.5)) / n;
          const x = CX + Math.cos(a) * (R + 6);
          const y = CY - 5 + Math.sin(a) * (R + 6);
          d += `L ${x} ${y} `;
          if (i < n) d += `L ${CX + Math.cos(a2) * (R + 55)} ${CY - 5 + Math.sin(a2) * (R + 55)} `;
        }
        d += `L ${CX + R - 10} ${CY - 50} L ${CX + 60} ${CY - 85} L ${CX + 10} ${CY - 70} L ${CX - 50} ${CY - 95} L ${CX - R + 10} ${CY - 50} Z`;
        return <path d={d} fill={sacRenk} {...p} />;
      }
      case 'kivircik': {
        const daireler = [];
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI + (Math.PI * i) / 10;
          daireler.push(<circle key={i} cx={CX + Math.cos(a) * (R - 5)} cy={CY - 20 + Math.sin(a) * (R - 5)} r={42} fill={sacRenk} {...p} />);
        }
        return <g>{daireler}</g>;
      }
      case 'yan':
        return <path d={`${kapak} Q ${CX + R - 20} ${CY - 90} ${CX + 40} ${CY - 110} Q ${CX - 60} ${CY - 70} ${CX - R + 5} ${CY - 20} Z`} fill={sacRenk} {...p} />;
      case 'uzun':
      case 'topuz':
      case 'kisa':
      default:
        return (
          <g>
            <path d={`${kapak} Q ${CX + R - 40} ${CY - 100} ${CX} ${CY - 105} Q ${CX - R + 40} ${CY - 100} ${CX - R - 6} ${CY - 5} Z`} fill={sacRenk} {...p} />
            {sacStil === 'uzun' && (
              <>
                <rect x={CX - R - 14} y={CY - 20} width={36} height={190} rx={18} fill={sacRenk} {...p} />
                <rect x={CX + R - 22} y={CY - 20} width={36} height={190} rx={18} fill={sacRenk} {...p} />
              </>
            )}
          </g>
        );
    }
  };

  const sapkaArka = () => {
    if (!basortusu) return null;
    return <path d={`M ${CX - R - 45} ${CY + 40} Q ${CX - R - 60} ${CY - R - 60} ${CX} ${CY - R - 55} Q ${CX + R + 60} ${CY - R - 60} ${CX + R + 45} ${CY + 40} Q ${CX + R + 60} ${CY + 230} ${CX + 120} ${CY + 250} L ${CX - 120} ${CY + 250} Q ${CX - R - 60} ${CY + 230} ${CX - R - 45} ${CY + 40} Z`} fill={sapkaRenk} {...p} />;
  };

  const sapkaOn = () => {
    const tepe = CY - R;
    switch (sapka) {
      case 'basortusu':
        return <path d={`M ${CX - R + 10} ${CY + 40} Q ${CX - R} ${tepe + 10} ${CX} ${tepe + 15} Q ${CX + R} ${tepe + 10} ${CX + R - 10} ${CY + 40}`} fill="none" stroke={ton(sapkaRenk, -0.15)} strokeWidth={26} strokeLinecap="round" />;
      case 'fotr':
        return (
          <g>
            <ellipse cx={CX} cy={tepe + 70} rx={R + 70} ry={38} fill={sapkaRenk} {...p} />
            <path d={`M ${CX - 120} ${tepe + 70} L ${CX - 110} ${tepe - 50} Q ${CX} ${tepe - 90} ${CX + 110} ${tepe - 50} L ${CX + 120} ${tepe + 70} Z`} fill={sapkaRenk} {...p} />
            <path d={`M ${CX - 118} ${tepe + 30} L ${CX + 118} ${tepe + 30} L ${CX + 120} ${tepe + 65} L ${CX - 120} ${tepe + 65} Z`} fill={ton(sapkaRenk, -0.4)} {...p} strokeWidth={4} />
          </g>
        );
      case 'tac':
        return (
          <g>
            <path d={`M ${CX - 115} ${tepe + 45} L ${CX - 125} ${tepe - 60} L ${CX - 65} ${tepe - 10} L ${CX} ${tepe - 85} L ${CX + 65} ${tepe - 10} L ${CX + 125} ${tepe - 60} L ${CX + 115} ${tepe + 45} Z`} fill={sapka === 'tac' && k.sapka?.renk ? k.sapka.renk : '#f5c518'} {...p} />
            <circle cx={CX} cy={tepe + 15} r={13} fill="#e63946" {...p} strokeWidth={4} />
            <circle cx={CX - 70} cy={tepe + 20} r={9} fill="#3a86ff" {...p} strokeWidth={4} />
            <circle cx={CX + 70} cy={tepe + 20} r={9} fill="#3a86ff" {...p} strokeWidth={4} />
          </g>
        );
      case 'kep':
        return (
          <g>
            <path d={`M ${CX - R + 5} ${tepe + 95} Q ${CX - R + 10} ${tepe - 25} ${CX} ${tepe - 25} Q ${CX + R - 10} ${tepe - 25} ${CX + R - 5} ${tepe + 95} Z`} fill={sapkaRenk} {...p} />
            <path d={`M ${CX - R + 20} ${tepe + 95} Q ${CX} ${tepe + 140} ${CX + R + 50} ${tepe + 100} L ${CX + R - 10} ${tepe + 80} Z`} fill={ton(sapkaRenk, -0.2)} {...p} />
            <circle cx={CX} cy={tepe - 22} r={10} fill={ton(sapkaRenk, -0.2)} {...p} strokeWidth={4} />
          </g>
        );
      case 'asci':
        return (
          <g>
            {[-80, -30, 30, 80].map((dx, i) => (
              <circle key={i} cx={CX + dx} cy={tepe - 60} r={60} fill={k.sapka?.renk || '#fff'} {...p} />
            ))}
            <circle cx={CX} cy={tepe - 100} r={60} fill={k.sapka?.renk || '#fff'} {...p} />
            <rect x={CX - 120} y={tepe - 40} width={240} height={95} rx={12} fill={k.sapka?.renk || '#fff'} {...p} />
          </g>
        );
      case 'fes':
        return (
          <g>
            <path d={`M ${CX - 95} ${tepe + 50} L ${CX - 70} ${tepe - 70} L ${CX + 70} ${tepe - 70} L ${CX + 95} ${tepe + 50} Z`} fill={k.sapka?.renk || '#b5179e'} {...p} />
            <path d={`M ${CX} ${tepe - 70} Q ${CX + 60} ${tepe - 60} ${CX + 75} ${tepe + 10}`} stroke="#222" strokeWidth={8} fill="none" />
          </g>
        );
      case 'bere':
        return (
          <g>
            <path d={`M ${CX - R - 5} ${tepe + 95} Q ${CX - R} ${tepe - 40} ${CX} ${tepe - 40} Q ${CX + R} ${tepe - 40} ${CX + R + 5} ${tepe + 95} Z`} fill={sapkaRenk} {...p} />
            <rect x={CX - R - 12} y={tepe + 70} width={(R + 12) * 2} height={45} rx={20} fill={ton(sapkaRenk, -0.15)} {...p} />
          </g>
        );
      case 'takke':
        return <path d={`M ${CX - 115} ${tepe + 50} Q ${CX - 110} ${tepe - 20} ${CX} ${tepe - 22} Q ${CX + 110} ${tepe - 20} ${CX + 115} ${tepe + 50} Z`} fill={k.sapka?.renk || '#f8f8f8'} {...p} />;
      default:
        return null;
    }
  };

  const gozlukCiz = () => {
    const g = k.gozluk || 'yok';
    if (g === 'yok') return null;
    const dolgu = g === 'gunes' ? '#1d1d1d' : 'none';
    const cer = {stroke: CIZGI, strokeWidth: 7, fill: dolgu};
    return (
      <g>
        {g === 'kare' || g === 'gunes' ? (
          <>
            <rect x={exL - 46} y={ey - 36} width={92} height={70} rx={14} {...cer} />
            <rect x={exR - 46} y={ey - 36} width={92} height={70} rx={14} {...cer} />
          </>
        ) : (
          <>
            <circle cx={exL} cy={ey} r={44} {...cer} />
            <circle cx={exR} cy={ey} r={44} {...cer} />
          </>
        )}
        <path d={`M ${exL + 44} ${ey - 5} Q ${CX} ${ey - 20} ${exR - 44} ${ey - 5}`} stroke={CIZGI} strokeWidth={7} fill="none" />
      </g>
    );
  };

  const kapusonArka =
    kiy.tip === 'kapusonlu' ? <ellipse cx={CX} cy={ust + 10} rx={w / 2 - 5} ry={55} fill={ton(kiy.renk, -0.12)} {...p} /> : null;

  return (
    <g>
      {sapkaArka()}
      {sacArka()}
      {bacaklar}
      <g transform={`translate(0 ${nefes * 0.5})`}>
        {kapusonArka}
        <rect x={CX - 32} y={CY + R - 30} width={64} height={ust - (CY + R - 30) + 30} fill={ten} {...p} />
        <path d={govdeYol} fill={kiy.renk} {...p} />
        {kiyafetDetay()}
        <Kol omuz={omuzSol} taraf={-1} ust={pz.sol[0]} alt={pz.sol[1]} kolRenk={kolRenk} ten={ten} kisaKol={kisaKol} />
        <Kol omuz={omuzSag} taraf={1} ust={pz.sag[0]} alt={sagAlt} kolRenk={kolRenk} ten={ten} kisaKol={kisaKol} />
        <EldeCiz nesne={elde} el={elSag} />
      </g>
      <g transform={`translate(0 ${nefes}) rotate(${basAci} ${CX} ${CY + R})`}>
        {!basortusu && (
          <>
            <circle cx={CX - R + 2} cy={CY + 15} r={34} fill={ten} {...p} />
            <circle cx={CX + R - 2} cy={CY + 15} r={34} fill={ten} {...p} />
          </>
        )}
        {kafa}
        {k.allik && (
          <>
            <circle cx={CX - 108} cy={CY + 62} r={27} fill="#ff7b7b" opacity={0.45} />
            <circle cx={CX + 108} cy={CY + 62} r={27} fill="#ff7b7b" opacity={0.45} />
          </>
        )}
        {sakalCiz()}
        {goz(exL, false)}
        {goz(exR, true)}
        {kas(exL, false)}
        {kas(exR, true)}
        {agiz()}
        {biyikCiz()}
        {burun()}
        {sacOn()}
        {gozlukCiz()}
        {sapkaOn()}
        {k.ekSvg ? <g dangerouslySetInnerHTML={{__html: k.ekSvg}} /> : null}
      </g>
    </g>
  );
};
