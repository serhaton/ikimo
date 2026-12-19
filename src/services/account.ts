/**
 * Hesaba bağlı küçük kayıtlar: profil, cihaz bildirim jetonu, hak durumunun yansıması ve
 * `seasons` tablosu. Geliştirme arka ucunda hiçbiri ağa çıkmaz.
 */
import { getCalendars } from 'expo-localization';
import { Platform } from 'react-native';

import type { Entitlements } from '@/core/limits';
import { EASTER_2027, EMBEDDED_SEASONS, RAMADAN_2027, type Season } from '@/core/seasons';
import type { ThemeId } from '@/core/types';
import { BACKEND_CONFIGURED } from '@/config';
import { getLanguage } from '@/i18n';
import { readJson, writeJson } from '@/services/storage';
import { useSettings } from '@/store/settings';

import { remoteAvailable, supabase } from './supabase';

export function deviceTimeZone(): string {
  return getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
}

/** Profil: ad, renk, dil, saat dilimi ve bildirim tercihleri. Sessiz saatler sunucuda bu saat dilimine göre uygulanır. */
export async function saveProfile(userId: string): Promise<void> {
  if (!remoteAvailable) return;
  const s = useSettings.getState();
  const { error } = await supabase()
    .from('profiles')
    .upsert({ id: userId, display_name: s.name.slice(0, 40), color: s.color, locale: getLanguage(), timezone: deviceTimeZone(), notify_partner: s.notifyPartner, notify_turn: s.notifyTurn, quiet_hours: s.quietHours }, { onConflict: 'id' });
  if (error) throw new Error(error.message);
}

/**
 * `sandbox` yalnızca geliştirme derlemesinde yazılır: Release derlemesi hangi APNs ortamında
 * olduğunu bilemez (Xcode'dan kurulursa geliştirme, mağazadan gelirse üretim). Sunucu yanlış
 * ortamı fark edince işareti kendisi düzeltir; burada üzerine yazılmaz.
 */
export async function registerDevice(userId: string, deviceId: string, token: string): Promise<void> {
  if (!remoteAvailable) return;
  const { error } = await supabase()
    .from('device_tokens')
    .upsert(
      { user_id: userId, device_id: deviceId, token, platform: Platform.OS === 'android' ? 'android' : 'ios', ...(__DEV__ ? { sandbox: true } : {}), updated_at: new Date().toISOString() },
      { onConflict: 'user_id,device_id' },
    );
  if (error) throw new Error(error.message);
}

export async function unregisterDevice(userId: string, deviceId: string): Promise<void> {
  if (!remoteAvailable) return;
  await supabase().from('device_tokens').delete().eq('user_id', userId).eq('device_id', deviceId);
}

/** Hak durumu cihazda mağazadan okunur ve hesaba yansıtılır (sunucuda makbuz doğrulaması yok). */
export async function reflectEntitlements(userId: string, e: Pick<Entitlements, 'plus' | 'packs'>): Promise<void> {
  if (!remoteAvailable) return;
  await supabase()
    .from('entitlements')
    .upsert({ user_id: userId, packs: [...e.packs], plus: e.plus, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
}

const SEASONS_KEY = 'seasons.cache';

export interface SeasonsData {
  seasons: Season[];
  ramadan: { firstDay: string; days: number };
  /** Eski kayıtlarda yoktur. */
  easter?: { firstDay: string; days: number };
}

const embedded = { seasons: [...EMBEDDED_SEASONS], ramadan: { ...RAMADAN_2027 }, easter: { ...EASTER_2027 } } satisfies SeasonsData;

/** Son bilinen sezonlar: tablo okunabildiyse o, değilse gömülü yedek. */
export function seasonsData(): SeasonsData {
  return readJson<SeasonsData | null>(SEASONS_KEY, null) ?? embedded;
}

/** Sezon kartlarında işaretlemenin başladığı günler (Ramazan'ın ilk günü, Paskalya geri sayımının ilk günü). */
export function seasonStarts(): Partial<Record<ThemeId, string>> {
  const data = seasonsData();
  return { ramadan: data.ramadan.firstDay, easter: (data.easter ?? embedded.easter).firstDay };
}

/** `seasons` tablosunu okur (giriş gerektirmez) ve cihazda saklar. İftar sayacının uzaktan kapatılması buradan gelir. */
export async function refreshSeasons(): Promise<void> {
  if (!remoteAvailable || !BACKEND_CONFIGURED) return;
  try {
    const { data, error } = await supabase().from('seasons').select('*');
    if (error || !data || data.length === 0) return;
    const seasons: Season[] = data.map((row) => ({ pack: row.pack as ThemeId, regions: row.regions, featureFrom: row.feature_from, featureTo: row.feature_to, iftarDisabledIn: row.iftar_disabled_countries }));
    const today = new Date().toISOString().slice(0, 10);
    // Paketin sıradaki (bitmemiş) sezonu: ilk günü ve gün sayısı.
    const next = (pack: ThemeId) => {
      const row = data.filter((r) => r.pack === pack && r.first_day && r.days).sort((a, b) => a.feature_from.localeCompare(b.feature_from)).find((r) => r.feature_to >= today);
      return row ? { firstDay: row.first_day!, days: row.days! } : null;
    };
    writeJson(SEASONS_KEY, { seasons, ramadan: next('ramadan') ?? embedded.ramadan, easter: next('easter') ?? embedded.easter } satisfies SeasonsData);
  } catch {
    // Okunamadı: gömülü yedek ya da son bilinen değer geçerli.
  }
}
