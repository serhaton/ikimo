/**
 * Geçmiş bir haftanın özeti (haftalık kart): kaç damga vuruldu, kaç gün×iş doldu, kim kaç
 * damga vurdu. Haftalık kartın dönemi damganın vurulduğu gündür.
 */
import { slotStatus } from './completion';
import type { CardBundle } from './types';
import { weekDays } from './weekly';

export interface WeekSummary {
  week: string;
  /** Dolu gün×iş sayısı. */
  done: number;
  /** Haftadaki gün×iş sayısı (iş sayısı × 7). */
  total: number;
  /** Üye başına vurulan damga (üye sırasıyla; hiç vurmayan üye 0 ile listede). */
  byMember: { userId: string; count: number }[];
  /** En çok dolan iş (yoksa null). */
  bestItem: { position: number; count: number } | null;
}

export function weekSummary(bundle: CardBundle, week: string): WeekSummary {
  const days = weekDays(week);
  const counts = new Map<string, number>(bundle.members.map((m) => [m.userId, 0]));
  let done = 0;
  let bestItem: WeekSummary['bestItem'] = null;
  for (const item of bundle.items) {
    let itemDone = 0;
    for (const day of days) {
      const status = slotStatus(bundle, item.position, day);
      if (status.state === 'full') {
        done++;
        itemDone++;
      }
      for (const userId of status.by) counts.set(userId, (counts.get(userId) ?? 0) + 1);
    }
    if (itemDone > 0 && (!bestItem || itemDone > bestItem.count)) bestItem = { position: item.position, count: itemDone };
  }
  const seat = new Map(bundle.members.map((m) => [m.userId, m.seat]));
  const byMember = [...counts.entries()].map(([userId, count]) => ({ userId, count })).sort((a, b) => (seat.get(a.userId) ?? 99) - (seat.get(b.userId) ?? 99));
  return { week, done, total: bundle.items.length * 7, byMember, bestItem };
}
