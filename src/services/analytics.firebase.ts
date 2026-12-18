/**
 * Ölçümün Firebase Analytics bağlantısı. Uygulama kodu burayı çağırmaz; yalnızca kök yerleşim
 * açılışta `startAnalytics` der, olaylar `services/analytics` üzerinden gelir.
 *
 * Geliştirme derlemesinde (Metro ile çalışırken) toplama kapalıdır: deneme oturumları gerçek
 * kullanıcı verisine karışmasın. Reklam kimliği toplanmaz ve reklam kişiselleştirme sinyalleri
 * kapalıdır (bkz. kökteki `firebase.json`); ölçüm reklam rızasından bağımsız, adsız kullanım verisidir.
 */
import { getAnalytics, logEvent, logScreenView, setAnalyticsCollectionEnabled } from '@react-native-firebase/analytics';

import { setAnalyticsBackend } from './analytics';

/** Firebase'in kendine ayırdığı adlarla çakışan olaylar: `purchase` gelir raporuna yazılır, bizimki iptal ve hatayı da taşır. */
const EVENT_NAMES: Record<string, string> = {
  purchase: 'iap_result',
};

let started = false;

export function startAnalytics(): void {
  if (started) return;
  started = true;
  try {
    const analytics = getAnalytics();
    void setAnalyticsCollectionEnabled(analytics, !__DEV__).catch(() => undefined);
    setAnalyticsBackend({
      log: (event, params) => logEvent(analytics, EVENT_NAMES[event] ?? event, params),
      screen: (name) => logScreenView(analytics, { screen_name: name, screen_class: name }),
    });
  } catch {
    // Firebase bu derlemede yoksa (ör. eski geliştirme istemcisi) ölçüm sessizce kapalı kalır.
  }
}
