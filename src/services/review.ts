/**
 * Mağaza puanlama isteği (iOS'ta StoreKit'in, Android'de Google Play'in kendi penceresi).
 *
 * Ne zaman sorulacağı game/reviewPolicy.ts'te: ilk dolan karttan sonra, başka bir pencereyle
 * aynı anda değil (ders A-19). Burada yalnızca pencere açılır ve kaç kez sorulduğu tutulur.
 */
import * as StoreReview from 'expo-store-review';

import { SCREENSHOT_MODE } from '@/config';
import { shouldAskForReview } from '@/game/reviewPolicy';
import { useSettings } from '@/store/settings';

import { links, openLink } from './links';

export const review = {
  /** Bir kart doldu. Kural tutuyorsa pencereyi ister; istendiyse `true`. Asla hata fırlatmaz. */
  async cardCompleted(cardId: string, context: { demo: boolean; otherPromptVisible: boolean }): Promise<boolean> {
    const state = useSettings.getState();
    if (context.demo) return false;
    const completed = state.completedCardIds.includes(cardId) ? state.completedCardIds : [...state.completedCardIds, cardId];
    if (completed !== state.completedCardIds) state.set({ completedCardIds: completed });
    if (SCREENSHOT_MODE) return false;
    const now = Date.now();
    if (!shouldAskForReview({ completedCards: completed.length, asked: state.reviewAsked, lastAskedAt: state.reviewLastAt, now, ...context })) return false;
    try {
      if (!(await StoreReview.isAvailableAsync())) return false;
      state.set({ reviewAsked: state.reviewAsked + 1, reviewLastAt: now });
      await StoreReview.requestReview();
      return true;
    } catch {
      return false;
    }
  },

  /** Ayarlar'daki "Bizi puanla": mağaza sayfası biliniyorsa orası, yoksa sistemin penceresi. */
  async openStorePage(): Promise<void> {
    const url = links.storeReview();
    if (url) {
      openLink(url);
      return;
    }
    try {
      if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
    } catch {
      // yok say
    }
  },
};
