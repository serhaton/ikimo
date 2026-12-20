/**
 * Cihazdaki ayarlar ve küçük sayaçlar (MMKV'de kalıcı). Kartlar burada durmaz (bkz. store/cards.ts).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_IFTAR_SETTINGS, type IftarSettings, type Place } from '@/core/iftar';
import type { ThemeTrial } from '@/core/limits';
import type { LanguagePreference } from '@/i18n/locale';
import { newId, zustandKvStorage } from '@/services/storage';

export type Intent = 'partner' | 'roommates' | 'family' | 'goals' | 'ramadan' | 'newyear';

export interface SettingsState {
  language: LanguagePreference;
  haptics: boolean;
  sfx: boolean;
  /** Bölgesine uymayan paketler de listelensin. */
  showAllPacks: boolean;
  /** "Ne için geldin?" sorusu yanıtlandı (ya da geçildi). */
  onboarded: boolean;
  /** Kısa tanıtım bir kez kendiliğinden açıldı (sonra Ayarlar'dan izlenir). */
  introSeen: boolean;
  intent: Intent | null;
  /** Açılış sayısı (banner ilk üç oturumda çıkmaz). */
  sessions: number;
  /** Davetle gelen kullanıcının ilk oturumu: bu oturum numarasında hiç reklam yok. */
  invitedSession: number | null;
  /** Girişsiz kartların sahibi olan cihaz kimliği. */
  deviceUserId: string;
  /** Girişsiz ve giriş sırasında kullanılan ad ve renk. */
  name: string;
  color: string;
  /** Bildirim ayarları (girişliyken profile de yazılır). */
  notifyPartner: boolean;
  notifyTurn: boolean;
  quietHours: boolean;
  /** Bildirim açıklaması bir kez gösterildi. */
  notifyAsked: boolean;
  /** Widget'ın varsayılan kartı (sabitlenen kart). */
  pinnedCardId: string | null;
  /** Kartlarım sırası (kart kimlikleri; uzun basıp sürükleyerek değişir). Yeni kartlar en üstte. */
  cardOrder: string[];
  /** Kart başına yerel hatırlatma saati (girişsiz kullanım); 0–23. */
  localReminders: Record<string, number>;
  /** "Başlayınca haber ver" kurulan kartlar: kart kimliği → başlangıç günü. */
  startReminders: Record<string, string>;
  iftar: IftarSettings;
  place: Place | null;
  /** Reklamla açılan ek kart yuvasının bitişi (ms). */
  adSlotUntil: number;
  trials: ThemeTrial[];
  /** Bu cihazda bir kez bile satın alma görüldü (reklamlar kalıcı olarak kapalı). */
  everPurchased: boolean;
  /** Reklam rızası ve izleme izni akışı tamamlandı. */
  adConsentDone: boolean;
  reviewAsked: number;
  reviewLastAt: number;
  /** Puanlama kuralı için: doldurulmuş kartların kimlikleri. */
  completedCardIds: string[];
  /** Hesaba taşınan kart sayısı (son giriş; bilgilendirme satırı için). */
  lastMigrated: number;
  /** Ana ekrandaki çift kartı önerisi kapatıldı. */
  coupleHeroHidden: boolean;
  set: (patch: Partial<SettingsState>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set): SettingsState => ({
      language: 'system',
      haptics: true,
      sfx: true,
      showAllPacks: false,
      onboarded: false,
      introSeen: false,
      intent: null,
      sessions: 0,
      invitedSession: null,
      deviceUserId: `device-${newId()}`,
      name: '',
      color: '#F6D55C',
      notifyPartner: true,
      notifyTurn: true,
      quietHours: true,
      notifyAsked: false,
      pinnedCardId: null,
      cardOrder: [],
      localReminders: {},
      startReminders: {},
      iftar: DEFAULT_IFTAR_SETTINGS,
      place: null,
      adSlotUntil: 0,
      trials: [],
      everPurchased: false,
      adConsentDone: false,
      reviewAsked: 0,
      reviewLastAt: 0,
      completedCardIds: [],
      lastMigrated: 0,
      coupleHeroHidden: false,
      set: (patch) => set(patch),
    }),
    {
      name: 'settings.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      partialize: ({ set: _set, ...rest }) => rest,
    },
  ),
);

/** Davetle gelen kullanıcı ilk oturumunda mı? */
export function invitedFirstSession(): boolean {
  const { invitedSession, sessions } = useSettings.getState();
  return invitedSession !== null && invitedSession === sessions;
}
