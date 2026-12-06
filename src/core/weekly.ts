/**
 * Haftalık kart: iş listesi Pazartesi–Pazar; her hafta sıfırlanır, sıra üyeler
 * arasında döner, geçmiş haftalar saklanır. Dönem anahtarı haftanın Pazartesi
 * günüdür (YYYY-AA-GG). Tarihler takvim günü olarak işlenir; saat dilimi yok.
 */
import type { Member, Punch } from './types';

const DAY = 86_400_000;

export function toDayKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** YYYY-AA-GG → UTC gece yarısı (ms). Takvim hesabı için; gerçek bir an değildir. */
export function dayKeyToUtc(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function utcToDayKey(ms: number): string {
  const date = new Date(ms);
  return toDayKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** Cihazın yerel takvimine göre bugünün anahtarı. */
export function localDayKey(now: Date = new Date()): string {
  return toDayKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(key: string, days: number): string {
  return utcToDayKey(dayKeyToUtc(key) + days * DAY);
}

/** Haftanın günü: 0 = Pazartesi … 6 = Pazar. */
export function weekdayIndex(key: string): number {
  return (new Date(dayKeyToUtc(key)).getUTCDay() + 6) % 7;
}

/** Verilen günün haftasının Pazartesi günü. Pazar 23:59 önceki haftaya, Pazartesi 00:00 yeni haftaya düşer. */
export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

/** İki hafta başlangıcı arasındaki hafta farkı. */
export function weeksBetween(fromWeek: string, toWeek: string): number {
  return Math.round((dayKeyToUtc(toWeek) - dayKeyToUtc(fromWeek)) / (7 * DAY));
}

/**
 * Bu hafta bu iş kimin sırası? Sıra her hafta bir kişi kayar; işler üyelere
 * sırayla dağılır (iş 0 → üye 0, iş 1 → üye 1 …), böylece aynı hafta herkes
 * farklı bir iş alır. Başlangıç haftası kartın oluşturulduğu haftadır.
 */
export function assigneeFor(members: readonly Member[], itemPosition: number, week: string, firstWeek: string): Member | null {
  const ordered = [...members].sort((a, b) => a.seat - b.seat);
  if (ordered.length === 0) return null;
  const shift = weeksBetween(firstWeek, week);
  const index = (((itemPosition + shift) % ordered.length) + ordered.length) % ordered.length;
  return ordered[index] ?? null;
}

/** Damgası olan geçmiş haftalar, yeniden eskiye (bu hafta hariç). */
export function pastWeeks(punches: readonly Punch[], currentWeek: string): string[] {
  const weeks = new Set(punches.map((p) => p.period).filter((p) => p !== '' && p < currentWeek));
  return [...weeks].sort().reverse();
}
