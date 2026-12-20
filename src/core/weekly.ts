/**
 * Haftalık kart: her işin yanında haftanın yedi günü (Pazartesi–Pazar) durur; her hafta
 * sıfırlanır, sıra üyeler arasında döner, geçmiş haftalar saklanır. Damganın dönem anahtarı
 * işin yapıldığı gündür (YYYY-AA-GG); gelmemiş güne damga vurulmaz. Eski sürümde dönem
 * haftanın Pazartesi günüydü: o damgalar Pazartesi sayılır. Tarihler takvim günüdür; saat dilimi yok.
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

let firstDay = 0;

/**
 * Haftanın ilk günü (0 = Pazartesi … 6 = Pazar). Cihazın bölgesinden gelir (ör. ABD'de Pazar);
 * açılışta bir kez ayarlanır. Damgalar güne yazıldığı için bu yalnızca haftanın nereden
 * kesildiğini değiştirir. Sunucudaki "sıra sende" hatırlatması haftayı Pazartesi'den sayar.
 */
export function setWeekFirstDay(index: number): void {
  firstDay = Number.isInteger(index) && index >= 0 && index <= 6 ? index : 0;
}

/** Verilen günün haftasının ilk günü (varsayılan Pazartesi: Pazar 23:59 önceki haftaya, Pazartesi 00:00 yeni haftaya düşer). */
export function weekStart(key: string): string {
  return addDays(key, -((weekdayIndex(key) - firstDay + 7) % 7));
}

/** Haftanın yedi günü (ilk günden başlayarak). */
export function weekDays(week: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(week, i));
}

/** Bu dönem (gün) verilen günün haftasına mı düşüyor? */
export function inWeekOf(period: string, day: string): boolean {
  return period !== '' && weekStart(period) === weekStart(day);
}

/** Haftalık kartta bu güne damga vurulabilir mi? Gelmemiş gün kapalıdır; geçmiş gün sonradan işaretlenebilir. */
export function dayOpen(day: string, today: string): boolean {
  return day <= today;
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
  const weeks = new Set(punches.filter((p) => p.period !== '').map((p) => weekStart(p.period)).filter((w) => w < currentWeek));
  return [...weeks].sort().reverse();
}

/**
 * "Geçen haftalar" listesi: kartın ilk haftasından geçen haftaya kadar HER hafta (damgasız
 * haftalar dahil), yeniden eskiye; en çok `max` hafta. Kartın ilk haftasından önceye düşen
 * damgalı haftalar (eski sürüm, saat farkı) da listede yer alır.
 */
export function historyWeeks(punches: readonly Punch[], firstWeek: string, currentWeek: string, max = 12): string[] {
  const weeks = new Set(pastWeeks(punches, currentWeek));
  for (let week = addDays(currentWeek, -7); week >= firstWeek && weeks.size < max + 60; week = addDays(week, -7)) weeks.add(week);
  return [...weeks].sort().reverse().slice(0, max);
}
