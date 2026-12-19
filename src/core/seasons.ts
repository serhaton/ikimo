/**
 * Paketlerin bölgeye, dile ve tarihe göre gösterimi (saf hesap).
 *
 * `seasons` tablosu (Supabase) asıl kaynaktır; buradaki gömülü yedek, tablo
 * okunamadığında ve girişsiz kullanımda geçerlidir. Bölgesine uymayan paket
 * listede görünmez; Ayarlar'daki "Tüm paketleri göster" hepsini açar.
 */
import type { ThemeId } from './types';

export interface Season {
  pack: ThemeId;
  /** ISO 3166-1 alfa-2 bölge kodları; '*' her yer. */
  regions: readonly string[];
  /** Öne çıkma penceresi (YYYY-AA-GG, iki uç dahil). */
  featureFrom: string;
  featureTo: string;
  /** İftar sayacının uzaktan kapatıldığı ülkeler (yalnızca Ramazan satırında anlamlı). */
  iftarDisabledIn: readonly string[];
}

export const RAMADAN_REGIONS = [
  'TR', 'AZ', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'YE', 'JO', 'LB', 'SY', 'IQ', 'IR', 'PS', 'EG', 'LY', 'TN', 'DZ', 'MA', 'SD',
  'ID', 'MY', 'BN', 'PK', 'BD', 'AF', 'KZ', 'UZ', 'TM', 'KG', 'TJ', 'BA', 'AL', 'XK', 'MV', 'SN', 'ML', 'NE', 'NG', 'SO',
] as const;

export const EASTER_REGIONS = [
  'US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE', 'GB', 'IE', 'DE', 'FR', 'IT', 'ES', 'PT', 'NL', 'BE', 'LU', 'AT', 'CH', 'DK', 'SE',
  'NO', 'FI', 'IS', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'GR', 'CY', 'HR', 'SI', 'RS', 'EE', 'LV', 'LT', 'UA', 'AU', 'NZ', 'ZA', 'PH',
] as const;

/** 2027 pencereleri (supabase/migrations ile aynı). Ramazan'ın beklenen başlangıcı 8 Şubat 2027; bayram 10–12 Mart 2027. Paskalya 28 Mart 2027. */
export const EMBEDDED_SEASONS: readonly Season[] = [
  { pack: 'newyear', regions: ['*'], featureFrom: '2026-12-01', featureTo: '2027-01-15', iftarDisabledIn: [] },
  { pack: 'valentine', regions: ['*'], featureFrom: '2027-01-15', featureTo: '2027-02-14', iftarDisabledIn: [] },
  { pack: 'ramadan', regions: RAMADAN_REGIONS, featureFrom: '2027-01-25', featureTo: '2027-03-12', iftarDisabledIn: [] },
  { pack: 'easter', regions: EASTER_REGIONS, featureFrom: '2027-03-01', featureTo: '2027-03-28', iftarDisabledIn: [] },
  { pack: 'newyear', regions: ['*'], featureFrom: '2027-12-01', featureTo: '2028-01-15', iftarDisabledIn: [] },
];

/** Ramazan 2027: ilk oruç günü ve gün sayısı (hilale göre bir gün oynayabilir; `seasons` tablosundan güncellenir). */
export const RAMADAN_2027 = { firstDay: '2027-02-08', days: 30 } as const;

/** Paskalya 2027 (28 Mart): "14 yumurta" kartı 14 gün önce başlar. */
export const EASTER_2027 = { firstDay: '2027-03-15', days: 14 } as const;

export interface Locale {
  /** Cihazın bölgesi (ör. 'TR'); bilinmiyorsa null. */
  region: string | null;
  /** Cihazın dili (ör. 'tr'). */
  language: string;
}

const PACK_ORDER: readonly ThemeId[] = ['classic', 'goals', 'newyear', 'valentine', 'ramadan', 'easter'];

/** Paket bu bölgede (ya da dilde) listelenir mi? */
export function packMatchesLocale(pack: ThemeId, locale: Locale): boolean {
  const region = locale.region?.toUpperCase() ?? null;
  if (pack === 'ramadan') return locale.language === 'tr' || (region !== null && (RAMADAN_REGIONS as readonly string[]).includes(region));
  if (pack === 'easter') return region !== null && (EASTER_REGIONS as readonly string[]).includes(region);
  return true;
}

/** Paketler sekmesinde görünen paketler (sıralı). */
export function visiblePacks(locale: Locale, showAll: boolean): ThemeId[] {
  return PACK_ORDER.filter((pack) => showAll || packMatchesLocale(pack, locale));
}

function seasonMatches(season: Season, locale: Locale, today: string): boolean {
  if (today < season.featureFrom || today > season.featureTo) return false;
  if (season.regions.includes('*')) return true;
  return packMatchesLocale(season.pack, locale);
}

/**
 * Bugün öne çıkan paket. Pencereler çakışırsa bitişi en yakın olan (en güncel
 * sezon) kazanır; bölgeye özel sezon genel sezonun önüne geçer.
 */
export function featuredPack(seasons: readonly Season[], locale: Locale, today: string): ThemeId | null {
  const matches = seasons.filter((s) => seasonMatches(s, locale, today));
  if (matches.length === 0) return null;
  matches.sort((a, b) => Number(a.regions.includes('*')) - Number(b.regions.includes('*')) || a.featureTo.localeCompare(b.featureTo));
  return matches[0]?.pack ?? null;
}

/**
 * 14 Şubat dönemi: 1 Kasım – 14 Şubat (iki uç dahil). Bu aralıkta çiftlere önerilen kart
 * "14 Şubat'a 14 şey" olur ve ana ekranda öne çıkar; paketlerin `seasons` tablosundaki öne
 * çıkma penceresinden bağımsızdır.
 */
export function valentineSeason(today: string): boolean {
  const monthDay = today.slice(5);
  return monthDay >= '11-01' || monthDay <= '02-14';
}

/** Sıradaki 14 Şubat (bugün dahil). */
export function valentineDay(today: string): string {
  const year = Number(today.slice(0, 4));
  return today.slice(5) <= '02-14' ? `${year}-02-14` : `${year + 1}-02-14`;
}

/** Bugünden hedef güne kalan gün sayısı (YYYY-AA-GG; geçmişse 0). */
export function daysUntil(today: string, target: string): number {
  const at = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1);
  };
  return Math.max(0, Math.round((at(target) - at(today)) / 86_400_000));
}

/** İftar sayacı bu ülkede uzaktan kapatılmış mı? */
export function iftarDisabledFor(seasons: readonly Season[], country: string | null): boolean {
  if (!country) return false;
  const code = country.toUpperCase();
  return seasons.some((s) => s.pack === 'ramadan' && (s.iftarDisabledIn.includes(code) || s.iftarDisabledIn.includes('*')));
}
