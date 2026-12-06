/**
 * Tamamlanma kuralları: bir deliğin ve kartın durumu `punches` satırlarından
 * türetilir. Beş biçim: solo, pair, rows, approver, pool.
 */
import { BINGO_FREE_SLOT, BINGO_SLOTS, NO_PERIOD, type CardBundle, type Member, type Punch } from './types';

export type SlotState = 'empty' | 'partial' | 'pending' | 'full';

export interface SlotStatus {
  slot: number;
  state: SlotState;
  /** Bu deliği dolduran üyeler (damgayı vuranlar). */
  by: string[];
  /** `pair`: sol (birinci üye) ve sağ (ikinci üye) yarı dolu mu? */
  halves: [boolean, boolean];
  /** `pool`: deliği dolduranın kimliği (ilk vuran). */
  filledBy: string | null;
  /** Deliğin tamamlandığı an (son gereken damganın zamanı); dolu değilse null. */
  completedAt: number | null;
}

export interface CardProgress {
  slots: SlotStatus[];
  /** Tam dolu delik sayısı. */
  done: number;
  total: number;
  complete: boolean;
  /** Sıradaki (ilk tam dolu olmayan) delik; hepsi doluysa null. */
  next: number | null;
}

const bySeat = (members: readonly Member[]): Member[] => [...members].sort((a, b) => a.seat - b.seat);

/** Kartın dönemi: haftalık kartta verilen hafta, diğerlerinde ''. */
function inPeriod(punches: readonly Punch[], period: string): Punch[] {
  return punches.filter((p) => p.period === period);
}

/** Kartın delik sayısı (bingo ortası dahil 25). */
export function slotCount(bundle: CardBundle): number {
  const { card, items } = bundle;
  if (card.kind === 'bingo') return BINGO_SLOTS;
  if (card.kind === 'list' || card.kind === 'weekly') return items.length || card.slots;
  return card.slots;
}

/**
 * Tek bir deliğin durumu.
 *  - solo: sahibi vurunca dolu.
 *  - pair: iki yarım; ikisi de vurunca dolu, biri vurduysa `partial`.
 *  - rows: her üyenin kendi satırı; hepsi vurunca dolu (satır hücresi için `memberSlotFilled`).
 *  - approver: yapan vurunca `pending` (soluk), onaylayan da vurunca dolu.
 *  - pool: kim önce vurursa o doldurur.
 */
export function slotStatus(bundle: CardBundle, slot: number, period: string = NO_PERIOD): SlotStatus {
  const { card } = bundle;
  const members = bySeat(bundle.members);
  const here = inPeriod(bundle.punches, period)
    .filter((p) => p.slot === slot)
    .sort((a, b) => a.at - b.at || a.userId.localeCompare(b.userId));
  const users = [...new Set(here.map((p) => p.userId))];
  const has = (userId: string | undefined) => !!userId && users.includes(userId);
  const lastAt = here.length ? Math.max(...here.map((p) => p.at)) : null;
  const base = { slot, by: users, halves: [false, false] as [boolean, boolean], filledBy: null as string | null };

  if (card.kind === 'bingo' && slot === BINGO_FREE_SLOT) {
    return { ...base, state: 'full', halves: [true, true], completedAt: 0 };
  }

  switch (card.rule) {
    case 'solo': {
      const full = here.length > 0;
      return { ...base, state: full ? 'full' : 'empty', filledBy: here[0]?.userId ?? null, completedAt: full ? here[0]!.at : null };
    }
    case 'pool': {
      const first = here[0];
      return { ...base, state: first ? 'full' : 'empty', filledBy: first?.userId ?? null, completedAt: first?.at ?? null };
    }
    case 'pair': {
      const halves: [boolean, boolean] = [has(members[0]?.userId), has(members[1]?.userId)];
      const count = Number(halves[0]) + Number(halves[1]);
      return { ...base, halves, state: count === 2 ? 'full' : count === 1 ? 'partial' : 'empty', completedAt: count === 2 ? lastAt : null };
    }
    case 'approver': {
      const approvers = members.filter((m) => m.role === 'approver');
      const doers = members.filter((m) => m.role !== 'approver');
      const claimed = doers.some((m) => has(m.userId));
      const approved = approvers.some((m) => has(m.userId));
      const state: SlotState = claimed && approved ? 'full' : claimed ? 'pending' : 'empty';
      return { ...base, halves: [claimed, approved], state, completedAt: state === 'full' ? lastAt : null };
    }
    case 'rows': {
      const filled = members.filter((m) => has(m.userId)).length;
      const state: SlotState = members.length > 0 && filled === members.length ? 'full' : filled > 0 ? 'partial' : 'empty';
      return { ...base, state, completedAt: state === 'full' ? lastAt : null };
    }
  }
}

/** `rows` kartta bir üyenin kendi satırındaki hücre dolu mu? */
export function memberSlotFilled(bundle: CardBundle, userId: string, slot: number, period: string = NO_PERIOD): boolean {
  return bundle.punches.some((p) => p.userId === userId && p.slot === slot && p.period === period);
}

/** Kartın bütünü. Haftalık kartta `period` o haftadır. */
export function cardProgress(bundle: CardBundle, period: string = NO_PERIOD): CardProgress {
  const total = slotCount(bundle);
  const slots = Array.from({ length: total }, (_, slot) => slotStatus(bundle, slot, period));
  const done = slots.filter((s) => s.state === 'full').length;
  const next = slots.find((s) => s.state !== 'full')?.slot ?? null;
  return { slots, done, total, complete: total > 0 && done === total, next };
}

/** Bu kullanıcı bu deliğe (kendi adına) damga vurabilir mi? */
export function canPunch(bundle: CardBundle, userId: string, slot: number, period: string = NO_PERIOD): boolean {
  const member = bundle.members.find((m) => m.userId === userId);
  if (!member || bundle.card.archived) return false;
  if (slot < 0 || slot >= slotCount(bundle)) return false;
  if (bundle.card.kind === 'bingo' && slot === BINGO_FREE_SLOT) return false;
  if (memberSlotFilled(bundle, userId, slot, period)) return false;
  const status = slotStatus(bundle, slot, period);
  switch (bundle.card.rule) {
    case 'solo':
      return member.role === 'owner' && status.state === 'empty';
    case 'pool':
      return status.state === 'empty';
    case 'pair':
    case 'rows':
      return true;
    case 'approver':
      // Onaylayan ancak "yaptım" dendikten sonra onaylar; yapan her zaman "yaptım" diyebilir.
      return member.role === 'approver' ? status.state === 'pending' : status.state === 'empty';
  }
}

/** Kullanıcının kendi damgasını geri alabileceği satır var mı? */
export function canUnpunch(bundle: CardBundle, userId: string, slot: number, period: string = NO_PERIOD): boolean {
  return memberSlotFilled(bundle, userId, slot, period);
}

/**
 * Ödüller açıldı mı? Kart dolduysa ya da açılış günü geldiyse. Sunucudaki
 * `card_unlocked` fonksiyonunun aynısı; yalnızca ekrandaki etiket için.
 */
export function rewardsUnlocked(bundle: CardBundle, today: string): boolean {
  if (bundle.card.opensOn && today >= bundle.card.opensOn) return true;
  return cardProgress(bundle).complete;
}

/**
 * Bir işin, bakan üyeye görünen başlığı. Gizli işte yazarı her zaman görür; diğer üye
 * ancak yazar kendi damgasını vurunca. (Hesaptaki kartlarda bunu sunucu zaten uygular ve
 * başlık `null` gelir; bu fonksiyon cihazda duran kartlar için aynı kuralı işletir.)
 */
export function visibleTitle(bundle: CardBundle, position: number, viewerId: string): string | null {
  const item = bundle.items.find((i) => i.position === position);
  if (!item) return null;
  if (item.kind !== 'secret' || item.authorId === viewerId) return item.title;
  const revealed = bundle.punches.some((p) => p.slot === position && p.userId === item.authorId);
  return revealed ? item.title : null;
}
