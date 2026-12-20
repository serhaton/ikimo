/**
 * Renkler. Uygulamanın kendi koyu zemini vardır; sistemin açık/koyu ayarını izlemez.
 * Her paket (tema) bir palettir: zemin, kart, metin ve üye renkleri.
 */
import type { ThemeId } from '@/core/types';

export const INK = '#141416';
export const PAPER = '#F4F2EC';

/** Klasik temada seçilebilen kart renkleri. */
export const CARD_COLORS = ['#F6D55C', '#9CCBF5', '#F7A8C4', '#C8F03C', '#FF5A36'] as const;
/** Üyelerin seçebildiği renkler (ad ve damga yarısı). */
export const MEMBER_COLORS = ['#F6D55C', '#9CCBF5', '#F7A8C4', '#C8F03C', '#FF5A36', '#B79CF5', '#3DE0C2', '#F4F2EC'] as const;

export interface Palette {
  id: ThemeId;
  /** Ekran zemini. */
  bg: string;
  /** Zemin üstündeki yüzey (satır, pencere). */
  surface: string;
  surfaceAlt: string;
  /** Zemin üstündeki metin. */
  ink: string;
  muted: string;
  line: string;
  /** Kartın rengi (klasikte kartın kendi rengi kullanılır). */
  card: string;
  /** Kart üstündeki metin. */
  onCard: string;
  /** Vurgu (düğme, işaretli bingo karesi). */
  primary: string;
  primaryShadow: string;
  onPrimary: string;
  /** Ortak kartta birinci ve ikinci üyenin yarım damga renkleri (tema belirliyorsa). */
  halves: readonly [string, string] | null;
  /** Damga dolgularında sırayla kullanılan renkler (yoksa zemin rengi: "delinmiş kâğıt"). */
  stampFills: readonly string[] | null;
  scrim: string;
  danger: string;
  /** Zemin açık mı (durum çubuğu için)? */
  light: boolean;
}

const base: Palette = {
  id: 'classic',
  bg: INK,
  surface: '#1F1F23',
  surfaceAlt: '#2A2A30',
  ink: PAPER,
  muted: '#A9A9B2',
  line: '#3A3A40',
  card: '#F6D55C',
  onCard: INK,
  primary: '#F6D55C',
  primaryShadow: '#B89A2E',
  onPrimary: INK,
  halves: null,
  stampFills: null,
  scrim: 'rgba(0,0,0,0.62)',
  danger: '#FF5A36',
  light: false,
};

export const palettes: Record<ThemeId, Palette> = {
  classic: base,
  goals: { ...base, id: 'goals', card: '#FF5A36', primary: '#C8F03C', primaryShadow: '#8FB01C' },
  newyear: {
    ...base,
    id: 'newyear',
    bg: '#0B1030',
    surface: '#141A45',
    surfaceAlt: '#1C2458',
    line: '#2B3577',
    muted: '#AEB6E8',
    card: '#2438D6',
    onCard: '#FFFFFF',
    primary: '#FFD23F',
    primaryShadow: '#B8921A',
    stampFills: ['#FFD23F', '#FF5C8A', '#3DE0C2'],
  },
  valentine: {
    ...base,
    id: 'valentine',
    bg: '#2A0914',
    surface: '#3A0F1E',
    surfaceAlt: '#4A1528',
    ink: '#FFE9EF',
    muted: '#E7B3C2',
    line: '#6B2A3F',
    card: '#FF8FB1',
    primary: '#FF8FB1',
    primaryShadow: '#C25A7C',
    halves: [INK, '#B5122F'],
  },
  ramadan: {
    ...base,
    id: 'ramadan',
    bg: '#062B25',
    surface: '#0A3A32',
    surfaceAlt: '#0E4A40',
    ink: '#FFF6DC',
    muted: '#B9D6C8',
    line: '#1C5A4D',
    card: '#0E7A63',
    onCard: '#FFF6DC',
    primary: '#F2C14E',
    primaryShadow: '#B38A26',
    stampFills: ['#F2C14E'],
  },
  easter: {
    ...base,
    id: 'easter',
    // Diğer temalar gibi koyu zemin (gece moru): açık krem zeminde durum çubuğu, soluk yazılar ve
    // başka ekranlardan gelen koyu kutular okunmuyordu. Kart mor, yazısı krem; pastel yumurtalar
    // kartın üstünde seçilir (3.0–5.3). Bütün yazılar WCAG AA üstünde (en düşük 7.9).
    bg: '#1C1236',
    surface: '#281A4A',
    surfaceAlt: '#33245C',
    ink: '#FFF3C4',
    muted: '#CDBFEC',
    line: '#46367A',
    card: '#5B3FA8',
    onCard: '#FFF3C4',
    primary: '#FFD23F',
    primaryShadow: '#B8921A',
    onPrimary: '#1C1236',
    stampFills: ['#FF7A59', '#FFD23F', '#6EDDB4', '#FF9EC4', '#5BB8F5'],
  },
};

/** Bir kartın paleti: klasik (ve hedefler dışı) temada kartın kendi rengi kullanılır. */
export function paletteFor(theme: ThemeId, cardColor?: string): Palette {
  const palette = palettes[theme];
  if (theme === 'classic' && cardColor) return { ...palette, card: cardColor, primary: cardColor, primaryShadow: shade(cardColor) };
  return palette;
}

/** Rengin koyusu (düğme kenarı için). */
export function shade(hex: string, amount = 0.28): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.round(((n >> shift) & 255) * (1 - amount)));
  return `#${[16, 8, 0].map((sft) => channel(sft).toString(16).padStart(2, '0')).join('')}`;
}

/** Renk üstünde okunacak metin rengi (açık renkte mürekkep, koyuda kâğıt). */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const luma = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luma > 0.55 ? INK : PAPER;
}
