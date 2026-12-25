/**
 * Günlük yerel hatırlatmanın planı (saf hesap; kuran: services/notifications.ts).
 * Delik açılamayacak kart için hatırlatma gelmez: başlamamış kartta ilk hatırlatma başladığı
 * gündür, dolan ve arşivlenen kartta hiç yoktur.
 */
import { cardProgress } from './completion';
import { notStarted, startDay } from './start';
import type { CardBundle } from './types';
import { addDays } from './weekly';

/**
 * Başlamamış kartta kaç gün önceden kurulur. Sistem "şu günden sonra her gün" diye bir
 * tetikleyici sunmaz: ilk günler tek tek kurulur, uygulama açılınca plan günlüğe döner.
 */
export const START_DAYS = 7;

export type ReminderPlan = { type: 'none' } | { type: 'daily' } | { type: 'days'; days: string[] };

export function reminderPlan(bundle: CardBundle, today: string): ReminderPlan {
  const { card } = bundle;
  if (card.archived) return { type: 'none' };
  const day = startDay(card);
  if (day !== null && notStarted(card, today)) return { type: 'days', days: Array.from({ length: START_DAYS }, (_, i) => addDays(day, i)) };
  // Haftalık kart her hafta yeniden başlar: dolmuş sayılmaz.
  if (card.kind !== 'weekly' && cardProgress(bundle).complete) return { type: 'none' };
  return { type: 'daily' };
}
