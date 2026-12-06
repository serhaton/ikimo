/** Çizgi simgeler (kendi SVG'lerimiz; simge yazı tipi ya da paket yok). 24×24 tuval. */
import Svg, { Path } from 'react-native-svg';

import { s } from '@/theme';

const GLYPHS = {
  back: ['M15 5l-7 7 7 7'],
  close: ['M6 6l12 12M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  chevron: ['M9 5l7 7-7 7'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  undo: ['M9 7L4.5 11.5 9 16', 'M5 11.5h8.5a5.5 5.5 0 010 11H11'],
  settings: ['M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1', 'M15 5v4M9 10v4M17 15v4'],
  lock: ['M6.5 11h11v8.5h-11z', 'M8.5 11V8.5a3.5 3.5 0 017 0V11'],
  share: ['M12 15V4.5M8 8l4-4 4 4', 'M5.5 13v6.5h13V13'],
  calendar: ['M4.5 6.5h15v13h-15z', 'M4.5 10.5h15M8.5 4v4M15.5 4v4'],
  play: ['M8 5.5v13l11-6.5-11-6.5z'],
  bolt: ['M13.5 3.5L6 13.5h5l-1 7 7.5-10h-5l1-7z'],
  clock: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M12 7.5V12l3 2'],
  eye: ['M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z', 'M12 9a3 3 0 100 6 3 3 0 000-6z'],
  heart: ['M12 19.5s-7.5-4.5-7.5-10a4 4 0 017.5-2 4 4 0 017.5 2c0 5.5-7.5 10-7.5 10z'],
  info: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M12 11v5.5M12 7.5v.5'],
  shield: ['M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-2.5z'],
  mail: ['M3.5 6.5h17v11h-17z', 'M3.5 7l8.5 6.5L20.5 7'],
  trash: ['M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7'],
  doc: ['M6.5 3.5h8l3 3v14h-11v-17z', 'M9.5 11h5M9.5 14.5h5'],
  cart: ['M3.5 5h2.5l2 10h9.5l1.5-7H7', 'M9.5 19a1 1 0 100 .01M16.5 19a1 1 0 100 .01'],
  person: ['M12 12a4 4 0 100-8 4 4 0 000 8z', 'M4.5 20a7.5 7.5 0 0115 0'],
  people: ['M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z', 'M2.5 19.5a6.5 6.5 0 0113 0', 'M16 4.5a3.5 3.5 0 010 7M18 14a6.5 6.5 0 013.5 5.5'],
  bell: ['M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15l1.5-2z', 'M10 20.5a2 2 0 004 0'],
  pin: ['M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5l-1-6z', 'M12 13v7.5'],
  edit: ['M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5l-4.5 1z', 'M14 6.5l3.5 3.5'],
  globe: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z'],
  location: ['M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z', 'M12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z'],
  grid: ['M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z'],
  gift: ['M4.5 10h15v10h-15z', 'M3.5 6.5h17V10h-17zM12 6.5v13.5', 'M12 6.5c-1-3-5-3.5-5-1s3 1.5 5 1zM12 6.5c1-3 5-3.5 5-1s-3 1.5-5 1z'],
  key: ['M14.5 9.5a4.5 4.5 0 11-4.3 5.8L4.5 15.5v-3h3v-2h2.4a4.5 4.5 0 014.6-1z', 'M16 13.5v.01'],
  moon: ['M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z'],
  out: ['M14 4.5h5.5v15H14', 'M4 12h10.5M10.5 8l4 4-4 4'],
  flag: ['M5.5 20.5v-16', 'M5.5 5h12l-2.5 4 2.5 4h-12'],
  crown: ['M4 8.5l4 4 4-7 4 7 4-4-1.5 10h-13L4 8.5z'],
  widget: ['M4.5 4.5h15v15h-15z', 'M4.5 12h15M12 4.5V12'],
} as const;

export type IconName = keyof typeof GLYPHS | 'star';

const STAR = 'M12 2.8l2.75 5.9 6.45.8-4.75 4.45 1.25 6.4L12 17.15l-5.7 3.2 1.25-6.4L2.8 9.5l6.45-.8L12 2.8z';

export function Icon({ name, size = 24, color, filled = false, weight = 2.2 }: { name: IconName; size?: number; color: string; filled?: boolean; weight?: number }) {
  const px = s(size);
  if (name === 'star') {
    return (
      <Svg width={px} height={px} viewBox="0 0 24 24">
        <Path d={STAR} fill={color} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={px} height={px} viewBox="0 0 24 24">
      {GLYPHS[name].map((d, index) => (
        <Path key={index} d={d} fill={filled ? color : 'none'} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
