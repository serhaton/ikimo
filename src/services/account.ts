/**
 * Hesaba bağlı küçük kayıtlar: profil, cihaz bildirim jetonu, hak durumunun yansıması ve
 * `seasons` tablosu. Geliştirme arka ucunda hiçbiri ağa çıkmaz.
 */
import { getCalendars } from 'expo-localization';
import { Platform } from 'react-native';

import type { Entitlements } from '@/core/limits';
import { EMBEDDED_SEASONS, RAMADAN_2027, type Season } from '@/core/seasons';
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

export async function registerDevice(userId: string, deviceId: string, token: string): Promise<void> {
  if (!remoteAvailable) return;
  await supabase()
    .from('device_tokens')
    .upsert({ user_id: userId, device_id: deviceId, token, platform: Platform.OS === 'android' ? 'android' : 'ios', sandbox: __DEV__, updated_at: new Date().toISOString() }, { onConflict: 'user_id,device_id' });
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
}

const embedded: SeasonsData = { seasons: [...EMBEDDED_SEASONS], ramadan: { ...RAMADAN_2027 } };

/** Son bilinen sezonlar: tablo okunabildiyse o, değilse gömülü yedek. */
export function seasonsData(): SeasonsData {
  return readJson<SeasonsData | null>(SEASONS_KEY, null) ?? embedded;
}

/** `seasons` tablosunu okur (giriş gerektirmez) ve cihazda saklar. İftar sayacının uzaktan kapatılması buradan gelir. */
export async function refreshSeasons(): Promise<void> {
  if (!remoteAvailable || !BACKEND_CONFIGURED) return;
  try {
    const { data, error } = await supabase().from('seasons').select('*');
    if (error || !data || data.length === 0) return;
    const seasons: Season[] = data.map((row) => ({ pack: row.pack as ThemeId, regions: row.regions, featureFrom: row.feature_from, featureTo: row.feature_to, iftarDisabledIn: row.iftar_disabled_countries }));
    const today = new Date().toISOString().slice(0, 10);
    const ramadanRow = data.filter((row) => row.pack === 'ramadan' && row.first_day && row.days).sort((a, b) => a.feature_from.localeCompare(b.feature_from)).find((row) => row.feature_to >= today);
    writeJson(SEASONS_KEY, { seasons, ramadan: ramadanRow ? { firstDay: ramadanRow.first_day!, days: ramadanRow.days! } : embedded.ramadan } satisfies SeasonsData);
  } catch {
    // Okunamadı: gömülü yedek ya da son bilinen değer geçerli.
  }
}
