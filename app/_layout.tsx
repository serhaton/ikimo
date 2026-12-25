/**
 * Kök yerleşim: bütün ekranları saran yığın gezgini ve ekranlardan bağımsız servisler
 * (oturum, kartlar, mağaza, bildirim dinleyicileri, widget eşitlemesi).
 *
 * Açılışta yükleme beklemesi ve giriş ekranı yok: yazı tipleri derlemeye gömülü, ayarlar ve
 * cihazdaki kartlar MMKV'den senkron okunuyor. Reklam SDK'sı ve izin soruları burada BAŞLAMAZ.
 */
import { getCalendars } from 'expo-localization';
import { router, Stack, useSegments, type ErrorBoundaryProps, type Href } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState, LogBox, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PromptHost } from '@/components/common/PromptHost';
import { AppText, BigButton, Icon } from '@/components/ui';
import { SCREENSHOT_MODE } from '@/config';
import { isNewSession } from '@/core/session';
import { setWeekFirstDay } from '@/core/weekly';
import { useTranslation } from '@/i18n';
import { ads } from '@/services/ads';
import { trackScreen } from '@/services/analytics';
import { startAnalytics } from '@/services/analytics.firebase';
import { audio } from '@/services/audio';
import { refreshPlace } from '@/services/iftar';
import { notifications } from '@/services/notifications';
import { startSession } from '@/services/session';
import { startStore } from '@/services/store';
import { startWidgets } from '@/services/widgets';
import { startTour } from '@/screens/scenes';
import { useSettings } from '@/store/settings';
import { motion, palettes, spacing } from '@/theme';

// Ekran görüntüsü kipinde geliştirici uyarı kutuları çekimlere girmesin.
if (SCREENSHOT_MODE) LogBox.ignoreAllLogs();

// Haftanın ilk günü cihazın bölgesinden gelir (expo-localization: 1 = Pazar … 7 = Cumartesi).
try {
  setWeekFirstDay(((getCalendars()[0]?.firstWeekday ?? 2) + 5) % 7);
} catch {
  // Okunamadı: hafta Pazartesi başlar.
}

const BG = palettes.classic.bg;

export default function RootLayout() {
  useEffect(() => {
    const settings = useSettings.getState();
    settings.set({ sessions: settings.sessions + 1 });
    audio.preload();
    startWidgets();
    void startSession();
    if (SCREENSHOT_MODE) {
      // Mağaza görüntüleri: sahneler sırayla açılır (scripts/store-shots.py --tour).
      const tour = process.env.EXPO_PUBLIC_SHOT_TOUR;
      if (tour) startTour(tour, Number(process.env.EXPO_PUBLIC_SHOT_EVERY ?? '6'), (path) => router.replace(path as Href));
      return;
    }
    // Ölçüm: adsız kullanım olayları Firebase Analytics'e gider (reklam kimliği toplanmaz).
    startAnalytics();
    // Mağaza: yarım kalan satın alımlar teslim edilir, sahiplik yenilenir.
    void startStore();
    notifications.start();
    // Önceki oturumda rıza verildiyse reklam SDK'sı soru sormadan yeniden başlar.
    ads.resume();
    void refreshPlace();
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      if (state !== 'active') return;
      void refreshPlace();
      if (isNewSession(leftAt, Date.now())) useSettings.getState().set({ sessions: useSettings.getState().sessions + 1 });
      leftAt = null;
    });
    return () => subscription.remove();
  }, []);

  // Ölçüm: ekran adı rota kalıbıdır (`card/[id]`), gerçek kimlik taşımaz. Sağlayıcı bağlı değilse boş geçer.
  const route = useSegments().join('/') || 'index';
  useEffect(() => trackScreen(route), [route]);

  // Ekran geçişlerinde arkadan beyaz zemin görünmesin.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(BG).catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: BG }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: motion.base, contentStyle: { backgroundColor: BG } }} />
        <PromptHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Beklenmeyen bir hata: uygulama çökmez, tekrar deneme sunulur. Kartlar diskte durur. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  // Sebep cihaz günlüğünde görünsün; yoksa bu ekranın nedeni bulunamıyor.
  useEffect(() => console.error(error), [error]);
  const colors = palettes.classic;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md }}>
      <Icon name="info" color={colors.primary} size={44} />
      <AppText variant="title" center>
        {t('common.error.title')}
      </AppText>
      <AppText variant="body" color={colors.muted} center>
        {t('common.error.body')}
      </AppText>
      <BigButton label={t('common.error.retry')} onPress={() => void retry()} />
    </View>
  );
}
