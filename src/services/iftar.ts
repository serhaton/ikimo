/**
 * İftar sayacı (Ramazan paketi). İnsanlar bu saate bakarak oruç açabilir: yanlış bir saat
 * göstermektense hiç göstermemek gerekir. Hesabın kendisi core/iftar.ts içindedir (saf, testli);
 * burada yalnızca konum, resmî kaynak sorgusu ve ekrana verilecek sonuç vardır.
 *
 *  - Sayaç yalnızca kullanıcı "iftar sayacını aç" dediğinde devreye girer; konum izni o anda,
 *    yalnızca "uygulamayı kullanırken" ve yaklaşık konum olarak istenir.
 *  - İzin verilmezse kullanıcı listeden il ve ilçe (yurt dışında şehir) seçer. Konum da şehir de
 *    yoksa sayaç gösterilmez.
 *  - Resmî kaynak (Türkiye: Diyanet) tanımlıysa o kullanılır; değilse cihazda hesaplanır.
 *    Resmî vakit hesapla 15 dakikadan fazla ayrışırsa bir şey bozuktur: sayaç gizlenir.
 *  - Konum uygulamadan dışarı yalnızca resmî kaynak sorgusu için, il ve ilçe adı olarak çıkar.
 */
import { useEffect, useMemo, useState } from 'react';

import { defaultMethodFor, maghribOn, movedSignificantly, nextIftar, type IftarResult, type MethodId, type Place } from '@/core/iftar';
import { iftarDisabledFor } from '@/core/seasons';
import type { City } from '@/data/cities';
import places from '@/data/tr-places.json';
import { readJson, writeJson } from '@/services/storage';
import { useSettings } from '@/store/settings';

import { deviceTimeZone, seasonsData } from './account';
import { remoteAvailable, supabase } from './supabase';

type Location = typeof import('expo-location');
function location(): Location | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-location') as Location;
  } catch {
    return null;
  }
}

export interface Province {
  id: number;
  name: string;
  lat: number;
  lon: number;
  districts: string[];
}
export const PROVINCES = places as Province[];

/** Resmî kaynak sorgusu için: Türkiye'deki il ve ilçe adı. */
interface TrDistrict {
  province: string;
  district: string;
}
const TR_KEY = 'iftar.tr';
const OFFICIAL_KEY = 'iftar.official';
interface OfficialCache {
  key: string;
  /** gün → iftar anı (ms) */
  times: Record<string, number>;
  /** Hesapla tutarsız çıktı: sayaç gizlenir. */
  mismatch: boolean;
}

/** Yaklaşık konum yeterli: iki ondalık (yaklaşık 1 km). */
const round = (value: number) => Math.round(value * 100) / 100;

function setPlace(place: Place | null, tr: TrDistrict | null): void {
  useSettings.getState().set({ place });
  writeJson(TR_KEY, tr);
  if (place) void refreshOfficial(place);
}

/**
 * Cihazın konumundan yer. İzin penceresi burada açılır (kullanıcı sayacı açtığında).
 *  - 'denied': izin verilmedi → kullanıcı listeden seçer.
 *  - 'failed': konum alınamadı.
 */
export async function locate(ask: boolean): Promise<Place | 'denied' | 'failed'> {
  const lib = location();
  if (!lib) return 'failed';
  try {
    const permission = ask ? await lib.requestForegroundPermissionsAsync() : await lib.getForegroundPermissionsAsync();
    if (!permission.granted) return 'denied';
    const position = (await lib.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ?? (await lib.getCurrentPositionAsync({ accuracy: lib.Accuracy.Low }));
    const latitude = round(position.coords.latitude);
    const longitude = round(position.coords.longitude);
    const [address] = await lib.reverseGeocodeAsync({ latitude, longitude }).catch(() => []);
    const name = address?.district ?? address?.subregion ?? address?.city ?? address?.region ?? `${latitude.toFixed(1)}, ${longitude.toFixed(1)}`;
    const place: Place = { name, latitude, longitude, country: address?.isoCountryCode ?? null, timeZone: deviceTimeZone(), origin: 'device' };
    const province = address?.region ?? address?.city;
    const district = address?.subregion ?? address?.district ?? address?.city;
    setPlace(place, place.country === 'TR' && province && district ? { province, district } : null);
    return place;
  } catch {
    return 'failed';
  }
}

/** Türkiye'de elle seçim: ilçenin koordinatı cihazda adından bulunur; bulunamazsa null (sayaç gösterilmez). */
export async function chooseDistrict(province: Province, district: string): Promise<Place | null> {
  const lib = location();
  let latitude = province.lat;
  let longitude = province.lon;
  const central = district === 'Merkez' || district === province.name;
  if (!central) {
    try {
      const [hit] = (await lib?.geocodeAsync(`${district}, ${province.name}, Türkiye`)) ?? [];
      if (!hit) return null;
      // İl merkezinden 250 km'den uzak bir sonuç yanlış eşleşmedir.
      if (Math.abs(hit.latitude - province.lat) > 2.3 || Math.abs(hit.longitude - province.lon) > 3) return null;
      latitude = round(hit.latitude);
      longitude = round(hit.longitude);
    } catch {
      return null;
    }
  }
  const place: Place = { name: central ? province.name : district, latitude, longitude, country: 'TR', timeZone: 'Europe/Istanbul', origin: 'manual' };
  setPlace(place, { province: province.name, district: central ? province.name : district });
  return place;
}

export function chooseCity(city: City): Place {
  const place: Place = { name: city.name, latitude: city.latitude, longitude: city.longitude, country: city.country, timeZone: city.timeZone, origin: 'manual' };
  setPlace(place, null);
  return place;
}

export function clearPlace(): void {
  setPlace(null, null);
}

/**
 * Uygulama öne gelince: sayaç açıksa ve yer cihaz konumundan geldiyse, belirgin biçimde yer
 * değiştirilmiş mi (yaklaşık 25 km) diye bakılır ve gerekirse vakitler yeniden hesaplanır.
 * İzin penceresi açmaz.
 */
export async function refreshPlace(): Promise<void> {
  const { iftar, place } = useSettings.getState();
  if (!iftar.enabled || !place || place.origin !== 'device') return;
  const lib = location();
  if (!lib) return;
  try {
    if (!(await lib.getForegroundPermissionsAsync()).granted) return;
    const position = await lib.getCurrentPositionAsync({ accuracy: lib.Accuracy.Low });
    if (movedSignificantly(place, { latitude: position.coords.latitude, longitude: position.coords.longitude })) await locate(false);
  } catch {
    // Konum alınamadı: eski yer ve adı ekranda yazmaya devam eder.
  }
}

/** Resmî vakitler (Türkiye). Sunucu fonksiyonu tanımlı değilse ya da yanıt vermezse hesap kullanılır. */
export async function refreshOfficial(place: Place): Promise<void> {
  const tr = readJson<TrDistrict | null>(TR_KEY, null);
  if (!remoteAvailable || place.country !== 'TR' || !tr) {
    writeJson(OFFICIAL_KEY, null);
    return;
  }
  const key = `${tr.province}|${tr.district}|${new Date().toISOString().slice(0, 7)}`;
  if (readJson<OfficialCache | null>(OFFICIAL_KEY, null)?.key === key) return;
  try {
    const { data, error } = await supabase().functions.invoke('prayer-times', { body: tr });
    const payload = data as { times?: { date: string; maghrib: string }[] } | null;
    if (error || !payload?.times?.length) return;
    const times: Record<string, number> = {};
    let mismatch = false;
    for (const row of payload.times) {
      const at = new Date(`${row.date}T${row.maghrib}:00+03:00`).getTime();
      if (!Number.isFinite(at)) continue;
      const calculated = maghribOn(place, row.date, 'Turkey');
      // Resmî vakit hesapla 15 dakikadan fazla ayrışıyorsa yer eşleşmesi ya da veri bozuktur.
      if (!calculated || Math.abs(calculated.getTime() - at) > 15 * 60_000) mismatch = true;
      times[row.date] = at;
    }
    writeJson(OFFICIAL_KEY, { key, times, mismatch } satisfies OfficialCache);
  } catch {
    // Ağ yok: hesaplanan vakit kullanılır.
  }
}

export interface IftarView {
  result: IftarResult;
  /** Geçerli hesap yöntemi (ayarlarda gösterilir). */
  method: MethodId | null;
}

/** Şu anki iftar durumu (React dışı; widget da bunu kullanır). */
export function currentIftar(now = new Date()): IftarView & { official: Record<string, number> | null } {
  const { iftar, place } = useSettings.getState();
  const cache = readJson<OfficialCache | null>(OFFICIAL_KEY, null);
  const tr = readJson<TrDistrict | null>(TR_KEY, null);
  const usable = cache && tr && place?.country === 'TR' && cache.key.startsWith(`${tr.province}|${tr.district}|`) ? cache : null;
  const disabledInCountry = iftarDisabledFor(seasonsData().seasons, place?.country ?? null) || usable?.mismatch === true;
  const official = usable && !usable.mismatch ? usable.times : null;
  return {
    result: nextIftar({ settings: iftar, place, now, disabledInCountry, official }),
    method: place ? (iftar.method ?? defaultMethodFor(place.country)) : null,
    official,
  };
}

/** Ekranlar için: her yarım dakikada ve ayar değişince yeniden hesaplanır. */
export function useIftar(): IftarView & { now: Date } {
  const iftar = useSettings((s) => s.iftar);
  const place = useSettings((s) => s.place);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => currentIftar(now), [now, iftar, place]);
  return { ...view, now };
}
