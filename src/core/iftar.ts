/**
 * İftar vakti (saf hesap). İnsanlar bu saate bakarak oruç açabilir:
 * YANLIŞ BİR SAAT GÖSTERMEKTENSE HİÇ GÖSTERMEMEK GEREKİR.
 *
 * Cihazda hesap `adhan` kütüphanesiyle yapılır (batoulapps/adhan-js; yöntem tablosu
 * kütüphanenin kendi `CalculationMethod` tablosudur). Ülkeye göre o ülkenin
 * yaygın kurumunun yöntemi seçilir; akşam vakti güneşin batışıdır ve yöntemden
 * yönteme yalnızca ihtiyat dakikaları değişir (Türkiye: +7, Diyanet temkini).
 *
 * Konum da şehir de yoksa, ülkede sayaç uzaktan kapatıldıysa ya da enlem hesabı
 * güvenilmez kılıyorsa sonuç `hidden` olur ve ekranda saat gösterilmez.
 */
import { CalculationMethod, Coordinates, PrayerTimes, Rounding, type CalculationParameters } from 'adhan';

import { addDays, toDayKey } from './weekly';

export const METHOD_IDS = [
  'Turkey',
  'MuslimWorldLeague',
  'Egyptian',
  'Karachi',
  'UmmAlQura',
  'Dubai',
  'Qatar',
  'Kuwait',
  'MoonsightingCommittee',
  'NorthAmerica',
  'Singapore',
  'Tehran',
] as const;
export type MethodId = (typeof METHOD_IDS)[number];

/** Ülke → o ülkede yaygın kurumun yöntemi. Listede olmayan ülkeler Dünya İslam Birliği yöntemini kullanır. */
export const COUNTRY_METHOD: Readonly<Record<string, MethodId>> = {
  TR: 'Turkey', AZ: 'Turkey', XK: 'Turkey', BA: 'Turkey', AL: 'Turkey', MK: 'Turkey',
  SA: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura', YE: 'UmmAlQura',
  AE: 'Dubai',
  QA: 'Qatar',
  KW: 'Kuwait',
  EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SY: 'Egyptian', LB: 'Egyptian', IQ: 'Egyptian', JO: 'Egyptian', PS: 'Egyptian',
  PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi',
  ID: 'Singapore', MY: 'Singapore', SG: 'Singapore', BN: 'Singapore',
  IR: 'Tehran',
  US: 'NorthAmerica', CA: 'NorthAmerica',
  GB: 'MoonsightingCommittee', IE: 'MoonsightingCommittee',
};

export const DEFAULT_METHOD: MethodId = 'MuslimWorldLeague';

export function defaultMethodFor(country: string | null): MethodId {
  return (country && COUNTRY_METHOD[country.toUpperCase()]) || DEFAULT_METHOD;
}

/** Bu enlemin ötesinde ya da gün bu sınırların dışındaysa hesap güvenilmez sayılır (yerel fetvalar farklı uygular). */
export const RELIABILITY = { maxLatitude: 62, minDaylightHours: 3, maxDaylightHours: 20 } as const;

/** Kullanıcının dakika düzeltmesi bu aralıkla sınırlıdır. */
export const ADJUST_RANGE = { min: -10, max: 10 } as const;

/** Bu kadar yer değiştirince vakitler yeniden hesaplanır (km). */
export const RELOCATE_KM = 25;

export interface Place {
  /** Ekranda ve widget'ta görünen ad (ör. "Kadıköy"). */
  name: string;
  latitude: number;
  longitude: number;
  /** ISO ülke kodu; bilinmiyorsa null. */
  country: string | null;
  /** IANA saat dilimi (ör. "Europe/Istanbul"). */
  timeZone: string;
  /** Konum nereden geldi? */
  origin: 'device' | 'manual';
}

export type IftarSource = { kind: 'official'; provider: 'Diyanet' } | { kind: 'calculated'; method: MethodId };

export type HiddenReason = 'noLocation' | 'highLatitude' | 'disabledInCountry' | 'notEnabled';

export type IftarResult =
  | { status: 'hidden'; reason: HiddenReason }
  | {
      status: 'ok';
      /** İftar anı. */
      at: Date;
      /** İftarın ait olduğu gün (konumun takvimine göre). */
      dayKey: string;
      source: IftarSource;
      place: Place;
    };

export interface IftarSettings {
  enabled: boolean;
  /** null: ülkeye göre otomatik. */
  method: MethodId | null;
  adjustMinutes: number;
}

export const DEFAULT_IFTAR_SETTINGS: IftarSettings = { enabled: false, method: null, adjustMinutes: 0 };

export function clampAdjust(minutes: number): number {
  return Math.max(ADJUST_RANGE.min, Math.min(ADJUST_RANGE.max, Math.round(minutes)));
}

/** Bir anın, verilen saat dilimindeki takvim günü (YYYY-AA-GG). */
export function dayKeyIn(timeZone: string, instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return toDayKey(get('year'), get('month'), get('day'));
}

/** Bir anın, verilen saat dilimindeki saati ("17:42"). */
export function clockIn(timeZone: string, instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('hour')}:${get('minute')}`;
}

function paramsFor(method: MethodId, adjustMinutes: number): CalculationParameters {
  const params = CalculationMethod[method]();
  // İftar için yukarı yuvarlanır: gösterilen dakika hesaplanan andan önce olamaz.
  params.rounding = Rounding.Up;
  params.adjustments.maghrib = clampAdjust(adjustMinutes);
  return params;
}

/** Takvim gününü kütüphanenin beklediği biçime çevirir (yalnızca yıl/ay/gün okunur). */
function calendarDate(dayKey: string): Date {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12, 0, 0);
}

/** Bu yerde, bu gün hesap güvenilir mi? */
export function isReliable(place: Pick<Place, 'latitude' | 'longitude'>, dayKey: string): boolean {
  if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return false;
  if (Math.abs(place.latitude) > RELIABILITY.maxLatitude) return false;
  const times = new PrayerTimes(new Coordinates(place.latitude, place.longitude), calendarDate(dayKey), CalculationMethod.MuslimWorldLeague());
  const sunrise = times.sunrise.getTime();
  const sunset = times.sunset.getTime();
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) return false;
  const hours = (sunset - sunrise) / 3_600_000;
  return hours >= RELIABILITY.minDaylightHours && hours <= RELIABILITY.maxDaylightHours;
}

/** Verilen günün akşam (iftar) vakti; güvenilmezse null. */
export function maghribOn(place: Pick<Place, 'latitude' | 'longitude'>, dayKey: string, method: MethodId, adjustMinutes = 0): Date | null {
  if (!isReliable(place, dayKey)) return null;
  const times = new PrayerTimes(new Coordinates(place.latitude, place.longitude), calendarDate(dayKey), paramsFor(method, adjustMinutes));
  return Number.isFinite(times.maghrib.getTime()) ? times.maghrib : null;
}

/** İmsak (sahurun bittiği an); güvenilmezse null. Yalnızca bilgi satırı için. */
export function fajrOn(place: Pick<Place, 'latitude' | 'longitude'>, dayKey: string, method: MethodId): Date | null {
  if (!isReliable(place, dayKey)) return null;
  const times = new PrayerTimes(new Coordinates(place.latitude, place.longitude), calendarDate(dayKey), CalculationMethod[method]());
  return Number.isFinite(times.fajr.getTime()) ? times.fajr : null;
}

export interface IftarInput {
  settings: IftarSettings;
  place: Place | null;
  now: Date;
  /** Ülkede sayaç uzaktan kapatıldı mı (`seasons` tablosu)? */
  disabledInCountry: boolean;
  /** Resmî kaynaktan gelen vakitler: gün → iftar anı (ms). Varsa hesabın önüne geçer. */
  official?: Readonly<Record<string, number>> | null;
}

/**
 * Sıradaki iftar. Bugünün iftarı geçtiyse yarınınki döner. Resmî kaynak o gün
 * için tanımlıysa o kullanılır; değilse cihazda hesaplanır.
 */
export function nextIftar(input: IftarInput): IftarResult {
  const { settings, place, now } = input;
  if (!settings.enabled) return { status: 'hidden', reason: 'notEnabled' };
  if (!place) return { status: 'hidden', reason: 'noLocation' };
  if (input.disabledInCountry) return { status: 'hidden', reason: 'disabledInCountry' };

  const method = settings.method ?? defaultMethodFor(place.country);
  const today = dayKeyIn(place.timeZone, now);
  for (const dayKey of [today, addDays(today, 1)]) {
    const officialAt = input.official?.[dayKey];
    if (typeof officialAt === 'number') {
      const at = new Date(officialAt + clampAdjust(settings.adjustMinutes) * 60_000);
      if (at.getTime() > now.getTime()) return { status: 'ok', at, dayKey, source: { kind: 'official', provider: 'Diyanet' }, place };
      continue;
    }
    const at = maghribOn(place, dayKey, method, settings.adjustMinutes);
    if (!at) return { status: 'hidden', reason: 'highLatitude' };
    if (at.getTime() > now.getTime()) return { status: 'ok', at, dayKey, source: { kind: 'calculated', method }, place };
  }
  return { status: 'hidden', reason: 'highLatitude' };
}

/** Ramazan'ın kalan günlerinin iftar vakitleri (widget için paylaşılan alana yazılır). */
export function iftarSchedule(place: Place, firstDay: string, days: number, settings: IftarSettings, now: Date, official?: Readonly<Record<string, number>> | null): { dayKey: string; at: number }[] {
  const method = settings.method ?? defaultMethodFor(place.country);
  const today = dayKeyIn(place.timeZone, now);
  const out: { dayKey: string; at: number }[] = [];
  for (let i = 0; i < days; i++) {
    const dayKey = addDays(firstDay, i);
    if (dayKey < today) continue;
    const officialAt = official?.[dayKey];
    const at = typeof officialAt === 'number' ? new Date(officialAt + clampAdjust(settings.adjustMinutes) * 60_000) : maghribOn(place, dayKey, method, settings.adjustMinutes);
    if (!at) return [];
    out.push({ dayKey, at: at.getTime() });
  }
  return out;
}

/** İki nokta arasındaki uzaklık (km, haversine). */
export function distanceKm(a: Pick<Place, 'latitude' | 'longitude'>, b: Pick<Place, 'latitude' | 'longitude'>): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Kullanıcı belirgin biçimde yer değiştirdi mi (yaklaşık 25 km)? */
export function movedSignificantly(from: Pick<Place, 'latitude' | 'longitude'> | null, to: Pick<Place, 'latitude' | 'longitude'>): boolean {
  return !from || distanceKm(from, to) >= RELOCATE_KM;
}

/** Sayaç metni için kalan süre: saat ve dakika (yukarı yuvarlanır; "0 dk" iftardan önce görünmez). */
export function remaining(at: Date, now: Date): { hours: number; minutes: number } {
  const totalMinutes = Math.max(0, Math.ceil((at.getTime() - now.getTime()) / 60_000));
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

/** Ramazan'ın kaçıncı günü (1'den başlar); dışındaysa null. */
export function ramadanDay(firstDay: string, days: number, dayKey: string): number | null {
  for (let i = 0; i < days; i++) if (addDays(firstDay, i) === dayKey) return i + 1;
  return null;
}
