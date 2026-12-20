/**
 * Reklam kuralları: TAMAMI bu dosyada (saf hesap). İnceleme notundaki cümleler
 * (docs/store/app-store.md, başlık 8) buradaki kurallarla aynıdır; biri
 * değişirse diğeri de değişir (ders D-8).
 *
 * Ikimo'da kartın görünümü ve delme anı her şeydir; reklam ikisine de dokunmaz.
 *
 * Gösterilen reklamlar:
 *  1. Ödüllü reklam, her zaman kullanıcının seçimi:
 *     - ücretsiz sınıra takılan kullanıcı reklam izleyerek 7 günlüğüne bir kart yuvası açar,
 *     - sahip olmadığı bir temayı reklam izleyerek tek bir kartta 48 saat dener.
 *  2. Tek bir küçük banner: yalnızca "Kartlarım" listesinin en altında, yalnızca
 *     Plus abonesi olmayan kullanıcıya, ilk üç oturumda değil ve kullanıcının
 *     en az iki kartı olduktan sonra.
 *
 * Reklamı yalnızca Ikimo Plus kaldırır (abonelik sürdükçe). Paket satın almak kaldırmaz.
 *
 * Hiçbir zaman: tam ekran geçiş reklamı; kart, delme, ödül ve paylaşım
 * ekranlarında reklam; giriş, davet, katılma ve bekleme ekranlarında reklam;
 * davetle gelen kullanıcının ilk oturumunda reklam; Ramazan temalı ekranlarda ve
 * çocuk onay kartlarında reklam; widget'larda reklam.
 */
import type { CompletionRule, ThemeId } from '@/core/types';

export const AD_RULES = {
  /** Banner bu kadar oturumdan SONRA görünebilir (ilk üç oturumda yok). */
  bannerAfterSessions: 3,
  /** Banner için gereken en az kart sayısı. */
  bannerMinCards: 2,
  /** Ödüllü reklamla açılan ek kart yuvası kaç gün sürer. */
  extraSlotDays: 7,
  /** Ödüllü reklamla tema denemesi kaç saat sürer. */
  themeTrialHours: 48,
  /** Reklam başlatma, mağazanın "satın alma var mı" yanıtını en çok bu kadar bekler (ms). */
  storeWaitMs: 3000,
  /** Başarısız yüklemeden sonra yeniden deneme aralıkları (ms); sonuncusu yinelenir. */
  retryMs: [5_000, 15_000, 30_000, 60_000],
} as const;

/** Uygulamadaki her ekran. Banner yalnızca 'home'da olabilir. */
export type AdPlace =
  | 'welcome'
  | 'home'
  | 'newCard'
  | 'limit'
  | 'card'
  | 'punch'
  | 'reward'
  | 'share'
  | 'signIn'
  | 'invite'
  | 'join'
  | 'waiting'
  | 'who'
  | 'item'
  | 'packs'
  | 'packDetail'
  | 'plus'
  | 'settings'
  | 'widget';

export interface AdUser {
  /** Ikimo Plus etkin mi? Reklamı yalnızca Plus kaldırır. */
  plus: boolean;
  /** Bu dahil, uygulamanın kaçıncı açılışı. */
  sessionCount: number;
  /** Kullanıcının kart sayısı. */
  cardCount: number;
  /** Bu oturum bir davet bağlantısıyla mı başladı ve kullanıcının ilk oturumu mu? */
  invitedFirstSession: boolean;
}

export interface AdContext {
  /** Ekranın teması (Ramazan temalı ekranlarda reklam yok). */
  theme?: ThemeId;
  /** Ekrandaki kartın kuralı ve tek cihaz kipi (çocuk onay kartlarında reklam yok). */
  rule?: CompletionRule;
  singleDevice?: boolean;
}

/** Bu bağlam reklama tamamen kapalı mı? */
export function isAdFreeContext(context: AdContext): boolean {
  return context.theme === 'ramadan' || context.rule === 'approver' || context.singleDevice === true;
}

/** Banner yalnızca "Kartlarım"ın en altında. */
export function shouldShowBanner(place: AdPlace, user: AdUser, adsStarted: boolean): boolean {
  if (place !== 'home' || !adsStarted) return false;
  return bannerEligible(user);
}

/** Banner koşulları (yerinden bağımsız): reklam SDK'sının ne zaman başlatılacağını da bu belirler. */
export function bannerEligible(user: AdUser): boolean {
  if (user.plus || user.invitedFirstSession) return false;
  return user.sessionCount > AD_RULES.bannerAfterSessions && user.cardCount >= AD_RULES.bannerMinCards;
}

export type RewardedOffer = 'extraSlot' | 'themeTrial';

/**
 * Ödüllü reklam teklifi bu ekranda sunulabilir mi? Teklif her zaman bir düğmedir,
 * ödülü üstünde yazar ve kendiliğinden açılmaz.
 *  - ek kart yuvası: yalnızca sınır penceresinde,
 *  - tema denemesi: yalnızca paket ayrıntısında ve yeni kart ekranında.
 */
export function canOfferRewarded(offer: RewardedOffer, place: AdPlace, user: Pick<AdUser, 'invitedFirstSession'>, context: AdContext = {}): boolean {
  if (user.invitedFirstSession || isAdFreeContext(context)) return false;
  if (offer === 'extraSlot') return place === 'limit';
  return place === 'packDetail' || place === 'newCard';
}

/** Tam ekran geçiş reklamı yoktur. Kural belgelenmiş olsun ve testle korunsun diye fonksiyon olarak durur. */
export function shouldShowInterstitial(): false {
  return false;
}

/**
 * İzin soruları (UMP → ATT) ve reklam SDK'sı ne zaman başlar? İlk açılışta
 * değil: banner koşulları ilk kez tuttuğunda ya da kullanıcı ilk kez bir ödüllü
 * reklam düğmesine bastığında; ikisinde de önce kısa bir açıklama gösterilir.
 * İzinler bir kez alındıktan sonraki oturumlarda SDK sessizce başlar.
 */
export function shouldStartAds(user: AdUser, consentDone: boolean, rewardedRequested: boolean): boolean {
  if (user.invitedFirstSession) return false;
  if (rewardedRequested) return true;
  if (user.plus) return false;
  return consentDone || bannerEligible(user);
}

/** Başarısız yüklemeden sonra kaçıncı denemede ne kadar beklenir (artan aralık). */
export function retryDelay(attempt: number): number {
  const steps = AD_RULES.retryMs;
  return steps[Math.min(Math.max(0, attempt), steps.length - 1)] ?? 60_000;
}
