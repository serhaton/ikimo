/**
 * Titreşim servisi. Ekranlar expo-haptics'i doğrudan çağırmaz; böylece
 * "Titreşim" ayarı tek yerden uygulanır ve desenler uygulama genelinde tutarlı kalır.
 */
import * as Haptics from 'expo-haptics';

import { useSettings } from '@/store/settings';

function enabled(): boolean {
  return useSettings.getState().haptics;
}

/** Titreşim asla uygulamayı bozmamalı: hata olursa sessizce yut. */
function run(effect: () => Promise<void>): void {
  if (!enabled()) return;
  effect().catch(() => {});
}

export const haptics = {
  /** Düğme dokunuşu: hafif. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Yarım damga: orta. */
  bump: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Delme anı: sert ve kısa. */
  punch: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  /** Seçim değişimi (sekme, anahtar). */
  select: () => run(() => Haptics.selectionAsync()),
  /** Kart doldu. */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Yapılamayan dokunuş. */
  nope: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
