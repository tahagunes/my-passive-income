import React from 'react';
import {AbsoluteFill, Composition, useCurrentFrame} from 'remotion';
import type {Bolum, Ifade, Karakter, Poz} from './types';
import {BolumCiz} from './Bolum';
import {KarakterCiz} from './KarakterCiz';
import {metinTohum} from './renk';
import ornek from './ornek-bolum.json';

type HikayeProps = {bolum: Bolum};

const Hikaye: React.FC<HikayeProps> = ({bolum}) => <BolumCiz bolum={bolum} />;

type SayfaProps = {karakterler: Record<string, Karakter>; ifade?: Ifade; poz?: Poz};

// Karakter tasarımcısının önizleme sayfası: her karakteri ızgarada gösterir.
const KarakterSayfasi: React.FC<SayfaProps> = ({karakterler, ifade = 'normal', poz = 'normal'}) => {
  const frame = useCurrentFrame();
  const liste = Object.entries(karakterler).filter(([, k]) => !k.gorunmez);
  const sutun = Math.min(3, Math.max(1, liste.length));
  const satir = Math.ceil(liste.length / sutun);
  const hw = 1080 / sutun;
  const hh = 1920 / Math.max(satir, 2);
  const s = Math.min(hw / 520, (hh - 90) / 1060);
  return (
    <AbsoluteFill style={{background: '#efe6d6', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start'}}>
      {liste.map(([id, k]) => (
        <div key={id} style={{width: hw, height: hh, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end'}}>
          <svg viewBox="-20 -60 540 1080" width={540 * s} height={1080 * s} style={{overflow: 'visible'}}>
            <KarakterCiz k={k} ifade={ifade} poz={poz} elde="yok" agizAcik={false} konusuyor={false} frame={frame} tohum={metinTohum(id)} />
          </svg>
          <div style={{fontFamily: '"Segoe UI", Arial', fontWeight: 800, fontSize: 40, color: '#2a2320', padding: 10}}>
            {k.ad} <span style={{opacity: 0.5, fontSize: 28}}>({id})</span>
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <>
    <Composition
      id="Hikaye"
      component={Hikaye}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={300}
      defaultProps={{bolum: ornek as unknown as Bolum}}
      calculateMetadata={({props}) => ({
        durationInFrames: Math.max(1, Math.ceil(props.bolum.sure * (props.bolum.fps || 30))),
        fps: props.bolum.fps || 30,
      })}
    />
    <Composition
      id="Karakterler"
      component={KarakterSayfasi}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={1}
      defaultProps={{karakterler: (ornek as unknown as Bolum).karakterler, ifade: 'normal' as Ifade, poz: 'normal' as Poz}}
    />
  </>
);
