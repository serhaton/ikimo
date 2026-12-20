/**
 * Ücretsiz sınırlar (saf hesap). Üç basamak:
 *
 *  - Ücretsiz: 3 etkin tek kişilik kart, TOPLAM 1 ortak kart (en çok 2 üye); Klasik, Ramazan
 *    ve Paskalya temaları; reklam var.
 *  - Paket (tek seferlik): paketin teması kalıcı açılır. Ayrıca paket temalarıyla her türden
 *    1 ortak kart daha açılabilir. Bu hak paket sayısıyla artmaz; reklam kalır.
 *  - Plus: sınırsız kart, 2'den büyük gruplar, abonelik sürdükçe bütün tema paketleri
 *    (bölgeden bağımsız) ve reklamsız kullanım.
 *
 * Bir karta KATILMAK sınırlara sayılmaz: davet edilen kişi hiçbir zaman ödeme duvarına takılmaz.
 */
import { cardProgress } from './completion';
import { FREE_THEMES, MAX_MEMBERS, type CardBundle, type CardKind, type ThemeId } from './types';

export const FREE_LIMITS = {
  soloCards: 3,
  /** Ücretsiz ortak kart: türden bağımsız, toplam. */
  sharedCards: 1,
  /** Paket sahibine, paket temalarıyla, her türden ek ortak kart. */
  packSharedPerKind: 1,
  maxMembers: 2,
  /** Ödüllü reklamla açılan ek kart yuvasının süresi. */
  adSlotMs: 7 * 24 * 60 * 60 * 1000,
  /** Ödüllü reklamla tema denemesinin süresi (tek kartta). */
  themeTrialMs: 48 * 60 * 60 * 1000,
} as const;

export interface ThemeTrial {
  cardId: string;
  theme: ThemeId;
  until: number;
}

export interface Entitlements {
  plus: boolean;
  /** Sahip olunan tema paketleri ('all' hepsini açar). */
  packs: readonly (ThemeId | 'all')[];
  /** Ödüllü reklamla açılan ek yuvanın bitiş zamanı (ms); yoksa 0. */
  adSlotUntil: number;
  trials: readonly ThemeTrial[];
}

export const NO_ENTITLEMENTS: Entitlements = { plus: false, packs: [], adSlotUntil: 0, trials: [] };

/** Klasik, Ramazan ve Paskalya herkese açıktır. */
export function isFreeTheme(theme: ThemeId): boolean {
  return FREE_THEMES.includes(theme);
}

export function ownsTheme(e: Entitlements, theme: ThemeId): boolean {
  return e.plus || ownsThemeForever(e, theme);
}

/** Paket kalıcı olarak alınmış mı (Plus'tan bağımsız; Plus bitince de kalır)? */
export function ownsThemeForever(e: Pick<Entitlements, 'packs'>, theme: ThemeId): boolean {
  return isFreeTheme(theme) || e.packs.includes('all') || e.packs.includes(theme);
}

/** Tema bu kartta kullanılabilir mi (sahiplik ya da süresi dolmamış deneme)? */
export function canUseTheme(e: Entitlements, theme: ThemeId, cardId: string | null, now: number): boolean {
  if (ownsTheme(e, theme)) return true;
  return cardId !== null && e.trials.some((t) => t.cardId === cardId && t.theme === theme && t.until > now);
}

/** Sınıra sayılan kart: kullanıcının kendi açtığı, arşivlenmemiş, dolmamış, demo olmayan kart. */
export function countsTowardLimit(bundle: CardBundle, userId: string): boolean {
  const { card } = bundle;
  if (card.ownerId !== userId || card.archived || card.demo) return false;
  return !cardProgress(bundle).complete;
}

export interface NewCardRequest {
  kind: CardKind;
  shared: boolean;
  maxMembers: number;
  theme: ThemeId;
}

export type LimitReason = 'soloLimit' | 'sharedLimit' | 'packSharedLimit' | 'groupSize' | 'theme';

export type LimitCheck =
  | { ok: true }
  | {
      ok: false;
      reason: LimitReason;
      /** Ödüllü reklam bu engeli geçici olarak kaldırabilir mi? */
      rewardable: boolean;
    };

/** Tek kişilik kart yuvası sayısı (reklamla açılan ek yuva dahil). */
export function soloSlots(e: Entitlements, now: number): number {
  return FREE_LIMITS.soloCards + (e.adSlotUntil > now ? 1 : 0);
}

export function canCreateCard(request: NewCardRequest, existing: readonly CardBundle[], userId: string, e: Entitlements, now: number): LimitCheck {
  if (!canUseTheme(e, request.theme, null, now)) return { ok: false, reason: 'theme', rewardable: true };
  if (request.maxMembers > MAX_MEMBERS) return { ok: false, reason: 'groupSize', rewardable: false };
  if (e.plus) return { ok: true };

  const mine = existing.filter((b) => countsTowardLimit(b, userId));
  if (!request.shared) {
    const solo = mine.filter((b) => b.card.rule === 'solo' || b.card.singleDevice).length;
    return solo < soloSlots(e, now) ? { ok: true } : { ok: false, reason: 'soloLimit', rewardable: e.adSlotUntil <= now };
  }
  if (request.maxMembers > FREE_LIMITS.maxMembers) return { ok: false, reason: 'groupSize', rewardable: false };
  const shared = mine.filter(isSharedCard);
  if (usesPackSlot(e, request.theme)) {
    const sameKind = shared.filter((b) => usesPackSlot(e, b.card.theme) && b.card.kind === request.kind).length;
    return sameKind < FREE_LIMITS.packSharedPerKind ? { ok: true } : { ok: false, reason: 'packSharedLimit', rewardable: false };
  }
  const free = shared.filter((b) => !usesPackSlot(e, b.card.theme)).length;
  return free < FREE_LIMITS.sharedCards ? { ok: true } : { ok: false, reason: 'sharedLimit', rewardable: false };
}

const isSharedCard = (b: CardBundle): boolean => b.card.rule !== 'solo' && !b.card.singleDevice;

/**
 * Ortak kart hangi haktan düşer? Kalıcı sahip olunan ücretli bir temadaysa paket hakkından
 * (her türden 1), değilse ücretsiz haktan (toplam 1). Deneme süresindeki ya da Plus'la açılmış
 * tema paket hakkı sayılmaz: hak yalnızca satın alınan paketle gelir.
 */
export function usesPackSlot(e: Pick<Entitlements, 'packs'>, theme: ThemeId): boolean {
  return !isFreeTheme(theme) && ownsThemeForever(e, theme);
}

export interface PlanUsage {
  solo: number;
  soloMax: number;
  /** Ücretsiz haktan düşen ortak kartlar. */
  shared: number;
  sharedMax: number;
  /** Paket hakkından düşen ortak kartlar (paket temalarıyla açılanlar). */
  packShared: number;
  ownsPack: boolean;
}

/** Kullanıcının sınırlara göre durumu ("Kartlarım"daki özet için). Plus'ta sınır yoktur. */
export function planUsage(existing: readonly CardBundle[], userId: string, e: Entitlements, now: number): PlanUsage {
  const mine = existing.filter((b) => countsTowardLimit(b, userId));
  const shared = mine.filter(isSharedCard);
  const packShared = shared.filter((b) => usesPackSlot(e, b.card.theme)).length;
  return {
    solo: mine.length - shared.length,
    soloMax: soloSlots(e, now),
    shared: shared.length - packShared,
    sharedMax: FREE_LIMITS.sharedCards,
    packShared,
    ownsPack: e.packs.length > 0,
  };
}

/** Süresi dolan denemeleri ayıklar. */
export function activeTrials(trials: readonly ThemeTrial[], now: number): ThemeTrial[] {
  return trials.filter((t) => t.until > now);
}
