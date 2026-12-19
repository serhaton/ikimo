/**
 * İşaretlemenin başladığı gün. Yeni yıl bingosu 1 Ocak'ta, Ramazan ve Paskalya kartları
 * `seasons` tablosundaki günde açılır: o güne kadar kareler yazılır ama damga vurulmaz.
 * Var olan damgalar ve geri alma bundan etkilenmez.
 */
import type { Card } from './types';
import { addDays } from './weekly';

const YEAR = /^20\d{2}$/;

type Startable = Pick<Card, 'kind' | 'title' | 'centerLabel' | 'startsOn'>;

/**
 * Kartın başlangıç günü (YYYY-AA-GG) ya da null. Alanı hiç olmayan eski kartta ("2027 Bingo"
 * gibi: ortasında yıl yazan ve adı o yılı taşıyan bingo) o yılın 1 Ocak'ı sayılır.
 */
export function startDay(card: Startable): string | null {
  if (card.startsOn !== undefined) return card.startsOn;
  if (card.kind === 'bingo' && YEAR.test(card.centerLabel) && card.title.includes(card.centerLabel)) return `${card.centerLabel}-01-01`;
  return null;
}

/** Kart henüz başlamadı mı? (`today`: cihazın günü, YYYY-AA-GG.) */
export function notStarted(card: Startable, today: string): boolean {
  const day = startDay(card);
  return day !== null && today < day;
}

/**
 * Günleri sayan kart (Ramazan'ın 30 günü, Paskalya geri sayımı): başlangıç günü olan delikli
 * kartta her delik bir gündür. İlk deliğin günü; kart günleri saymıyorsa null. `fallback`:
 * günü olmayan eski Ramazan temalı kart için sezonun ilk günü.
 */
export function dayStartOf(card: Startable & Pick<Card, 'theme'>, fallback?: string): string | null {
  if (card.kind !== 'punch') return null;
  return startDay(card) ?? (card.theme === 'ramadan' ? (fallback ?? null) : null);
}

/** Günleri sayan kartta deliğin günü. */
export function slotDay(dayStart: string, slot: number): string {
  return addDays(dayStart, slot);
}
