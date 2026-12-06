/**
 * "Kim ne yaptı": sıralama değil, denge. Üye başına damga sayısı, denge çubuğu
 * payları ve "sıra sende" önerisi.
 */
import { canPunch, slotCount } from './completion';
import { NO_PERIOD, type CardBundle, type Member } from './types';

export interface MemberShare {
  member: Member;
  count: number;
  /** 0–1: denge çubuğundaki pay. Hiç damga yokken eşit paylaşılır. */
  share: number;
}

export function memberShares(bundle: CardBundle, period: string = NO_PERIOD): MemberShare[] {
  const members = [...bundle.members].sort((a, b) => a.seat - b.seat);
  const counts = members.map((member) => bundle.punches.filter((p) => p.userId === member.userId && p.period === period).length);
  const total = counts.reduce((a, b) => a + b, 0);
  return members.map((member, i) => ({ member, count: counts[i] ?? 0, share: total === 0 ? 1 / Math.max(1, members.length) : (counts[i] ?? 0) / total }));
}

/**
 * Sıra kimde? En az damgası olan üye; eşitlikte en uzun süredir bir şey yapmamış
 * olan. Tek üyeli kartta öneri yok. Yarış değil: yalnızca nazik bir öneri.
 */
export function whoseTurn(bundle: CardBundle, period: string = NO_PERIOD): Member | null {
  const shares = memberShares(bundle, period);
  if (shares.length < 2) return null;
  const lastAt = (userId: string) => Math.max(0, ...bundle.punches.filter((p) => p.userId === userId && p.period === period).map((p) => p.at));
  const sorted = [...shares].sort((a, b) => a.count - b.count || lastAt(a.member.userId) - lastAt(b.member.userId) || a.member.seat - b.member.seat);
  return sorted[0]?.member ?? null;
}

/** Bu üyenin şu an vurabileceği ilk delik ("sıra sende: …" satırı için). */
export function nextSlotFor(bundle: CardBundle, userId: string, period: string = NO_PERIOD): number | null {
  const total = slotCount(bundle);
  for (let slot = 0; slot < total; slot++) if (canPunch(bundle, userId, slot, period)) return slot;
  return null;
}
