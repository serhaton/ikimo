/**
 * Tek bir damga. Durumlar renk dışında da ayırt edilir:
 *  - dolu: zemin renginde dolu şekil (kâğıt delinmiş gibi);
 *  - boş: kesik çizgili çerçeve;
 *  - sıradaki: düz kalın çerçeve ve numara;
 *  - bekleyen (onay kartı): soluk dolgu ve kesik çerçeve;
 *  - yarım (ortak kart): sol yarı birinci üyenin, sağ yarı ikinci üyenin rengiyle dolar.
 */
import { memo } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { AppText } from '@/components/ui';
import type { StampShape } from '@/core/types';
import { fonts } from '@/theme';

/** Yarım kalp (40×36 görünüm kutusu): tasarımdaki yollar. */
export const HEART_LEFT = 'M20 34C6 24 2 16 2 10.5 2 5 6 2 11 2c4 0 7.5 2.5 9 6z';
export const HEART_RIGHT = 'M20 34c14-10 18-18 18-23.5C38 5 34 2 29 2c-4 0-7.5 2.5-9 6z';
/** Bütün kalbin dış çizgisi (ortada çizgi yok): içine numara yazılan damgada kullanılır. */
const HEART_WHOLE = 'M20 34C6 24 2 16 2 10.5 2 5 6 2 11 2c4 0 7.5 2.5 9 6 1.5-3.5 5-6 9-6 5 0 9 3 9 8.5 0 5.5-4 13.5-18 23.5z';

/** Şekiller 40×40 görünüm kutusunda (kalp 40×36, iki piksel aşağı kaydırılır). */
const SHAPES: Record<Exclude<StampShape, 'heart'>, string> = {
  hole: 'M20 4a16 16 0 100 32 16 16 0 000-32z',
  bolt: 'M23.5 2.5L7 22.5h9.5l-3 15L32 16.5h-9.5l1-14z',
  star: 'M20 2.5l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L20 29.6 9.1 35.7l2.4-12.1-9-8.4 12.2-1.5z',
  crescent: 'M27.5 3.5a16.5 16.5 0 109 27.5A13.5 13.5 0 0127.5 3.5z',
  egg: 'M20 3c7 0 13 10.5 13 19.5a13 13 0 01-26 0C7 13.5 13 3 20 3z',
};

export type StampState = 'empty' | 'next' | 'full' | 'pending';

/**
 * Numaranın şeklin içindeki yeri (boyutun kesri olarak kayma) ve yazı ölçeği. Hilalde orta nokta
 * iç kenarın üstüne düşer: numara hilalin kucağındaki boşluğa alınır.
 */
const LABEL: Record<StampShape, { dx: number; dy: number; scale: number }> = {
  hole: { dx: 0, dy: 0, scale: 0.34 },
  heart: { dx: 0, dy: -0.04, scale: 0.32 },
  egg: { dx: 0, dy: 0.05, scale: 0.32 },
  star: { dx: 0, dy: 0.03, scale: 0.32 },
  bolt: { dx: 0, dy: 0, scale: 0.38 },
  crescent: { dx: 0.17, dy: 0, scale: 0.3 },
};

export interface StampProps {
  shape: StampShape;
  size: number;
  state: StampState;
  /** Dolu damganın rengi (çoğunlukla ekranın zemin rengi). */
  fill: string;
  /** Çerçeve ve numara rengi (kart üstü metin). */
  ink: string;
  /** Sıradaki delikte yazan numara (1'den başlar). */
  number?: number;
  /** Numara boş delikte de yazsın (günleri sayan kartlar: Ramazan'ın 30 günü gibi). */
  numbered?: boolean;
  /** Kartın rengi: numaranın arkasına serilir ki şeklin çizgisi rakamın üstünden geçmesin. */
  paper?: string;
  /** Ortak kart: sol ve sağ yarı dolu mu? Verilirse damga iki yarım olarak çizilir. */
  halves?: readonly [boolean, boolean];
  halfColors?: readonly [string, string];
  /** Havuz kartı: dolduranın baş harfi. */
  initial?: string;
  /** Baş harfin rengi (kartın rengi). */
  initialColor?: string;
}

function Outline({ shape, ink, dashed, width, whole }: { shape: StampShape; ink: string; dashed: boolean; width: number; whole?: boolean }) {
  const common = { fill: 'none', stroke: ink, strokeWidth: width, strokeLinejoin: 'round' as const, strokeDasharray: dashed ? '3.2 3.2' : undefined, opacity: dashed ? 0.6 : 1 };
  // Kesik çizgi düz çizgiye dönerken yol yeniden kurulur: SVG katmanı kaldırılan `strokeDasharray`i sıfırlamıyor.
  const key = dashed ? 'dashed' : 'solid';
  if (shape === 'heart') {
    // Orta çizgi numaranın üstünden geçip onu okunmaz yapıyordu: numaralı damgada kalp tek parça çizilir.
    if (whole) {
      return (
        <G y={2} key={`${key}-whole`}>
          <Path d={HEART_WHOLE} {...common} />
        </G>
      );
    }
    return (
      <G y={2} key={key}>
        <Path d={HEART_LEFT} {...common} />
        <Path d={HEART_RIGHT} {...common} />
      </G>
    );
  }
  return <Path key={key} d={SHAPES[shape]} {...common} />;
}

function Fill({ shape, color, opacity = 1, half }: { shape: StampShape; color: string; opacity?: number; half?: 'left' | 'right' }) {
  if (shape === 'heart') {
    return (
      <G y={2}>
        {half !== 'right' ? <Path d={HEART_LEFT} fill={color} opacity={opacity} /> : null}
        {half !== 'left' ? <Path d={HEART_RIGHT} fill={color} opacity={opacity} /> : null}
      </G>
    );
  }
  return <Path d={SHAPES[shape]} fill={color} opacity={opacity} clipPath={half ? `url(#${half})` : undefined} />;
}

export const Stamp = memo(function Stamp({ shape, size, state, fill, ink, number, numbered: always = false, paper, halves, halfColors, initial, initialColor }: StampProps) {
  const reduced = useReducedMotion();
  const paired = !!halves;
  const filled = paired ? halves[0] || halves[1] : state === 'full' || state === 'pending';
  const colors = halfColors ?? [fill, fill];
  const showNumber = !filled && number !== undefined && (state === 'next' || (always && state === 'empty'));
  const label = showNumber ? String(number) : state === 'full' && initial ? initial : null;
  const numbered = showNumber;
  const at = LABEL[shape];
  const art = (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <ClipPath id="left">
          <Rect x={0} y={0} width={20} height={40} />
        </ClipPath>
        <ClipPath id="right">
          <Rect x={20} y={0} width={20} height={40} />
        </ClipPath>
      </Defs>
      {paired ? (
        <>
          {halves[0] ? <Fill shape={shape} color={colors[0]} half="left" /> : null}
          {halves[1] ? <Fill shape={shape} color={colors[1]} half="right" /> : null}
          {!(halves[0] && halves[1]) ? <Outline shape={shape} ink={ink} dashed={state !== 'next'} width={state === 'next' ? 2.6 : 1.6} whole={numbered} /> : null}
        </>
      ) : state === 'full' ? (
        <Fill shape={shape} color={fill} />
      ) : state === 'pending' ? (
        <>
          <Fill shape={shape} color={fill} opacity={0.32} />
          <Outline shape={shape} ink={ink} dashed width={1.6} />
        </>
      ) : (
        <Outline shape={shape} ink={ink} dashed={state === 'empty'} width={state === 'next' ? 2.6 : 1.6} whole={numbered} />
      )}
    </Svg>
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Delinme anı: dolan damga kısa bir büyümeyle gelir. "Hareketi azalt" açıkken animasyon takılmaz. */}
      {filled && !reduced ? (
        <Animated.View key={`${state}-${halves?.[0]}-${halves?.[1]}`} entering={ZoomIn.duration(160)}>
          {art}
        </Animated.View>
      ) : (
        art
      )}
      {label ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', transform: numbered ? [{ translateX: size * at.dx }, { translateY: size * at.dy }] : undefined }} pointerEvents="none">
          {/* Numaranın arkası kart rengindedir: şeklin çizgisi rakamın üstünden geçmez (şimşek, hilal, yıldız). */}
          <View style={{ backgroundColor: numbered ? paper : undefined, borderRadius: size * 0.12, paddingHorizontal: size * 0.03 }}>
            <AppText maxFontSizeMultiplier={1} color={state === 'full' ? (initialColor ?? ink) : ink} style={{ fontFamily: fonts.monoBold, fontSize: size * (numbered ? at.scale : 0.34), lineHeight: size * (numbered ? at.scale * 1.2 : 0.44), opacity: state === 'empty' ? 0.75 : 1 }}>
              {label}
            </AppText>
          </View>
        </View>
      ) : null}
    </View>
  );
});
