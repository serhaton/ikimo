/** Renk dışındaki tasarım belirteçleri: yazı, boşluk, köşe, süre. */
import { Platform, type TextStyle } from 'react-native';

import { s } from './device';

/**
 * İki aile: başlık ve gövde Bricolage Grotesque (500, 700, 800); etiket, sayaç ve kodlar
 * DM Mono (400, 500). Dosyalar derlemeye gömülüdür (app.json → expo-font). iOS'ta aile adı
 * dosyanın PostScript adıdır, Android'de dosyanın adı.
 */
export const fonts =
  Platform.OS === 'android'
    ? ({
        black: 'BricolageGrotesque_800ExtraBold',
        bold: 'BricolageGrotesque_700Bold',
        body: 'BricolageGrotesque_500Medium',
        mono: 'DMMono_400Regular',
        monoBold: 'DMMono_500Medium',
      } as const)
    : ({
        black: 'BricolageGrotesque-ExtraBold',
        bold: 'BricolageGrotesque-Bold',
        body: 'BricolageGrotesque-Medium',
        mono: 'DMMono-Regular',
        monoBold: 'DMMono-Medium',
      } as const);

export const typography = {
  display: { fontFamily: fonts.black, fontSize: s(40), lineHeight: s(44) },
  title: { fontFamily: fonts.black, fontSize: s(28), lineHeight: s(33) },
  heading: { fontFamily: fonts.bold, fontSize: s(21), lineHeight: s(27) },
  button: { fontFamily: fonts.black, fontSize: s(18), lineHeight: s(24) },
  body: { fontFamily: fonts.body, fontSize: s(16), lineHeight: s(23) },
  bodyBold: { fontFamily: fonts.bold, fontSize: s(16), lineHeight: s(23) },
  label: { fontFamily: fonts.monoBold, fontSize: s(12), lineHeight: s(16), letterSpacing: 1.2 },
  mono: { fontFamily: fonts.mono, fontSize: s(14), lineHeight: s(19) },
  counter: { fontFamily: fonts.monoBold, fontSize: s(17), lineHeight: s(22) },
  caption: { fontFamily: fonts.body, fontSize: s(13), lineHeight: s(18) },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** 8 pt ızgara. */
export const spacing = { xs: s(4), sm: s(8), md: s(16), lg: s(24), xl: s(32), xxl: s(48) } as const;

/** Kartın köşe yarıçapı 22. */
export const radius = { sm: s(10), md: s(14), card: s(22), lg: s(26), pill: 999 } as const;

/** Dokunma hedefi: en az 44 pt. */
export const HIT = s(48);

export const motion = { fast: 120, base: 220, slow: 420 } as const;

/** Tablette içerik bu genişlikle sınırlanır ve ortalanır. */
export const MAX_CONTENT_WIDTH = s(560);
