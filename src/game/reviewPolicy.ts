/**
 * Mağaza puanlama isteğinin kuralı (saf hesap; ders A-19).
 *
 * İşletim sisteminin kendi penceresi yalnızca kullanıcının keyfi yerindeyken
 * istenir: ilk dolan karttan sonra, sonra 5. ve 15. dolan kartta. En fazla 60
 * günde bir, toplamda en çok 3 kez. Başka bir pencereyle (bildirim izni
 * açıklaması, izin soruları, satın alma, paylaşım) aynı anda istenmez.
 */
export const REVIEW_RULE = {
  completedCards: [1, 5, 15],
  minGapMs: 60 * 24 * 60 * 60 * 1000,
  maxAsks: 3,
} as const;

export interface ReviewContext {
  /** Bu dahil, şimdiye kadar dolan kart sayısı. */
  completedCards: number;
  asked: number;
  lastAskedAt: number;
  now: number;
  /** Şu an ekranda başka bir pencere ya da sistem istemi var mı? */
  otherPromptVisible: boolean;
  /** Demo eşli kart puanlama isteği tetiklemez. */
  demo: boolean;
}

export function shouldAskForReview(c: ReviewContext): boolean {
  if (c.demo || c.otherPromptVisible) return false;
  if (c.asked >= REVIEW_RULE.maxAsks) return false;
  if (c.asked > 0 && c.now - c.lastAskedAt < REVIEW_RULE.minGapMs) return false;
  return (REVIEW_RULE.completedCards as readonly number[]).includes(c.completedCards);
}
